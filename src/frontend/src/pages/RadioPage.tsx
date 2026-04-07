import { Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { NowPlayingPanel } from "../components/NowPlayingPanel";
import { PlayerBar } from "../components/PlayerBar";
import { StationCard } from "../components/StationCard";
import { categoryLabels, stations } from "../data/stations";
import { useRadioPlayer } from "../hooks/useRadioPlayer";
import type { Station } from "../types/station";

type FilterCategory = "all" | Station["category"];

const FILTERS: { value: FilterCategory; label: string }[] = [
  { value: "all", label: "כל התחנות" },
  { value: "music", label: categoryLabels.music },
  { value: "news", label: categoryLabels.news },
  { value: "talk", label: categoryLabels.talk },
  { value: "sports", label: categoryLabels.sports },
];

export default function RadioPage() {
  const player = useRadioPlayer();
  const [filter, setFilter] = useState<FilterCategory>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return stations.filter((s) => {
      const matchCat = filter === "all" || s.category === filter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        s.nameHebrew.includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.frequency.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [filter, search]);

  const handleStationClick = (station: Station) => {
    if (player.currentStation?.id === station.id) {
      player.togglePlay();
    } else {
      player.play(station);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col dark" dir="rtl">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-40 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold shadow-sm">
              <span role="img" aria-label="רדיו">
                📻
              </span>
            </div>
            <h1 className="font-display text-lg font-bold text-foreground tracking-tight">
              רדיו ישראל
            </h1>
          </div>

          {/* Search */}
          <div className="relative flex-1 max-w-sm mr-auto">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <input
              type="search"
              placeholder="חפש תחנה..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-ocid="search-input"
              dir="rtl"
              className={[
                "w-full bg-input border border-border rounded-xl",
                "pr-10 pl-4 py-2 text-sm text-foreground placeholder:text-muted-foreground",
                "focus:outline-none focus:ring-2 focus:ring-ring transition-smooth",
              ].join(" ")}
            />
          </div>
        </div>

        {/* Category filters */}
        <div
          className="max-w-5xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto"
          role="tablist"
          aria-label="סנן לפי קטגוריה"
          data-ocid="category-filters"
        >
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              data-ocid={`filter-${value}`}
              className={[
                "shrink-0 px-4 py-1.5 rounded-full text-xs font-medium transition-smooth",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filter === value
                  ? "bg-primary text-primary-foreground glow-primary shadow-sm"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/50",
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 pt-5 pb-28">
        {/* Now Playing Panel */}
        <NowPlayingPanel {...player} />

        {/* Section header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            {filter === "all"
              ? "כל התחנות"
              : categoryLabels[filter as Station["category"]]}
          </h2>
          <span className="text-xs text-muted-foreground">
            {filtered.length} תחנות
          </span>
        </div>

        {/* Station grid */}
        <AnimatePresence mode="wait">
          {filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 gap-3 text-center"
              data-ocid="empty-state"
            >
              <span className="text-5xl">🔇</span>
              <p className="text-foreground font-semibold text-lg">
                לא נמצאו תחנות
              </p>
              <p className="text-muted-foreground text-sm">
                נסה לשנות את החיפוש או הקטגוריה
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                data-ocid="empty-state-clear"
                className="mt-1 text-sm text-primary underline underline-offset-2 hover:no-underline transition-smooth"
              >
                נקה סינון
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              layout
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
              data-ocid="station-grid"
            >
              {filtered.map((station, i) => (
                <motion.div
                  key={station.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.25 }}
                >
                  <StationCard
                    station={station}
                    isActive={player.currentStation?.id === station.id}
                    isPlaying={
                      player.isPlaying &&
                      player.currentStation?.id === station.id
                    }
                    isLoading={
                      player.isLoading &&
                      player.currentStation?.id === station.id
                    }
                    hasError={
                      !!player.error && player.currentStation?.id === station.id
                    }
                    onPlay={handleStationClick}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Fixed player bar */}
      <PlayerBar {...player} />
    </div>
  );
}
