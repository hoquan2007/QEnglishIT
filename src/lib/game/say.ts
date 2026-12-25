import type { Choice } from "./types";

/** One reply the learner can give. */
export const c = (en: string, vi: string, to: string, more: Partial<Choice> = {}): Choice => ({ en, vi, to, tone: "good", ...more });
export const RUDE = "Nghe hơi cộc lốc. Thêm “please” hoặc mở đầu bằng “Can I…”, “Could I…” sẽ lịch sự hơn nhiều.";
