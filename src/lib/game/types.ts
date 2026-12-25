export type Sex = "f" | "m";

export type Hero = {
  id: string;
  name: string;
  sex: Sex;
  model: string;
  job: string;
  bio: string;
  goalEn: string;
  goalVi: string;
  cash: number;
};

export type PlaceId =
  | "cafe" | "restaurant" | "clothes" | "market" | "hotel"
  | "clinic" | "police" | "library" | "office" | "station" | "park" | "taxi"
  | "square" | "museum" | "bank" | "post" | "bakery" | "phone"
  | "school" | "sports" | "fire"
  | "airport" | "cinema" | "site"
  | "beach" | "pier";

/** Parts of the city, each with its own look, people and bus stop. */
export type DistrictId = "center" | "oldtown" | "campus" | "airport" | "beach";
/** `x`, `z` and `span` (half-width in metres) frame the district on the map. */
export type District = { id: DistrictId; en: string; vi: string; icon: string; x: number; z: number; span: number };

export type Place = { id: PlaceId; en: string; vi: string; color: string; icon: string; district: DistrictId };

export type Item = { id: string; en: string; vi: string; price: number; energy?: number; icon: string };

/** What happens in the world when a line of dialogue is said. */
export type Effect =
  | { buy: string }
  | { goal: string }
  | { ride: PlaceId }
  | { shift: true };

export type Tone = "good" | "ok" | "rude";

export type Choice = {
  en: string;
  vi: string;
  to: string;
  tone?: Tone;
  /** Short Vietnamese coaching note shown after the learner says this line. */
  tip?: string;
  fx?: Effect[];
};

export type Beat = { en: string; vi: string; choices?: Choice[]; fx?: Effect[] };

export type Npc = {
  id: string;
  name: string;
  sex: Sex;
  role: string;
  model: string;
  voice: string;
  place: PlaceId;
  /** Used by the AI conversation mode. */
  persona: string;
  sells?: string[];
  goals: string[];
  script: Record<string, Beat>;
};

export type Mission = {
  id: string;
  title: string;
  desc: string;
  place: PlaceId;
  npc: string;
  cash: number;
  xp: number;
  /** What the learner must actually do, in English, for the AI to judge completion. */
  done: string;
  phrases: { en: string; vi: string }[];
};
