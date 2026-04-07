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

interface PlayerBarProps extends RadioPlayerState, RadioPlayerActions {}

export function PlayerBar({
  currentStation,
  isPlaying,
  isLoading,
  volume,
  isMuted,
  error,
  togglePlay,
  toggleMute,
  setVolume,
  nextStation,
  prevStation,
}: PlayerBarProps) {
  return (
    <AnimatePresence>
      {currentStation && (
        <motion.div
          key="player-bar"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 35 }}
          className="fixed bottom-0 inset-x-0 z-50 player-bar"
          data-ocid="player-bar"
        >
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
            {/* Station info */}
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
                style={{
                  backgroundColor: `${currentStation.color}22`,
                  border: `1.5px solid ${currentStation.color}44`,
                }}
              >
                <span role="img" aria-hidden="true">
                  {currentStation.logoEmoji}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold font-display text-foreground truncate leading-tight">
                  {currentStation.nameHebrew}
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {error ? (
                    <>
                      <AlertCircle className="w-3 h-3 text-destructive shrink-0" />
                      <span className="text-destructive truncate">{error}</span>
                    </>
                  ) : isLoading ? (
                    <span className="text-primary">מתחבר...</span>
                  ) : isPlaying ? (
                    <span className="text-primary">● שידור חי</span>
                  ) : (
                    <span>{currentStation.frequency}</span>
                  )}
                </p>
              </div>
            </div>

            {/* Playback controls — play button ALWAYS clickable */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => prevStation(stations)}
                data-ocid="bar-prev-btn"
                className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-smooth"
                aria-label="תחנה קודמת"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => togglePlay()}
                data-ocid="bar-play-pause-btn"
                className={[
                  "w-10 h-10 rounded-full flex items-center justify-center transition-smooth",
                  "bg-primary text-primary-foreground hover:bg-primary/90 shadow-md glow-primary",
                  "hover:scale-105 active:scale-95",
                ].join(" ")}
                aria-label={isPlaying ? "השהה" : "נגן"}
              >
                {isLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => nextStation(stations)}
                data-ocid="bar-next-btn"
                className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-smooth"
                aria-label="תחנה הבאה"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Volume — hidden on small screens */}
            <div className="hidden sm:flex items-center gap-2 w-36 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                data-ocid="bar-mute-btn"
                className="text-muted-foreground hover:text-foreground transition-smooth"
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
                data-ocid="bar-volume-slider"
                aria-label="עוצמת קול"
                className="flex-1 h-1.5 rounded-full accent-primary cursor-pointer"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
