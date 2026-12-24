"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ChevronLeft, ChevronRight, Clock, FileText, Flag, Grid3x3, Image as ImageIcon, Languages, Play, Send,
} from "lucide-react";
import type { Attempt, Question, QuestionGroup, Test } from "@/lib/types";
import { getTestPartLabel, isListeningPart, isToeicListeningReading } from "@/lib/toeic";
import { acceptedAnswers, exceedsWordLimit, hasAnswer, isCorrectAnswer, isTextQuestion, restoreAnswers, restorePracticeChecked, packPracticeAnswers } from "@/lib/test-answers";
import { dbBrowser } from "@/lib/db/client";
import { cn, formatDuration, isEnglish } from "@/lib/utils";
import { stopSpeaking } from "@/lib/tts";
import { AudioBar } from "./AudioBar";
import { Markdown } from "@/components/Markdown";
import { ReportButton } from "@/components/ReportButton";
import { ResultView, computeResult } from "./ResultView";
import { LogoMark } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

type Phase = "intro" | "running" | "result" | "review";

export function TestRunner({
  test,
  groups,
  mode,
  parts,
  timeLimitMinutes,
  initialAttempt,
}: {
  test: Test;
  groups: QuestionGroup[];
  mode: "exam" | "practice";
  parts: number[];
  timeLimitMinutes: number;
  initialAttempt?: Attempt;
}) {
  const router = useRouter();
  const toeic = isToeicListeningReading(test);
  const questions = useMemo(() => groups.flatMap((g) => g.questions), [groups]);
  const [phase, setPhase] = useState<Phase>(initialAttempt ? initialAttempt.status === "submitted" ? "result" : "running" : "intro");
  const [answers, setAnswers] = useState<Record<string, string>>(() => restoreAnswers(initialAttempt?.answers));
  const [revealed, setRevealed] = useState<Set<string>>(() => mode === "practice" && initialAttempt?.status === "in_progress" ? restorePracticeChecked(questions, initialAttempt.answers) : new Set<string>());
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [gi, setGi] = useState(0);
  const [activeQ, setActiveQ] = useState(0);
  const [elapsed, setElapsed] = useState(initialAttempt?.time_spent_seconds ?? 0);
  const [showPalette, setShowPalette] = useState(false);
  const [showVi, setShowVi] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(initialAttempt?.id ?? null);
  const [saving, setSaving] = useState(false);
  const answersRef = useRef(answers);
  const checkedRef = useRef(revealed);
  const elapsedRef = useRef(elapsed);
  const busyRef = useRef(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const pendingSave = useRef<Promise<boolean> | null>(null);

  const group = groups[gi];
  const limit = timeLimitMinutes * 60;
  const remaining = limit ? limit - elapsed : 0;
  const reviewing = phase === "review";

  // Timer
  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      if (busyRef.current) return;
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  const submit = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    stopSpeaking();
    setSaving(true);
    setSaveError(null);
    const snapshot = answersRef.current;
    const seconds = elapsedRef.current;
    const r = computeResult(questions, snapshot, parts, toeic);
    try {
      if (pendingSave.current) await pendingSave.current;
      const sb = dbBrowser();
      const { data: u } = await sb.auth.getUser();
      if (attemptId && !u.user) throw new Error("Phiên đăng nhập đã hết hạn.");
      if (u.user) {
        const payload = {
          answers: snapshot,
          status: "submitted",
          correct_listening: r.correctL,
          correct_reading: r.correctR,
          score_listening: r.scoreL,
          score_reading: r.scoreR,
          total_score: r.total,
          time_spent_seconds: seconds,
          submitted_at: new Date().toISOString(),
        };
        const { error } = attemptId
          ? await sb.from("test_attempts").update(payload).eq("id", attemptId).eq("status", "in_progress").select("id").single()
          : await sb.from("test_attempts").insert({ ...payload, user_id: u.user.id, test_id: test.id, mode, parts });
        if (error) throw error;
        const { error: studyError } = await sb.rpc("record_study", {
          _activity: "test", _ref: test.id, _correct: r.correctL + r.correctR, _total: questions.length,
          _xp: (r.correctL + r.correctR) * 2, _seconds: seconds,
        });
        if (studyError) setSaveError("Bài làm đã lưu, nhưng chưa cập nhật được thống kê học tập.");
      }
      const { error: countError } = await sb.rpc("increment_test_attempts", { _test: test.id });
      if (countError) setSaveError("Kết quả đã hoàn thành, nhưng chưa cập nhật được lượt làm bài.");
      setPhase("result");
      window.scrollTo(0, 0);
    } catch {
      setSaveError("Không thể lưu bài làm. Vui lòng thử nộp lại.");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }, [questions, parts, attemptId, test.id, mode, toeic]);

  // Auto-submit at time limit
  useEffect(() => {
    if (phase === "running" && limit && remaining <= 0 && !saving && !saveError) {
      const t = setTimeout(submit, 0);
      return () => clearTimeout(t);
    }
  }, [phase, limit, remaining, submit, saving, saveError]);

  const saveProgress = useCallback(async (): Promise<boolean> => {
    if (!attemptId) return true;
    if (busyRef.current) return false;
    // A later save must never be overwritten by an earlier in-flight save.
    while (pendingSave.current) await pendingSave.current;
    if (busyRef.current) return false;
    const save = (async () => {
      try {
        const { error } = await dbBrowser().from("test_attempts")
          .update({ answers: mode === "practice" ? packPracticeAnswers(questions, answersRef.current, checkedRef.current) : answersRef.current, time_spent_seconds: elapsedRef.current })
          .eq("id", attemptId).eq("status", "in_progress").select("id").single();
        if (error) throw error;
        setProgressError(null);
        return true;
      } catch {
        setProgressError("Không thể lưu tiến độ. Vui lòng kiểm tra kết nối.");
        return false;
      }
    })();
    pendingSave.current = save;
    const saved = await save;
    if (pendingSave.current === save) pendingSave.current = null;
    return saved;
  }, [attemptId, mode, questions]);

  // Autosave progress every 30s without restarting the interval on every tick.
  useEffect(() => {
    if (phase !== "running" || !attemptId) return;
    const t = setInterval(() => void saveProgress(), 30000);
    return () => clearInterval(t);
  }, [phase, attemptId, saveProgress]);

  async function start() {
    if (busyRef.current) return;
    busyRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const sb = dbBrowser();
      const { data: u } = await sb.auth.getUser();
      if (u.user) {
        const { data, error } = await sb.from("test_attempts")
          .insert({ user_id: u.user.id, test_id: test.id, mode, parts }).select("id").single();
        if (error) throw error;
        setAttemptId(data.id);
      }
      setPhase("running");
    } catch {
      setSaveError("Không thể bắt đầu bài làm. Vui lòng thử lại.");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  const choose = useCallback(
    (q: Question, key: string) => {
      if (busyRef.current || reviewing || checkedRef.current.has(q.id)) return;
      const next = { ...answersRef.current };
      if (key === "") delete next[q.id];
      else next[q.id] = key;
      answersRef.current = next;
      setAnswers(next);
      if (mode === "practice" && !isTextQuestion(q) && hasAnswer(key)) {
        checkedRef.current = new Set(checkedRef.current).add(q.id);
        setRevealed(checkedRef.current);
      }
    },
    [mode, reviewing],
  );

  const checkText = (q: Question) => {
    if (!busyRef.current && mode === "practice" && !reviewing && hasAnswer(answersRef.current[q.id])) {
      checkedRef.current = new Set(checkedRef.current).add(q.id);
      setRevealed(checkedRef.current);
      void saveProgress();
    }
  };

  const goGroup = useCallback(
    (i: number) => {
      stopSpeaking();
      setGi(Math.max(0, Math.min(groups.length - 1, i)));
      setActiveQ(0);
      setShowPalette(false);
    },
    [groups.length],
  );

  // Keyboard shortcuts
  useEffect(() => {
    if (phase !== "running" && phase !== "review") return;
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") goGroup(gi + 1);
      else if (e.key === "ArrowLeft") goGroup(gi - 1);
      else if (e.key === "ArrowDown") setActiveQ((a) => Math.min(a + 1, group.questions.length - 1));
      else if (e.key === "ArrowUp") setActiveQ((a) => Math.max(a - 1, 0));
      else if (["1", "2", "3", "4"].includes(e.key)) {
        const q = group.questions[activeQ];
        const opt = q?.options[Number(e.key) - 1];
        if (q && opt && !isTextQuestion(q)) choose(q, opt.key);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [phase, gi, activeQ, group, goGroup, choose]);

  useEffect(() => () => stopSpeaking(), []);

  if (!groups.length) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <p className="text-ui-muted">Đề này chưa có câu hỏi cho phần đã chọn.</p>
          <Link href="/luyen-de-toeic" className="btn btn-primary mt-4">Quay lại danh sách đề</Link>
        </div>
      </div>
    );
  }

  if (phase === "intro") {
    return (
      <div className="min-h-screen bg-ui-canvas">
        <TopBar onBack={() => router.push("/luyen-de-toeic")} />
        <div className="mx-auto mt-10 max-w-xl px-4">
          <div className="card p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ui-brand-tint text-ui-brand-text"><FileText className="h-7 w-7" /></div>
            <h1 className="mt-4 text-2xl font-extrabold">{test.title}</h1>
            <p className="mt-1 text-sm text-ui-muted">
              {mode === "exam" ? "Chế độ Luyện thi · Mô phỏng đề thi thật, đáp án ẩn cho đến khi nộp bài." : "Chế độ Luyện tập · Xem đáp án và giải thích ngay sau mỗi câu."}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Stat label="Số câu" value={String(questions.length)} />
              <Stat label="Thời gian" value={limit ? `${timeLimitMinutes} phút` : "Không giới hạn"} />
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {parts.map((p) => <span key={p} className="chip">{getTestPartLabel(test, p)}</span>)}
            </div>
            <button className="btn btn-primary mt-6 !px-8" disabled={saving} onClick={start}><Play className="h-4 w-4" />Bắt đầu</button>
            {saveError && <p role="alert" className="mt-3 text-sm text-ui-rose-text">{saveError}</p>}
            {toeic && parts.some(isListeningPart) && <p className="mt-4 text-xs text-ui-faint">Hãy bật loa hoặc tai nghe để làm phần nghe.</p>}
          </div>
        </div>
      </div>
    );
  }

  if (phase === "result") {
    return (
      <ResultView
        test={test}
        mode={mode}
        questions={questions}
        answers={answers}
        parts={parts}
        elapsed={elapsed}
        onReview={() => {
          setRevealed(new Set(questions.map((q) => q.id)));
          setPhase("review");
          goGroup(0);
        }}
        onRetry={() => {
          answersRef.current = {};
          elapsedRef.current = 0;
          setAnswers({});
          setElapsed(0);
          setAttemptId(null);
          checkedRef.current = new Set();
          setRevealed(checkedRef.current);
          setFlagged(new Set());
          setSaveError(null);
          setProgressError(null);
          goGroup(0);
          setPhase("intro");
          router.push(`/luyen-de-toeic/${test.slug}?mode=${mode}&parts=${parts.join(",")}${limit ? `&time=${timeLimitMinutes}` : ""}`);
        }}
        saving={saving}
        saveError={saveError}
      />
    );
  }

  const isL = toeic ? isListeningPart(group.part) : Boolean(group.transcript || group.audio_url);
  const hasLeft = isL || Boolean(group.passage);
  const partLabel = getTestPartLabel(test, group.part);
  const answeredCount = questions.filter((q) => hasAnswer(answers[q.id])).length;

  return (
    <div className="flex h-screen flex-col bg-ui-canvas" data-no-tap={mode === "exam" && !reviewing ? "" : undefined}>
      <TopBar onBack={async () => { if (phase === "running" && !await saveProgress()) return; router.push("/luyen-de-toeic"); }}>
        <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm font-semibold",
          limit && remaining < 300 ? "bg-ui-rose-tint text-ui-rose-text" : "bg-ui-brand-tint text-ui-brand-strong")}>
          <Clock className="h-4 w-4" />
          {reviewing ? "Xem lại" : formatDuration(limit ? remaining : elapsed)}
        </span>
        <span className="hidden text-sm text-ui-muted sm:inline">Đã làm {answeredCount}/{questions.length}</span>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setShowVi((v) => !v)} className={cn("btn btn-ghost !px-2.5 !py-1.5", showVi && "bg-ui-brand-tint !text-ui-brand-strong")} title="Bản dịch">
            <Languages className="h-4 w-4" />
          </button>
          <button onClick={() => setShowPalette((v) => !v)} className="btn btn-ghost !px-2.5 !py-1.5" title="Danh sách câu">
            <Grid3x3 className="h-4 w-4" />
          </button>
          {reviewing ? (
            <button className="btn btn-primary !py-1.5" onClick={() => setPhase("result")}>Kết quả</button>
          ) : (
            <button
              className="btn btn-primary !py-1.5"
              disabled={saving}
              onClick={() => {
                const left = questions.length - answeredCount;
                if (confirm(left ? `Bạn còn ${left} câu chưa làm. Nộp bài?` : "Nộp bài?")) submit();
              }}
            >
              <Send className="h-4 w-4" />Nộp bài
            </button>
          )}
        </div>
      </TopBar>

      {(saveError || progressError) && <p role="alert" className="px-4 py-2 text-sm text-ui-rose-text">{saveError || progressError}</p>}
      <div className="relative flex min-h-0 flex-1">
        <div className={cn("grid min-h-0 flex-1", hasLeft ? "lg:grid-cols-2" : "grid-cols-1")}>
          {hasLeft && (
            <div className="min-h-0 overflow-y-auto border-r border-ui-line bg-ui-brand-tint/40 p-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ui-brand-strong">
                {partLabel}
              </div>
              {isL && (
                <AudioBar key={group.id} transcript={group.transcript} audioUrl={group.audio_url} autoPlay={mode === "exam" && !reviewing} />
              )}
              {toeic && group.part === 1 && <PhotoCard group={group} />}
              {group.passage && (
                <div className="card mt-4 p-5">
                  <div lang="en"><Markdown className="prose-sm">{group.passage}</Markdown></div>
                  {showVi && group.passage_vi && (
                    <div className="mt-4 border-t border-dashed border-ui-line pt-4">
                      <Markdown className="prose-sm text-ui-secondary">{group.passage_vi}</Markdown>
                    </div>
                  )}
                </div>
              )}
              {isL && (reviewing || group.questions.every((q) => revealed.has(q.id))) && group.transcript && (
                <div className="card mt-4 p-4 text-sm">
                  <div className="mb-2 font-bold text-ui-body">Transcript</div>
                  <pre lang="en" className="whitespace-pre-wrap font-sans text-ui-body">{group.transcript}</pre>
                  {group.transcript_vi && <pre className="mt-3 whitespace-pre-wrap border-t border-dashed pt-3 font-sans text-ui-muted">{group.transcript_vi}</pre>}
                </div>
              )}
            </div>
          )}
          <div className="min-h-0 overflow-y-auto p-4">
            {!hasLeft && <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ui-brand-strong">{partLabel}</div>}
            <div className="mx-auto max-w-3xl space-y-4">
              {group.instructions && <p className="card p-3 text-sm text-ui-secondary">{group.instructions}</p>}
              {group.questions.map((q, qi) => (
                <QuestionCard
                  key={q.id}
                  q={q}
                  active={qi === activeQ}
                  selected={answers[q.id]}
                  revealed={reviewing || revealed.has(q.id)}
                  disabled={saving || reviewing}
                  practice={mode === "practice"}
                  onCheck={() => checkText(q)}
                  hideOptionText={toeic && (q.part === 1 || q.part === 2) && !revealed.has(q.id)}
                  flagged={flagged.has(q.id)}
                  showVi={showVi}
                  onFocus={() => setActiveQ(qi)}
                  onChoose={(k) => choose(q, k)}
                  onFlag={() =>
                    setFlagged((s) => {
                      const n = new Set(s);
                      if (n.has(q.id)) n.delete(q.id);
                      else n.add(q.id);
                      return n;
                    })
                  }
                />
              ))}
            </div>
          </div>
        </div>

        {showPalette && (
          <div className="absolute inset-y-0 right-0 z-20 w-80 overflow-y-auto border-l border-ui-line bg-ui-surface p-4 shadow-2xl">
            <div className="mb-3 font-bold">Danh sách câu hỏi</div>
            {parts.map((p) => {
              const qs = questions.filter((q) => q.part === p);
              if (!qs.length) return null;
              return (
                <div key={p} className="mb-4">
                  <div className="mb-1.5 text-xs font-semibold text-ui-muted">{getTestPartLabel(test, p)}</div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {qs.map((q) => {
                      const g = groups.findIndex((x) => x.id === q.group_id);
                      const state = reviewing || revealed.has(q.id)
                        ? isCorrectAnswer(q, answers[q.id]) ? "bg-ui-emerald-fill text-white" : hasAnswer(answers[q.id]) ? "bg-ui-rose-fill text-white" : "bg-ui-track"
                        : hasAnswer(answers[q.id]) ? "bg-ui-brand-fill text-white" : "bg-ui-subtle text-ui-secondary";
                      return (
                        <button key={q.id} onClick={() => goGroup(g)} className={cn("relative rounded-md py-1.5 text-xs font-semibold", state, g === gi && "ring-2 ring-ui-brand-outline")}>
                          {q.number}
                          {flagged.has(q.id) && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-orange-500" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-ui-line bg-ui-surface px-4 py-2.5">
        <ReportButton questionId={group.questions[activeQ]?.id} />
        <div className="flex items-center gap-2">
          <button className="btn btn-outline !py-1.5" disabled={gi === 0} onClick={() => goGroup(gi - 1)}><ChevronLeft className="h-4 w-4" />Trước</button>
          <span className="text-sm text-ui-muted">
            Câu {group.questions[0]?.number}
            {group.questions.length > 1 && `–${group.questions.at(-1)?.number}`}
          </span>
          <button className="btn btn-primary !py-1.5" disabled={gi === groups.length - 1} onClick={() => goGroup(gi + 1)}>Tiếp<ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}

function TopBar({ onBack, children }: { onBack: () => void; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-1.5 border-b border-ui-line bg-ui-surface px-2 py-2 sm:h-14 sm:flex-nowrap sm:gap-3 sm:px-4 sm:py-0">
      <button onClick={onBack} className="rounded-lg p-1.5 hover:bg-ui-subtle" aria-label="Quay lại"><ArrowLeft className="h-5 w-5" /></button>
      <LogoMark size={30} />
      <ThemeToggle />
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-ui-line bg-ui-canvas p-3">
      <div className="text-xs text-ui-muted">{label}</div>
      <div className="text-lg font-extrabold">{value}</div>
    </div>
  );
}

function PhotoCard({ group }: { group: QuestionGroup }) {
  if (group.image_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={group.image_url} alt={group.image_description ?? "Part 1"} className="mt-4 w-full rounded-2xl object-cover" />;
  }
  return (
    <div className="mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 p-6 text-slate-100">
      <div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-widest text-ui-faint"><ImageIcon className="h-4 w-4" />Mô tả hình ảnh</div>
      <p className="text-[15px] leading-relaxed">{group.image_description}</p>
    </div>
  );
}

function QuestionCard({
  q, active, selected, revealed, disabled, practice, hideOptionText, flagged, showVi, onFocus, onChoose, onCheck, onFlag,
}: {
  q: Question;
  active: boolean;
  selected?: string;
  revealed: boolean;
  disabled: boolean;
  practice: boolean;
  hideOptionText: boolean;
  flagged: boolean;
  showVi: boolean;
  onFocus: () => void;
  onChoose: (k: string) => void;
  onCheck: () => void;
  onFlag: () => void;
}) {
  return (
    <div onClick={onFocus} className={cn("card p-4 transition", active && "ring-2 ring-ui-brand-line")}>
      <div className="flex items-start gap-2">
        <span className="font-bold text-ui-brand-text">Câu {q.number}.</span>
        <p lang={isEnglish(q.question_text) ? "en" : undefined} className="flex-1 font-medium text-ui-strong">{q.question_text ?? (q.part === 2 ? "Mark your answer on your answer sheet." : "")}</p>
        <button onClick={onFlag} className={cn("rounded p-1", flagged ? "text-ui-orange-bright" : "text-ui-inactive hover:text-ui-muted")} aria-label="Đánh dấu">
          <Flag className="h-4 w-4" />
        </button>
      </div>
      <div className={cn("mt-3 grid gap-2", (q.question_type === "tfng" || q.question_type === "ynng") && "sm:grid-cols-3")}>
        {isTextQuestion(q) ? (
          <div className="space-y-2">
            <label htmlFor={`answer-${q.id}`} className="block text-sm font-medium">Câu trả lời</label>
            <input id={`answer-${q.id}`} type="text" autoComplete="off" spellCheck={false}
              className="w-full rounded-xl border border-ui-line bg-ui-surface px-3 py-2.5 text-sm"
              value={selected ?? ""} disabled={disabled || revealed}
              onFocus={onFocus} onChange={(event) => onChoose(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing && practice && !revealed && hasAnswer(selected)) { event.preventDefault(); onCheck(); } }} />
            {q.answer_data?.max_words && <p className="text-xs text-ui-muted">Tối đa {q.answer_data.max_words} từ.</p>}
            {selected && exceedsWordLimit(q, selected) && <p className="text-xs text-ui-rose-text">Câu trả lời vượt quá giới hạn từ.</p>}
            {practice && !revealed && <button className="btn btn-outline" disabled={disabled || !hasAnswer(selected)} onClick={onCheck}>Kiểm tra đáp án</button>}
          </div>
        ) : q.question_type === "matching" ? (
          <div className="space-y-2">
            <label htmlFor={`answer-${q.id}`} className="block text-sm font-medium">Chọn đáp án phù hợp</label>
            <select id={`answer-${q.id}`} value={selected ?? ""} disabled={disabled || revealed}
              className={cn("w-full rounded-xl border border-ui-line bg-ui-surface px-3 py-2.5 text-sm", revealed && (isCorrectAnswer(q, selected) ? "border-emerald-400" : "border-rose-400"))}
              onFocus={onFocus} onChange={(event) => onChoose(event.target.value)}>
              <option value="">Chọn đáp án...</option>
              {q.options.map(o => <option key={o.key} value={o.key}>{o.key} · {o.text}</option>)}
            </select>
            {revealed && <p className="text-sm text-ui-emerald-text">{q.correct_answer} · {q.options.find(o => o.key === q.correct_answer)?.text}</p>}
          </div>
        ) : q.options.map((o) => {
          const isSel = selected === o.key;
          const isRight = o.key === q.correct_answer;
          return (
            <button
              key={o.key}
              onClick={() => onChoose(o.key)}
              aria-pressed={isSel}
              disabled={disabled || revealed}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm motion-safe:transition",
                !revealed && isSel && "border-brand-400 bg-ui-brand-tint",
                !revealed && !isSel && "border-ui-line hover:border-ui-brand-outline hover:bg-ui-canvas",
                revealed && isRight && "border-emerald-400 bg-ui-emerald-tint",
                revealed && isSel && !isRight && "border-rose-400 bg-ui-rose-tint",
                revealed && !isSel && !isRight && "border-ui-line opacity-70",
              )}
            >
              <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                isSel ? "bg-ui-brand-fill text-white" : "bg-ui-subtle text-ui-secondary",
                revealed && isRight && "bg-ui-emerald-fill text-white",
                revealed && isSel && !isRight && "bg-ui-rose-fill text-white")}>
                {o.key}
              </span>
              {!hideOptionText && <span>{o.text}</span>}
            </button>
          );
        })}
      </div>
      {revealed && (
        <div className="mt-3 space-y-2 rounded-xl bg-ui-canvas p-3 text-sm">
          <div>
            <span className="font-semibold">Đáp án đúng: </span>
            <span className="font-bold text-ui-emerald-text">{acceptedAnswers(q).join(" / ")}</span>
            {hasAnswer(selected) && !isCorrectAnswer(q, selected) && <span className="ml-2 text-ui-rose-text">({isTextQuestion(q) ? "Bạn trả lời" : "Bạn chọn"} {selected})</span>}
            {hasAnswer(selected) && isCorrectAnswer(q, selected) && isTextQuestion(q) && <span className="ml-2 text-ui-emerald-text">(Chính xác)</span>}
            {!hasAnswer(selected) && <span className="ml-2 text-ui-faint">(Bỏ trống)</span>}
          </div>
          {q.explanation && <div className="text-ui-body"><span className="font-semibold">Giải thích: </span>{q.explanation}</div>}
          {(showVi || revealed) && q.translation && <div className="text-ui-muted"><span className="font-semibold">Dịch: </span>{q.translation}</div>}
        </div>
      )}
    </div>
  );
}
