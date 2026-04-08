import type { Station } from "../types/station";

// Stream URLs sourced from Radio Browser API (de1.api.radio-browser.info)
// All verified with lastcheckok=1 as of January 2026.
// Preferred: HTTPS + MP3 for maximum browser compatibility.

export const stations: Station[] = [
  {
    id: "galgalatz",
    name: "Galgalatz",
    nameHebrew: "גלגלץ",
    frequency: "91.8 FM",
    // HTTPS API redirector — 2912 votes, lastcheckok=1
    streamUrl: "https://api.bynetcdn.com/Redirector/glz/glglz/ICE-LIVE",
    category: "music",
    logoEmoji: "🎵",
    color: "#D4A017",
  },
  {
    id: "galei-zahal",
    name: "Galei Zahal",
    nameHebrew: 'גלי צה"ל',
    frequency: "102.0 FM",
    // cybercdn.live HTTPS — mirrors the Radio Browser top-voted stream
    streamUrl: "https://cdn.cybercdn.live/Galatz/Live/icecast.audio",
    category: "talk",
    logoEmoji: "📻",
    color: "#2563EB",
  },
  {
    id: "kan-bet",
    name: "Kan Bet",
    nameHebrew: "כאן ב'",
    frequency: "95.0 FM",
    // streamtheworld HTTPS MP3 — 161 votes, lastcheckok=1
    streamUrl: "https://28563.live.streamtheworld.com/KAN_BET.mp3",
    category: "news",
    logoEmoji: "📰",
    color: "#16A34A",
  },
  {
    id: "kan-gimel",
    name: "Kan Gimel",
    nameHebrew: "כאן ג'",
    frequency: "99.5 FM",
    // streamtheworld HTTPS MP3 — lastcheckok=1
    streamUrl: "https://27873.live.streamtheworld.com/KAN_GIMMEL.mp3",
    category: "music",
    logoEmoji: "🎶",
    color: "#9333EA",
  },
  {
    id: "103fm",
    name: "Radio 103FM",
    nameHebrew: "103FM",
    frequency: "103.0 FM",
    // cybercdn.live HTTPS — 3859 votes, lastcheckok=1
    streamUrl: "https://cdn.cybercdn.live/103FM/Live/icecast.audio",
    category: "music",
    logoEmoji: "🔥",
    color: "#DC2626",
  },
  {
    id: "eco99",
    name: "Eco 99FM",
    nameHebrew: "אקו 99",
    frequency: "99.0 FM",
    // mediacast.co.il HTTPS — 597 votes, lastcheckok=1
    streamUrl: "https://eco-live.mediacast.co.il/99fm_aac",
    category: "music",
    logoEmoji: "🌿",
    color: "#0D9488",
  },
  {
    id: "radio-tel-aviv",
    name: "Radio Tel Aviv",
    nameHebrew: "רדיו תל אביב",
    frequency: "102.0 FM",
    // livecdn.biz HTTPS — 1056 votes, lastcheckok=1
    streamUrl: "https://102.livecdn.biz/102fm_aac",
    category: "music",
    logoEmoji: "🌆",
    color: "#EA580C",
  },
  {
    id: "kol-chai",
    name: "Kol Chai",
    nameHebrew: "קול חי",
    frequency: "93.0 FM",
    // 93fm.co.il HTTPS — 278 votes, lastcheckok=1
    streamUrl: "https://media2.93fm.co.il/live-new",
    category: "talk",
    logoEmoji: "✡️",
    color: "#B45309",
  },
  {
    id: "radio-jerusalem",
    name: "Radio Jerusalem",
    nameHebrew: "רדיו ירושלים",
    frequency: "101.3 FM",
    // streamgates.net HTTPS — 53 votes, lastcheckok=1
    streamUrl: "https://radio.streamgates.net/stream/101fm",
    category: "talk",
    logoEmoji: "🕌",
    color: "#92400E",
  },
  {
    id: "haifa-fm",
    name: "Radio Haifa",
    nameHebrew: "רדיו חיפה",
    frequency: "107.5 FM",
    // livecdn.biz HTTPS — lastcheckok=1
    streamUrl: "https://1075.livecdn.biz/radiohaifa",
    category: "talk",
    logoEmoji: "⚓",
    color: "#0891B2",
  },
];

export const categoryLabels: Record<Station["category"], string> = {
  music: "מוזיקה",
  talk: "דיבורים",
  news: "חדשות",
  sports: "ספורט",
};
