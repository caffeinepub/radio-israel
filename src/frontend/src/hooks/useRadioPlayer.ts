import { useCallback, useEffect, useRef, useState } from "react";
import type { Station } from "../types/station";

export interface RadioPlayerState {
  currentStation: Station | null;
  isPlaying: boolean;
  isLoading: boolean;
  volume: number;
  isMuted: boolean;
  error: string | null;
}

export interface RadioPlayerActions {
  play: (station: Station) => void;
  pause: () => void;
  togglePlay: () => void;
  toggleMute: () => void;
  setVolume: (value: number) => void;
  nextStation: (stations: Station[]) => void;
  prevStation: (stations: Station[]) => void;
}

export function useRadioPlayer(): RadioPlayerState & RadioPlayerActions {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentStation, setCurrentStation] = useState<Station | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    audio.volume = 0.8;
    audioRef.current = audio;

    const handleCanPlay = () => setIsLoading(false);
    const handleWaiting = () => setIsLoading(true);
    const handlePlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      setError(null);
    };
    const handlePause = () => setIsPlaying(false);
    const handleError = () => {
      setIsLoading(false);
      setIsPlaying(false);
      setError("שגיאה בטעינת התחנה. נסה שוב.");
    };
    const handleStalled = () => setIsLoading(true);

    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);
    audio.addEventListener("stalled", handleStalled);

    return () => {
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("waiting", handleWaiting);
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("stalled", handleStalled);
      audio.pause();
      audio.src = "";
    };
  }, []);

  const play = useCallback(
    (station: Station) => {
      const audio = audioRef.current;
      if (!audio) return;

      setError(null);

      if (currentStation?.id === station.id) {
        if (audio.paused) {
          setIsLoading(true);
          audio.play().catch(() => setError("שגיאה בהפעלת התחנה."));
        }
        return;
      }

      audio.pause();
      audio.src = station.streamUrl;
      setCurrentStation(station);
      setIsLoading(true);
      audio.load();
      audio.play().catch(() => {
        setIsLoading(false);
        setError("שגיאה בהפעלת התחנה.");
      });
    },
    [currentStation],
  );

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      audioRef.current?.pause();
    } else if (currentStation) {
      const audio = audioRef.current;
      if (!audio) return;
      setIsLoading(true);
      if (!audio.src || audio.src !== currentStation.streamUrl) {
        audio.src = currentStation.streamUrl;
        audio.load();
      }
      audio.play().catch(() => {
        setIsLoading(false);
        setError("שגיאה בהפעלת התחנה.");
      });
    }
  }, [isPlaying, currentStation]);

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
    isPlaying,
    isLoading,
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
