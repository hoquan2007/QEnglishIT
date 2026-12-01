import type { Question, Test } from "./types";

export type GradedQuestion = Pick<Question, "correct_answer" | "question_type" | "answer_data">;

export function isTextQuestion(q: GradedQuestion): boolean {
  return q.question_type === "gap_fill" || q.question_type === "short_answer";
}

export function hasAnswer(answer?: string): boolean {
  return typeof answer === "string" && answer.trim().length > 0;
}

export function wordCount(answer: string): number {
  return answer.trim().split(/\s+/).filter(Boolean).length;
}

export function exceedsWordLimit(q: GradedQuestion, answer: string): boolean {
  const max = q.answer_data?.max_words;
  return isTextQuestion(q) && typeof max === "number" && max > 0 && wordCount(answer) > max;
}

export function acceptedAnswers(q: GradedQuestion): string[] {
  return [...new Set([q.correct_answer, ...(isTextQuestion(q) ? q.answer_data?.accepted ?? [] : [])])];
}

export function isCorrectAnswer(q: GradedQuestion, answer?: string): boolean {
  if (!hasAnswer(answer) || answer === undefined) return false;
  if (!isTextQuestion(q)) return answer === q.correct_answer;
  if (exceedsWordLimit(q, answer)) return false;
  const normalize = (value: string) => {
    const trimmed = value.trim().replace(/\s+/g, " ");
    return q.answer_data?.case_sensitive ? trimmed : trimmed.toLowerCase();
  };
  return acceptedAnswers(q).some((accepted) => normalize(accepted) === normalize(answer));
}

export type StructuredScore = { label: string; value: string; detail: string; caveat: string };

// Estimated cutoffs for full 40-question sections; see docs/EXAM_SCORING.md.
const reading = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [20, 5.5], [16, 5], [13, 4.5], [10, 4]];
const listening = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [11, 4]];
const half = (value: number) => Math.round(value * 2) / 2;

type ScoreQuestion = Pick<Question, "id" | "part" | "correct_answer" | "question_type" | "answer_data">;
export function getStructuredExamScore(test: Pick<Test, "exam_type" | "total_questions" | "sections">, questions: ScoreQuestion[], answers: Record<string, string>): StructuredScore | null {
  if (!questions.length || questions.length !== test.total_questions || new Set(questions.map(q => q.id)).size !== questions.length) return null;
  const count = (qs: ScoreQuestion[]) => qs.filter(q => isCorrectAnswer(q, answers[q.id])).length;
  const correct = count(questions);
  const detail = `${correct}/${questions.length} câu đúng`;
  if (test.exam_type === "ielts_academic_reading" || test.exam_type === "ielts_listening") {
    if (questions.length !== 40) return null;
    const isReading = test.exam_type === "ielts_academic_reading";
    const band = (isReading ? reading : listening).find(([minimum]) => correct >= minimum)?.[1];
    return { label: `Band ${isReading ? "Academic Reading" : "Listening"} ước tính`, value: band !== undefined ? band.toFixed(1) : questions.some(q => hasAnswer(answers[q.id])) ? "<4.0" : "0.0", detail, caveat: "Ngưỡng quy đổi có thể thay đổi theo đề thi. Đây là band của một kỹ năng, chưa phải band IELTS Overall." };
  }
  if (test.exam_type === "thpt") return { label: "Điểm THPT luyện tập", value: `${(correct * 10 / questions.length).toFixed(2)}/10`, detail, caveat: "Quy đổi theo số câu đúng, mỗi câu có trọng số bằng nhau." };
  if (test.exam_type === "vstep") {
    const l = test.sections?.find(s => s.key === "listening");
    const r = test.sections?.find(s => s.key === "reading");
    if (!l?.parts?.length || !r?.parts?.length || l.count !== 35 || r.count !== 40 || questions.length !== 75 || l.parts.some(p => r.parts!.includes(p))) return null;
    const lq = questions.filter(q => l.parts!.includes(q.part));
    const rq = questions.filter(q => r.parts!.includes(q.part));
    if (lq.length !== l.count || rq.length !== r.count) return null;
    const ls = half(count(lq) * 10 / lq.length);
    const rs = half(count(rq) * 10 / rq.length);
    const average = half((ls + rs) / 2);
    const level = average >= 8.5 ? "Bậc 5" : average >= 6 ? "Bậc 4" : average >= 4 ? "Bậc 3" : "Dưới bậc 3";
    return { label: "VSTEP ước tính (Nghe/Đọc)", value: level, detail: `Nghe ${ls.toFixed(1)}/10 · Đọc ${rs.toFixed(1)}/10 · TB ${average.toFixed(1)}/10`, caveat: "Ước tính từ hai kỹ năng với quy đổi tuyến tính. VSTEP chính thức yêu cầu điểm cả bốn kỹ năng." };
  }
  return null;
}


