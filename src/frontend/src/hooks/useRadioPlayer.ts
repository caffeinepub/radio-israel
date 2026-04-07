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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentStation, setCurrentStation] = useState<Station | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create audio element ONCE on mount — never recreate
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.volume = 0.8;
    audio.preload = "none";
    audioRef.current = audio;

    const handlePlaying = () => {
      setStatus("playing");
      setError(null);
    };
    const handleWaiting = () => setStatus("loading");
    const handlePause = () =>
      setStatus((prev) => (prev === "error" ? "error" : "paused"));
    const handleError = () => {
      const err = audio.error;
      const msg = err?.message
        ? `שגיאה (${err.code}): ${err.message}`
        : "שגיאה בטעינת השידור. נסה שוב.";
      console.error("Audio error:", err?.code, err?.message);
      setStatus("error");
      setError(msg);
    };
    const handleStalled = () => setStatus("loading");

    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);
    audio.addEventListener("stalled", handleStalled);

    return () => {
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("waiting", handleWaiting);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("stalled", handleStalled);
      audio.pause();
      audio.src = "";
    };
  }, []);

  const play = useCallback(async (station: Station) => {
    const audio = audioRef.current;
    if (!audio) return;

    setError(null);
    setStatus("loading");

    // Pause current playback before switching
    if (!audio.paused) {
      audio.pause();
    }

    // Set new source — do NOT call audio.load() for live streams
    audio.src = station.streamUrl;
    setCurrentStation(station);

    try {
      await audio.play();
    } catch (err) {
      console.error("play() rejected:", err);
      setStatus("error");
      setError("לא ניתן להפעיל את התחנה כעת. בדוק חיבור האינטרנט.");
    }
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setStatus("paused");
  }, []);

  const togglePlay = useCallback(
    (station?: Station) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (station && station.id !== currentStation?.id) {
        // Different station — play it
        play(station);
      } else if (status === "playing" || status === "loading") {
        pause();
      } else if (currentStation) {
        // Resume — re-set src and play (no load() for live streams)
        play(currentStation);
      }
    },
    [status, currentStation, play, pause],
  );

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = !isMuted;
    audio.muted = next;
    setIsMuted(next);
  }, [isMuted]);

  const setVolume = useCallback(
    (value: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const clamped = Math.max(0, Math.min(1, value));
      audio.volume = clamped;
      setVolumeState(clamped);
      if (clamped > 0 && isMuted) {
        audio.muted = false;
        setIsMuted(false);
      }
    },
    [isMuted],
  );

  const nextStation = useCallback(
    (stationList: Station[]) => {
      if (!currentStation || stationList.length === 0) return;
      const idx = stationList.findIndex((s) => s.id === currentStation.id);
      const next = stationList[(idx + 1) % stationList.length];
      play(next);
    },
    [currentStation, play],
  );

  const prevStation = useCallback(
    (stationList: Station[]) => {
      if (!currentStation || stationList.length === 0) return;
      const idx = stationList.findIndex((s) => s.id === currentStation.id);
      const prev =
        stationList[(idx - 1 + stationList.length) % stationList.length];
      play(prev);
    },
    [currentStation, play],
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
