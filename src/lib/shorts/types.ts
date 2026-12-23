// Short-video feed ("Video ngắn"): curated vertical clips from YouTube Shorts, TikTok
// and Vimeo, played through each platform's official embed player, with sentence-level
// English + Vietnamese subtitles we store ourselves. Built by scripts/shorts/build.mts.

export type ShortPlatform = "youtube" | "tiktok" | "vimeo";

/** One subtitle line: start/end in seconds, English and Vietnamese text. */
export type ShortCue = { s: number; e: number; en: string; vi: string };

export type ShortPhrase = { en: string; vi: string };

export type ShortLevel = "A1" | "A2" | "B1" | "B2";

export type ShortVideo = {
  /** Stable key: `${platform}-${videoId}` */
  key: string;
  platform: ShortPlatform;
  videoId: string;
  url: string;
  title: string;
  titleVi: string;
  channel: string | null;
  /** YouTube @handle of the creator, for the channel link. */
  channelHandle: string | null;
  duration: number;
  topic: TopicSlug;
  level: ShortLevel;
  /** Captions came from the platform's speech recognition (cleaned up by AI). */
  autoCaptions: boolean;
  phrases: ShortPhrase[];
  cues: ShortCue[];
  addedAt: string;
};

export const TOPICS = [
  { slug: "doi-song", label: "Đời sống hằng ngày", emoji: "🏠" },
  { slug: "an-uong", label: "Ăn uống", emoji: "🍔" },
  { slug: "hai-huoc", label: "Hài hước", emoji: "😂" },
  { slug: "ban-be", label: "Bạn bè & làm quen", emoji: "👋" },
  { slug: "du-lich", label: "Du lịch", emoji: "✈️" },
  { slug: "mua-sam", label: "Mua sắm", emoji: "🛍️" },
  { slug: "cong-so", label: "Công sở", emoji: "💼" },
  { slug: "goi-dien", label: "Gọi điện", emoji: "📞" },
  { slug: "suc-khoe", label: "Sức khỏe", emoji: "🩺" },
  { slug: "gia-dinh", label: "Gia đình", emoji: "👨‍👩‍👧" },
  { slug: "tieng-long", label: "Tiếng lóng & thành ngữ", emoji: "🔥" },
  { slug: "phat-am", label: "Phát âm", emoji: "🗣️" },
  { slug: "tu-vung", label: "Từ vựng hay", emoji: "📚" },
  { slug: "phim-anh", label: "Học qua phim", emoji: "🎬" },
] as const;

export type TopicSlug = (typeof TOPICS)[number]["slug"];

export const LEVEL_LABEL: Record<ShortLevel, string> = {
  A1: "A1 · Mới bắt đầu",
  A2: "A2 · Cơ bản",
  B1: "B1 · Trung cấp",
  B2: "B2 · Khá",
};

export const PLATFORM_LABEL: Record<ShortPlatform, string> = {
  youtube: "YouTube Shorts",
  tiktok: "TikTok",
  vimeo: "Vimeo",
};