const practiceCheckedKey = "__practice_checked_v1";
type PracticeQuestion = Pick<Question, "id" | "correct_answer" | "question_type" | "answer_data">;

export function restoreAnswers(saved: Record<string, string> = {}): Record<string, string> {
  return Object.fromEntries(Object.entries(saved).filter(([key]) => key !== practiceCheckedKey));
}

export function restorePracticeChecked(questions: PracticeQuestion[], saved: Record<string, string>): Set<string> {
  let checked: unknown = [];
  try { checked = JSON.parse(saved[practiceCheckedKey] ?? "[]"); } catch { /* Legacy or invalid metadata. */ }
  const ids = new Set(Array.isArray(checked) ? checked : []);
  return new Set(questions.filter(q => hasAnswer(saved[q.id]) && (!isTextQuestion(q) || ids.has(q.id))).map(q => q.id));
}

export function packPracticeAnswers(questions: PracticeQuestion[], answers: Record<string, string>, checked: Set<string>): Record<string, string> {
  const ids = questions.filter(q => isTextQuestion(q) && checked.has(q.id) && hasAnswer(answers[q.id])).map(q => q.id);
  const clean = restoreAnswers(answers);
  return ids.length ? { ...clean, [practiceCheckedKey]: JSON.stringify(ids) } : clean;
}

export const PLACEMENT_LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;
export const PLACEMENT_SKILLS = ["grammar", "vocabulary", "reading", "listening"] as const;
type PlacementQuestion = ScoreQuestion & Pick<Question, "difficulty" | "skill_tags" | "tags">;

export function getPlacementResult(test: Pick<Test, "exam_type" | "total_questions" | "sections">, questions: PlacementQuestion[], answers: Record<string, string>, mode: "exam" | "practice") {
  if (test.exam_type !== "cefr_placement" || !questions.length || new Set(questions.map(q => q.id)).size !== questions.length) return null;
  const stats = (items: PlacementQuestion[]) => ({ total: items.length, correct: items.filter(q => isCorrectAnswer(q, answers[q.id])).length });
  const answered = questions.filter(q => hasAnswer(answers[q.id])).length;
  const tiers = PLACEMENT_LEVELS.map((level, index) => ({ level, ...stats(questions.filter(q => q.difficulty === index + 1)) }));
  const qualified = mode === "exam" && answered > 0 && test.total_questions === 60 && questions.length === 60
    && tiers.every(t => t.total >= 8) && tiers.reduce((sum, t) => sum + t.total, 0) === 60;
  const firstUnmet = tiers.findIndex(t => t.correct / t.total < 0.7);
  const mastered = firstUnmet < 0 ? tiers.length : firstUnmet;
  const estimatedLevel = qualified ? mastered === 0 ? "Dưới A1" : PLACEMENT_LEVELS[mastered - 1] : null;
  const studyLevel = qualified ? PLACEMENT_LEVELS[Math.min(mastered, tiers.length - 1)] : null;
  const skills = PLACEMENT_SKILLS.map(skill => {
    const aliases = skill === "vocabulary" ? [skill, "vocab"] : [skill];
    const parts = test.sections?.filter(s => aliases.includes(s.key.toLowerCase())).flatMap(s => s.parts ?? []) ?? [];
    const items = questions.filter(q => parts.includes(q.part) || [...(q.skill_tags ?? []), ...(q.tags ?? [])].some(tag => aliases.includes(tag.toLowerCase())));
    return { skill, ...stats(items) };
  }).filter(s => s.total >= 3).sort((a, b) => a.correct / a.total - b.correct / b.total);
  return { ...stats(questions), answered, tiers, estimatedLevel, studyLevel, skills, mode };
}
