import { catchable, matchable, typeable, type GameWord } from "./words";

export type GameKey = "match" | "meteor" | "fishing";
export type MiniGame = {
  key: GameKey; slug: string; title: string; skill: string; desc: string; how: string[]; art?: string; scene: string;
  /** Fewest usable words for a fair round. */
  min: number; usable: (w: GameWord) => boolean;
};

export const GAMES: MiniGame[] = [
  {
    key: "match", slug: "noi-tu", title: "Nối từ thần tốc", skill: "Nhớ nghĩa", desc: "Nối từ tiếng Anh với nghĩa tiếng Việt, càng nhanh càng nhiều điểm.",
    how: ["Bấm một từ tiếng Anh rồi bấm nghĩa đúng của nó.", "Đúng liên tiếp 4 lần thì điểm nhân đôi, tối đa nhân 4.", "Bạn có 60 giây."],
    scene: "bg-gradient-to-br from-violet-600 to-indigo-800", min: 10, usable: matchable,
  },
  {
    key: "meteor", slug: "ban-thien-thach", title: "Bắn thiên thạch", skill: "Chính tả", desc: "Gõ đúng từ tiếng Anh để bắn vỡ thiên thạch trước khi nó chạm đất.",
    how: ["Mỗi thiên thạch mang một nghĩa tiếng Việt và chữ cái đầu của từ tiếng Anh.", "Gõ đúng từ là tàu tự bắn, không cần bấm Enter. Bắn sớm được thêm điểm.", "Để lọt 3 thiên thạch là hết lượt. Nhớ tắt bộ gõ tiếng Việt."],
    art: "/game/mini/meteor-1.webp", scene: "bg-gradient-to-br from-slate-800 to-indigo-950", min: 12, usable: typeable,
  },
  {
    key: "fishing", slug: "cau-ca", title: "Câu cá nghe từ", skill: "Nghe từ", desc: "Nghe một từ và bắt con cá mang đúng từ đó trước khi nó bơi mất.",
    how: ["Nghe từ được đọc, giọng Mỹ hoặc giọng Anh.", "Bấm con cá mang đúng từ, hoặc bấm phím số 1 đến 5.", "Bấm Nghe lại (phím cách) bao nhiêu lần cũng được. Có 12 lượt."],
    art: "/game/mini/fish-orange.webp", scene: "bg-gradient-to-b from-sky-400 to-blue-700", min: 12, usable: catchable,
  },
];
export const gameBySlug = (slug: string) => GAMES.find((g) => g.slug === slug);

const common = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `common-${String(from + i).padStart(2, "0")}`);
/** The lessons of "3000 từ thông dụng – 30 bài" hold a single level each, apart from the few on a border, left out here. */
export const LEVELS = {
  A1: { label: "Mới bắt đầu", lessons: common(1, 5) },
  A2: { label: "Sơ cấp", lessons: common(7, 12) },
  B1: { label: "Trung cấp", lessons: common(14, 21) },
  B2: { label: "Khá", lessons: common(23, 27) },
  C1: { label: "Nâng cao", lessons: common(29, 30) },
} as const;
export type Level = keyof typeof LEVELS;
