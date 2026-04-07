import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { stations } from "../data/stations";
import type {
  RadioPlayerActions,
  RadioPlayerState,
} from "../hooks/useRadioPlayer";

interface NowPlayingPanelProps extends RadioPlayerState, RadioPlayerActions {}

export function NowPlayingPanel({
  currentStation,
  isPlaying,
  isLoading,
  volume,
  isMuted,
  error,
  status,
  togglePlay,
  toggleMute,
  setVolume,
  nextStation,
  prevStation,
  play,
}: NowPlayingPanelProps) {
  return (
    <AnimatePresence>
      {currentStation && (
        <motion.div
          key="now-playing"
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 32, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 32 }}
          className="now-playing-panel rounded-2xl p-5 mb-6 shadow-lg"
          data-ocid="now-playing-panel"
        >
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {/* Station logo */}
            <div
              className="relative w-20 h-20 rounded-2xl flex items-center justify-center text-4xl shrink-0 shadow-md"
              style={{
                backgroundColor: `${currentStation.color}22`,
                border: `2px solid ${currentStation.color}66`,
              }}
            >
              <span role="img" aria-hidden="true">
                {currentStation.logoEmoji}
              </span>
              {isPlaying && (
                <span className="absolute inset-0 rounded-2xl animate-ping opacity-15 ring-2 ring-primary" />
              )}
            </div>

            {/* Info */}
            <div className="flex flex-col items-center sm:items-start gap-1 text-center sm:text-right flex-1 min-w-0">
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">
                מנגן עכשיו
              </p>
              <h2 className="text-2xl font-bold font-display text-foreground leading-tight">
                {currentStation.nameHebrew}
              </h2>
              <p
                className="text-sm font-medium"
                style={{ color: currentStation.color }}
              >
                {currentStation.frequency}
              </p>

              {/* Live indicator */}
              {isPlaying && !isLoading && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs text-primary font-medium">
                    שידור חי
                  </span>
                </div>
              )}

              {/* Buffering indicator */}
              {isLoading && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className="flex items-end gap-0.5">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className="w-0.5 rounded-full bg-primary animate-bounce"
                        style={{
                          height: `${6 + i * 2}px`,
                          animationDelay: `${i * 0.12}s`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    מתחבר...
                  </span>
                </div>
              )}

              {/* Paused / idle indicator */}
              {(status === "paused" || status === "idle") && !error && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs text-muted-foreground">
                    מושהה — לחץ לניגון
                  </span>
                </div>
              )}
            </div>

            {/* Controls column */}
            <div className="flex flex-col items-center gap-4 shrink-0">
              {/* Playback buttons */}
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  data-ocid="now-playing-prev-btn"
                  onClick={() => prevStation(stations)}
                  className="w-9 h-9 text-muted-foreground hover:text-foreground transition-smooth"
                  aria-label="תחנה קודמת"
                >
                  <SkipBack className="w-4 h-4" />
                </Button>

                {/* Play button — ALWAYS clickable, never disabled */}
                <Button
                  type="button"
                  size="icon"
                  data-ocid="now-playing-play-btn"
                  onClick={() => togglePlay()}
                  className="w-12 h-12 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 glow-primary transition-smooth shadow-lg hover:scale-105 active:scale-95"
                  aria-label={isPlaying ? "השהה" : "נגן"}
                >
                  {isLoading ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" />
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  data-ocid="now-playing-next-btn"
                  onClick={() => nextStation(stations)}
                  className="w-9 h-9 text-muted-foreground hover:text-foreground transition-smooth"
                  aria-label="תחנה הבאה"
                >
                  <SkipForward className="w-4 h-4" />
                </Button>
              </div>

              {/* Volume */}
              <div className="flex items-center gap-2 w-full min-w-[160px]">
                <button
                  type="button"
                  onClick={toggleMute}
                  data-ocid="now-playing-mute-btn"
                  className="text-muted-foreground hover:text-foreground transition-smooth shrink-0"
                  aria-label={isMuted ? "בטל השתקה" : "השתק"}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  data-ocid="now-playing-volume-slider"
                  aria-label="עוצמת קול"
                  className="flex-1 h-1.5 rounded-full accent-primary cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Error state — show message + retry */}
          {error && (
            <div className="mt-4 flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-destructive/10 border border-destructive/30">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                <span className="text-sm text-destructive truncate">
                  {error}
                </span>
              </div>
              <button
                type="button"
                onClick={() => play(currentStation)}
                data-ocid="now-playing-retry-btn"
                className="text-xs text-destructive underline underline-offset-2 hover:no-underline transition-smooth shrink-0 font-medium"
              >
                נסה שוב
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
