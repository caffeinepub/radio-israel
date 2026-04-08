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
  // Single persistent audio element — created once in useEffect, never recreated
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // pendingPlay: user wants audio to play; set true before audio.load()
  // cleared inside the 'canplay' handler after audio.play() is invoked
  const pendingPlayRef = useRef(false);

  // Loading timeout handle
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep current station ref in sync so callbacks never go stale
  const currentStationRef = useRef<Station | null>(null);
  const volumeRef = useRef(0.8);
  const isMutedRef = useRef(false);

  const [currentStation, setCurrentStation] = useState<Station | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep refs in sync with React state
  useEffect(() => {
    currentStationRef.current = currentStation;
  }, [currentStation]);
  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Stable helpers stored in refs so useCallback deps stay minimal
  const clearLoadingTimeoutRef = useRef(() => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
  });

  const startLoadingTimeoutRef = useRef(() => {
    clearLoadingTimeoutRef.current();
    loadingTimeoutRef.current = setTimeout(() => {
      pendingPlayRef.current = false;
      setStatus((prev) => {
        if (prev === "loading") {
          setError("לא ניתן להתחבר לתחנה — נסה שוב");
          return "error";
        }
        return prev;
      });
    }, 10000);
  });

  // Create the audio element ONCE and wire ALL event listeners at creation time
  useEffect(() => {
    const audio = new Audio();
    audio.volume = volumeRef.current;
    audio.muted = isMutedRef.current;
    audioRef.current = audio;

    const clearTO = clearLoadingTimeoutRef.current;
    const setErr = setError;

    // ── canplay ────────────────────────────────────────────────────────────────
    // Only call play() from here — never synchronously after setting src
    const onCanPlay = () => {
      if (pendingPlayRef.current) {
        pendingPlayRef.current = false;
        clearTO();
        audio.play().catch((err: unknown) => {
          const domErr = err as DOMException;
          console.error(
            "[RadioPlayer] play() rejected:",
            domErr.name,
            domErr.message,
          );
          if (domErr.name === "NotAllowedError") {
            setStatus("paused");
            setErr("לחץ שוב להפעלה (מדיניות הדפדפן)");
          } else {
            setStatus("error");
            setErr("לא ניתן להפעיל את התחנה. בדוק חיבור האינטרנט.");
          }
        });
      }
    };

    // ── playing ────────────────────────────────────────────────────────────────
    const onPlaying = () => {
      clearTO();
      setStatus("playing");
      setErr(null);
    };

    // ── waiting / stalled ──────────────────────────────────────────────────────
    const onWaiting = () => {
      setStatus((prev) => (prev === "playing" ? "loading" : prev));
    };

    const onStalled = () => {
      setStatus((prev) => (prev === "playing" ? "loading" : prev));
    };

    // ── pause ──────────────────────────────────────────────────────────────────
    const onPause = () => {
      setStatus((prev) => (prev === "error" ? "error" : "paused"));
    };

    // ── ended ─────────────────────────────────────────────────────────────────
    const onEnded = () => {
      setStatus("paused");
    };

    // ── error ─────────────────────────────────────────────────────────────────
    const onError = () => {
      clearTO();
      pendingPlayRef.current = false;
      const mediaErr = audio.error;
      let msg: string;
      if (mediaErr) {
        switch (mediaErr.code) {
          case MediaError.MEDIA_ERR_NETWORK:
            msg = "שגיאת רשת — בדוק את החיבור";
            break;
          case MediaError.MEDIA_ERR_DECODE:
            msg = "לא ניתן לנגן — פורמט לא נתמך";
            break;
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            msg = "כתובת השידור אינה נתמכת בדפדפן זה";
            break;
          default:
            msg = "שגיאה בטעינת השידור — נסה שוב";
        }
      } else {
        msg = "שגיאה לא ידועה — נסה שוב";
      }
      console.error(
        "[RadioPlayer] audio error:",
        mediaErr?.code,
        mediaErr?.message,
      );
      setStatus("error");
      setErr(msg);
    };

    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("stalled", onStalled);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      clearTO();
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("stalled", onStalled);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.src = "";
      audio.load(); // abort any pending network request
      audioRef.current = null;
    };
  }, []); // run exactly once

  // ── play ────────────────────────────────────────────────────────────────────
  const play = useCallback((station: Station) => {
    const audio = audioRef.current;
    if (!audio) return;

    const isSameStation = currentStationRef.current?.id === station.id;
    const isPaused = audio.paused;

    // Resume: same station, paused, has a valid src already buffered
    if (isSameStation && isPaused && audio.src && audio.readyState >= 2) {
      setError(null);
      setStatus("loading");
      audio.play().catch((err: unknown) => {
        const domErr = err as DOMException;
        console.error("[RadioPlayer] resume failed:", domErr.name);
        if (domErr.name === "NotAllowedError") {
          setStatus("paused");
          setError("לחץ שוב להפעלה (מדיניות הדפדפן)");
        } else {
          setStatus("error");
          setError("לא ניתן להמשיך לנגן — נסה שוב");
        }
      });
      return;
    }

    // New station or re-play: stop current, load new src, wait for canplay
    audio.pause();
    clearLoadingTimeoutRef.current();

    setError(null);
    setStatus("loading");
    setCurrentStation(station);
    currentStationRef.current = station;

    // Signal canplay handler to call audio.play() when audio is ready
    pendingPlayRef.current = true;

    audio.src = station.streamUrl;
    // Hint to Safari that the stream is MP3 audio — helps with MEDIA_ERR_SRC_NOT_SUPPORTED
    audio.setAttribute("type", "audio/mpeg");
    audio.volume = volumeRef.current;
    audio.muted = isMutedRef.current;
    audio.preload = "none";

    // load() tells the browser to start fetching; canplay event fires when ready to play
    audio.load();

    // Timeout guard: surface error if canplay never fires within 10 seconds
    startLoadingTimeoutRef.current();
  }, []);

  // ── pause ───────────────────────────────────────────────────────────────────
  const pause = useCallback(() => {
    clearLoadingTimeoutRef.current();
    pendingPlayRef.current = false;
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setStatus("paused");
  }, []);

  // ── togglePlay ──────────────────────────────────────────────────────────────
  const togglePlay = useCallback(
    (station?: Station) => {
      const targetStation = station ?? currentStationRef.current;
      if (!targetStation) return;

      const isDifferentStation =
        station && station.id !== currentStationRef.current?.id;
      const audio = audioRef.current;
      const isCurrentlyPlaying = audio && !audio.paused;

      if (isDifferentStation) {
        play(targetStation);
      } else if (isCurrentlyPlaying) {
        pause();
      } else {
        play(targetStation);
      }
    },
    [play, pause],
  );

  // ── volume / mute ───────────────────────────────────────────────────────────
  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    if (audio) audio.muted = next;
    setIsMuted(next);
  }, []);

  const setVolume = useCallback((value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    volumeRef.current = clamped;
    const audio = audioRef.current;
    if (audio) audio.volume = clamped;
    setVolumeState(clamped);
    if (clamped > 0 && isMutedRef.current) {
      isMutedRef.current = false;
      if (audio) audio.muted = false;
      setIsMuted(false);
    }
  }, []);

  // ── navigation ──────────────────────────────────────────────────────────────
  const nextStation = useCallback(
    (stationList: Station[]) => {
      const cur = currentStationRef.current;
      if (!cur || stationList.length === 0) return;
      const idx = stationList.findIndex((s) => s.id === cur.id);
      play(stationList[(idx + 1) % stationList.length]);
    },
    [play],
  );

  const prevStation = useCallback(
    (stationList: Station[]) => {
      const cur = currentStationRef.current;
      if (!cur || stationList.length === 0) return;
      const idx = stationList.findIndex((s) => s.id === cur.id);
      play(stationList[(idx - 1 + stationList.length) % stationList.length]);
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
