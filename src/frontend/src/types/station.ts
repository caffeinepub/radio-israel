export interface Station {
  id: string;
  name: string;
  nameHebrew: string;
  frequency: string;
  streamUrl: string;
  category: "music" | "talk" | "news" | "sports";
  logoEmoji: string;
  color: string;
}
