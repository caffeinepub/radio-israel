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

  const clearLoadingTimeout = useCallback(() => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
  }, []);

  // Create the audio element ONCE and wire ALL event listeners at creation time
  useEffect(() => {
    const audio = new Audio();
    audio.volume = volumeRef.current;
    audio.muted = isMutedRef.current;
    // Do NOT set preload here — we set it per-play call
    audioRef.current = audio;

    // ── playing ────────────────────────────────────────────────────────────────
    const onPlaying = () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      setStatus("playing");
      setError(null);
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
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      const mediaErr = audio.error;
      let msg: string;
      if (mediaErr) {
        switch (mediaErr.code) {
          case MediaError.MEDIA_ERR_NETWORK:
            msg = "שגיאת רשת — בדוק את החיבור";
            break;
          case MediaError.MEDIA_ERR_DECODE:
            msg = "לא ניתן לנגן — שגיאת פענוח";
            break;
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            msg = "כתובת השידור אינה נתמכת — נסה שוב";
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
        "src:",
        audio.src,
      );
      setStatus("error");
      setError(msg);
    };

    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("stalled", onStalled);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("stalled", onStalled);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.src = "";
      audio.load();
      audioRef.current = null;
    };
  }, []); // run exactly once

  // ── play ────────────────────────────────────────────────────────────────────
  //
  // CRITICAL iOS Safari fix:
  // audio.play() MUST be called synchronously inside the user gesture handler.
  // Deferring play() to a canplay/loadeddata callback breaks iOS autoplay policy
  // because those events fire asynchronously, outside the gesture context.
  //
  // The correct pattern: set src → call play() immediately → browser buffers and
  // starts playing as soon as data arrives. play() returns a Promise; we .catch()
  // any autoplay rejections. The 'playing' event confirms actual playback started.
  //
  const play = useCallback(
    (station: Station) => {
      const audio = audioRef.current;
      if (!audio) return;

      const isSameStation = currentStationRef.current?.id === station.id;

      // Resume: same station, audio is paused but has a buffered src
      if (isSameStation && audio.paused && audio.src && audio.readyState >= 2) {
        setError(null);
        setStatus("loading");
        audio
          .play()
          .then(() => {
            // 'playing' event will set status to 'playing'
          })
          .catch((err: unknown) => {
            const domErr = err as DOMException;
            console.error(
              "[RadioPlayer] resume rejected:",
              domErr.name,
              domErr.message,
            );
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

      // New station (or re-play same station from scratch):
      // Stop current stream first.
      audio.pause();
      clearLoadingTimeout();

      setError(null);
      setStatus("loading");
      setCurrentStation(station);
      currentStationRef.current = station;

      // Set the new source — do NOT call audio.load() explicitly here.
      // Setting audio.src and then calling play() is the iOS-safe pattern.
      // The browser will automatically abort the previous request and start the new one.
      audio.src = station.streamUrl;
      audio.volume = volumeRef.current;
      audio.muted = isMutedRef.current;

      // SYNCHRONOUS play() call — this is what iOS Safari requires to honour the gesture.
      // The browser will start buffering AND begin playback as soon as data arrives.
      // We do NOT wait for canplay/loadeddata before calling play().
      audio
        .play()
        .then(() => {
          // Playback started (or is pending buffering). 'playing' event confirms it.
          // Clear any old timeout that may be lingering.
          clearLoadingTimeout();
        })
        .catch((err: unknown) => {
          const domErr = err as DOMException;
          console.error(
            "[RadioPlayer] play() rejected:",
            domErr.name,
            domErr.message,
          );

          if (domErr.name === "NotAllowedError") {
            // Browser autoplay policy blocked the play.
            // This should not happen when called from a user gesture, but
            // may happen in some edge cases (e.g. gesture consumed by a different async path).
            setStatus("paused");
            setError("לחץ שוב להפעלה (מדיניות הדפדפן)");
          } else if (domErr.name === "AbortError") {
            // Typically happens when a new play() call interrupts a previous one.
            // This is benign — the new play() will take over. Ignore silently.
            console.warn(
              "[RadioPlayer] play() aborted (likely replaced by newer call)",
            );
          } else {
            setStatus("error");
            setError("לא ניתן להפעיל את התחנה — בדוק חיבור אינטרנט");
          }
        });

      // Safety timeout: if neither 'playing' nor 'error' fires within 15s,
      // surface a user-facing error so we never get stuck on "loading".
      loadingTimeoutRef.current = setTimeout(() => {
        loadingTimeoutRef.current = null;
        setStatus((prev) => {
          if (prev === "loading") {
            setError("לא ניתן להתחבר לתחנה — נסה שוב");
            return "error";
          }
          return prev;
        });
      }, 15000);
    },
    [clearLoadingTimeout],
  );

  // ── pause ───────────────────────────────────────────────────────────────────
  const pause = useCallback(() => {
    clearLoadingTimeout();
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setStatus("paused");
  }, [clearLoadingTimeout]);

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
