import { categoryLabels } from "../data/stations";
import type { Station } from "../types/station";

interface StationCardProps {
  station: Station;
  isActive: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  hasError: boolean;
  onPlay: (station: Station) => void;
}

export function StationCard({
  station,
  isActive,
  isPlaying,
  isLoading,
  hasError,
  onPlay,
}: StationCardProps) {
  return (
    <button
      type="button"
      onClick={() => onPlay(station)}
      aria-label={`נגן ${station.nameHebrew}`}
      aria-pressed={isActive}
      data-ocid={`station-card-${station.id}`}
      className={[
        "group relative flex flex-col items-center gap-2 p-4 rounded-xl border",
        "transition-smooth text-center w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isActive
          ? "station-card-active bg-card border-primary/60"
          : "bg-card border-border hover:border-primary/40 hover:bg-card/80 hover:-translate-y-0.5",
      ].join(" ")}
    >
      {/* Logo area */}
      <div
        className={[
          "relative w-14 h-14 rounded-xl flex items-center justify-center text-3xl",
          "shadow-inner flex-shrink-0 transition-smooth",
          isActive ? "scale-105" : "",
        ].join(" ")}
        style={{
          backgroundColor: `${station.color}${isActive ? "33" : "18"}`,
          border: `1.5px solid ${station.color}${isActive ? "66" : "30"}`,
        }}
      >
        <span role="img" aria-hidden="true">
          {station.logoEmoji}
        </span>

        {/* Buffering spinner overlay */}
        {isActive && isLoading && (
          <div className="absolute inset-0 rounded-xl flex items-center justify-center bg-background/70">
            <svg
              className="animate-spin w-6 h-6 text-primary"
              viewBox="0 0 24 24"
              fill="none"
              aria-label="טוען..."
            >
              <title>טוען...</title>
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
                strokeDasharray="31.4 31.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}

        {/* Playing pulse animation */}
        {isActive && isPlaying && !isLoading && (
          <span className="absolute inset-0 rounded-xl animate-ping opacity-20 ring-2 ring-primary" />
        )}
      </div>

      {/* Name */}
      <span
        className={[
          "text-sm font-semibold leading-tight line-clamp-2 font-display transition-smooth",
          isActive
            ? "text-foreground"
            : "text-muted-foreground group-hover:text-foreground",
        ].join(" ")}
      >
        {station.nameHebrew}
      </span>

      {/* Frequency */}
      <span className="text-xs text-muted-foreground">{station.frequency}</span>

      {/* Category badge */}
      <span
        className="text-[10px] px-2 py-0.5 rounded-full font-medium transition-smooth"
        style={{ backgroundColor: `${station.color}33`, color: station.color }}
      >
        {categoryLabels[station.category]}
      </span>

      {/* Play bars / play icon */}
      <div
        className={[
          "flex items-center justify-center gap-0.5 h-4 transition-smooth",
          isActive && isPlaying
            ? "opacity-100"
            : "opacity-0 group-hover:opacity-50",
        ].join(" ")}
        aria-hidden="true"
      >
        {isActive && isPlaying ? (
          [0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-0.5 rounded-full bg-primary animate-bounce"
              style={{
                height: `${8 + i * 3}px`,
                animationDelay: `${i * 0.15}s`,
              }}
            />
          ))
        ) : (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="text-muted-foreground"
            aria-hidden="true"
          >
            <title>נגן</title>
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </div>

      {/* Error dot */}
      {isActive && hasError && (
        <span
          className="absolute top-2 left-2 w-2 h-2 rounded-full bg-destructive"
          aria-label="שגיאה"
        />
      )}
    </button>
  );
}
