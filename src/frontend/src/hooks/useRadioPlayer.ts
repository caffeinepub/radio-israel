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
  const [volume, setVolumeState] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    audio.volume = 1.0;
    audio.muted = false;
    audio.crossOrigin = "anonymous";
    audioRef.current = audio;

    const handleCanPlay = () => setIsLoading(false);
    const handleWaiting = () => setIsLoading(true);
    const handlePlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      setError(null);
    };
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => setIsPlaying(false);
    const handleError = () => {
      const code = audio.error?.code;
      const message = audio.error?.message;
      console.error("Audio error — code:", code, "message:", message);
      setIsLoading(false);
      setIsPlaying(false);
      setError("שגיאה בטעינת התחנה. נסה שוב.");
    };
    const handleStalled = () => setIsLoading(true);

    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    audio.addEventListener("stalled", handleStalled);

    return () => {
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("waiting", handleWaiting);
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("stalled", handleStalled);
      audio.pause();
      audio.src = "";
    };
  }, []);

  const play = useCallback(
    async (station: Station) => {
      const audio = audioRef.current;
      if (!audio) return;

      setError(null);

      // Same station, just resume
      if (currentStation?.id === station.id) {
        if (audio.paused) {
          setIsLoading(true);
          try {
            await audio.play();
          } catch (err) {
            console.error("play() rejected (same station):", err);
            setIsLoading(false);
            setError("שגיאה בהפעלת התחנה.");
          }
        }
        return;
      }

      // New station — pause current, set src, play (no load() for streams)
      audio.pause();
      audio.src = station.streamUrl;
      setCurrentStation(station);
      setIsLoading(true);

      try {
        await audio.play();
      } catch (err) {
        console.error("play() rejected (new station):", err);
        setIsLoading(false);
        setError("שגיאה בהפעלת התחנה.");
      }
    },
    [currentStation],
  );

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else if (currentStation) {
      setIsLoading(true);
      if (!audio.src || audio.src !== currentStation.streamUrl) {
        audio.src = currentStation.streamUrl;
      }
      try {
        await audio.play();
      } catch (err) {
        console.error("togglePlay() rejected:", err);
        setIsLoading(false);
        setError("שגיאה בהפעלת התחנה.");
      }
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
