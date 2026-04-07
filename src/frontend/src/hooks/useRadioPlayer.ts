import { useCallback, useEffect, useRef, useState } from "react";
import type { Station } from "../types/station";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

export interface RadioPlayerState {
  currentStation: Station | null;
  isPlaying: boolean;
  isLoading: boolean;
  volume: number;
  isMuted: boolean;
  error: string | null;
  status: PlayerStatus;
}

export interface RadioPlayerActions {
  play: (station: Station) => void;
  pause: () => void;
  togglePlay: (station?: Station) => void;
  toggleMute: () => void;
  setVolume: (value: number) => void;
  nextStation: (stationList: Station[]) => void;
  prevStation: (stationList: Station[]) => void;
}

export function useRadioPlayer(): RadioPlayerState & RadioPlayerActions {
  // Use a ref to hold the audio element — recreated per station
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentStation, setCurrentStation] = useState<Station | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Timeout ref for loading guard
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Ref to track latest station to avoid stale closure issues
  const currentStationRef = useRef<Station | null>(null);
  const volumeRef = useRef(0.8);
  const isMutedRef = useRef(false);

  // Keep refs in sync
  useEffect(() => {
    currentStationRef.current = currentStation;
  }, [currentStation]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Tear down audio element and clear timeout
  const destroyAudio = useCallback(() => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.src = "";
      audio.onplaying = null;
      audio.onwaiting = null;
      audio.onpause = null;
      audio.onerror = null;
      audio.onstalled = null;
      audio.oncanplay = null;
      audioRef.current = null;
    }
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      destroyAudio();
    };
  }, [destroyAudio]);

  const play = useCallback(
    async (station: Station) => {
      // Destroy previous audio — fresh element per station prevents state pollution
      destroyAudio();

      setError(null);
      setStatus("loading");
      setCurrentStation(station);
      currentStationRef.current = station;

      // Create a brand new Audio element — no crossOrigin to avoid CORS failures
      const audio = new Audio();
      audio.volume = volumeRef.current;
      audio.muted = isMutedRef.current;
      audio.preload = "none";
      audioRef.current = audio;

      // Wire up events
      audio.onplaying = () => {
        if (loadingTimeoutRef.current) {
          clearTimeout(loadingTimeoutRef.current);
          loadingTimeoutRef.current = null;
        }
        setStatus("playing");
        setError(null);
      };

      audio.onwaiting = () => {
        setStatus("loading");
      };

      audio.onstalled = () => {
        setStatus("loading");
      };

      audio.onpause = () => {
        setStatus((prev) => (prev === "error" ? "error" : "paused"));
      };

      audio.onerror = () => {
        if (loadingTimeoutRef.current) {
          clearTimeout(loadingTimeoutRef.current);
          loadingTimeoutRef.current = null;
        }
        const err = audio.error;
        const msg =
          err && err.code === 4
            ? "פורמט השידור אינו נתמך בדפדפן זה"
            : err && err.code === 3
              ? "לא ניתן לטעון את השידור — נסה שוב"
              : err && err.code === 2
                ? "שגיאת רשת — בדוק את החיבור"
                : "שגיאה בטעינת השידור. נסה שוב.";
        setStatus("error");
        setError(msg);
      };

      // Set loading timeout — if still loading after 8s, show error
      loadingTimeoutRef.current = setTimeout(() => {
        setStatus((prev) => {
          if (prev === "loading") {
            setError("לא ניתן להתחבר לתחנה — נסה שוב");
            return "error";
          }
          return prev;
        });
      }, 8000);

      // Assign source and attempt playback
      audio.src = station.streamUrl;

      try {
        await audio.play();
      } catch (err) {
        if (loadingTimeoutRef.current) {
          clearTimeout(loadingTimeoutRef.current);
          loadingTimeoutRef.current = null;
        }
        const domErr = err as DOMException;
        if (domErr.name === "NotAllowedError") {
          // Browser autoplay policy — tell user to click again
          setStatus("paused");
          setError("לחץ שוב להפעלה (מדיניות הדפדפן)");
        } else if (domErr.name === "AbortError") {
          // User acted too fast — ignore silently
          setStatus("paused");
          setError(null);
        } else {
          setStatus("error");
          setError("לא ניתן להפעיל את התחנה כעת. בדוק חיבור האינטרנט.");
        }
      }
    },
    [destroyAudio],
  );

  const pause = useCallback(() => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setStatus("paused");
  }, []);

  const togglePlay = useCallback(
    (station?: Station) => {
      const targetStation = station ?? currentStationRef.current;
      if (!targetStation) return;

      const isDifferentStation =
        station && station.id !== currentStationRef.current?.id;

      if (isDifferentStation) {
        // Always play a different station regardless of current status
        play(targetStation);
      } else if (status === "playing") {
        // Same station and currently playing → pause
        pause();
      } else {
        // Same station and NOT playing (paused/idle/error/loading) → play
        // NOTE: We also allow re-play when loading to handle stuck states
        play(targetStation);
      }
    },
    [status, play, pause],
  );

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    if (audio) audio.muted = next;
    setIsMuted(next);
  }, []);

  const setVolume = useCallback((value: number) => {
    const audio = audioRef.current;
    const clamped = Math.max(0, Math.min(1, value));
    volumeRef.current = clamped;
    if (audio) audio.volume = clamped;
    setVolumeState(clamped);
    if (clamped > 0 && isMutedRef.current) {
      isMutedRef.current = false;
      if (audio) audio.muted = false;
      setIsMuted(false);
    }
  }, []);

  const nextStation = useCallback(
    (stationList: Station[]) => {
      const cur = currentStationRef.current;
      if (!cur || stationList.length === 0) return;
      const idx = stationList.findIndex((s) => s.id === cur.id);
      const next = stationList[(idx + 1) % stationList.length];
      play(next);
    },
    [play],
  );

  const prevStation = useCallback(
    (stationList: Station[]) => {
      const cur = currentStationRef.current;
      if (!cur || stationList.length === 0) return;
      const idx = stationList.findIndex((s) => s.id === cur.id);
      const prev =
        stationList[(idx - 1 + stationList.length) % stationList.length];
      play(prev);
    },
    [play],
  );

  return {
    currentStation,
    status,
    isPlaying: status === "playing",
    isLoading: status === "loading",
    volume,
    isMuted,
    error,
    play,
    pause,
    togglePlay,
    toggleMute,
    setVolume,
    nextStation,
    prevStation,
  };
}
