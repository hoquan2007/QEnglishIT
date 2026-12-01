"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Clock, Flame, Play, Dumbbell } from "lucide-react";
import type { Attempt, Test } from "@/lib/types";
import { EXAM_LABELS, examType, filterExamTests } from "@/lib/exam-catalog";
import { isToeicListeningReading } from "@/lib/toeic";
import { formatNumber } from "@/lib/utils";
import { ModeDialog } from "./ModeDialog";
import { useAuthUser } from "@/lib/useAuth";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Cards rendered per collection before "Xem thêm" — keeps the DOM light on long lists. */
const PAGE = 9;

export function TestGrid({ tests, fixedParts }: { tests: Test[]; fixedParts?: number[] }) {
  const user = useAuthUser();
  const [allAttempts, setAllAttempts] = useState<Attempt[]>([]);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    supabaseBrowser()
      .from("test_attempts")
      .select("*")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .then(({ data }) => alive && setAllAttempts((data ?? []) as Attempt[]));
    return () => {
      alive = false;
    };
  }, [user]);
  const attempts = useMemo(() => {
    if (!user) return [];
    const part = fixedParts?.length === 1 ? fixedParts[0] : null;
    return part === null ? allAttempts : allAttempts.filter((a) => a.parts.length === 1 && a.parts[0] === part);
  }, [user, allAttempts, fixedParts]);
  const [examFilter, setExamFilter] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [level, setLevel] = useState("all");
  const examTypes = useMemo(() => [...new Set(tests.map(examType))], [tests]);
  const levels = useMemo(() => [...new Set(tests.map(t => t.level || "unknown"))].sort(), [tests]);
  const difficulties = useMemo(() => [...new Set(tests.map(t => String(t.difficulty ?? "unknown")))].sort(), [tests]);
  const filtered = useMemo(() => filterExamTests(tests, { type: examFilter, difficulty, level }), [tests, examFilter, difficulty, level]);
  const collections = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach((t) => m.set(t.collection, (m.get(t.collection) ?? 0) + 1));
    return [...m.entries()];
  }, [filtered]);
  const [filter, setFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [dialog, setDialog] = useState<{ test: Test; mode: "exam" | "practice" } | null>(null);

  const status = (t: Test) => {
    const mine = attempts.filter((a) => a.test_id === t.id);
    const done = mine.filter((a) => a.status === "submitted" && a.total_score !== null && a.parts.length === 7);
    if (done.length) {
      const best = Math.max(...done.map((a) => a.total_score ?? 0));
      return { label: `Đã làm ${done.length} lần · Cao nhất ${best}/990`, tone: "bg-ui-emerald-tint text-ui-emerald-strong" };
    }
    if (mine.some((a) => a.status === "in_progress")) return { label: "Đang làm dở", tone: "bg-ui-amber-tint text-ui-amber-strong" };
    if (mine.length) return {
      label: `Đã làm ${mine.length} lần${isToeicListeningReading(t) ? " theo Part" : ""}`,
      tone: "bg-ui-sky-tint text-ui-sky-strong",
    };
    return { label: "Chưa làm bài", tone: "bg-ui-canvas text-ui-muted" };
  };

  const shown = collections.filter(([c]) => filter === "all" || filter === c);
  const resetCollection = () => setFilter("all");

  return (
    <>
      {!fixedParts && <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-3">
        <label className="text-sm font-semibold">Loại đề
          <select className="input mt-1 w-full" value={examFilter} onChange={e => { setExamFilter(e.target.value); resetCollection(); }}>
            <option value="all">Tất cả loại đề</option>
            {examTypes.map(t => <option key={t} value={t}>{EXAM_LABELS[t]}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Độ khó
          <select className="input mt-1 w-full" value={difficulty} onChange={e => { setDifficulty(e.target.value); resetCollection(); }}>
            <option value="all">Tất cả độ khó</option>
            {difficulties.map(d => <option key={d} value={d}>{d === "unknown" ? "Chưa phân loại" : `Mức ${d}`}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Trình độ
          <select className="input mt-1 w-full" value={level} onChange={e => { setLevel(e.target.value); resetCollection(); }}>
            <option value="all">Tất cả trình độ</option>
            {levels.map(l => <option key={l} value={l}>{l === "unknown" ? "Chưa phân loại" : l}</option>)}
          </select>
        </label>
      </div>}
      <div className="mb-6 flex flex-wrap gap-2">
        <button className="chip" data-active={filter === "all"} onClick={() => setFilter("all")}>Tất cả ({filtered.length})</button>
        {collections.map(([c, n]) => (
          <button key={c} className="chip" data-active={filter === c} onClick={() => setFilter(c)}>{c} ({n})</button>
        ))}
      </div>
      {shown.length === 0 && <div className="card p-10 text-center text-ui-muted">{tests.length === 0 ? "Đang cập nhật đề thi..." : "Không có đề phù hợp với bộ lọc."}</div>}
      {shown.map(([c, n]) => (
        <section key={c} className="mb-10">
          <h2 className="mb-4 text-lg font-extrabold">{c} <span className="text-sm font-medium text-ui-faint">{n} đề</span></h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.filter((t) => t.collection === c).slice(0, expanded[c] ? undefined : PAGE).map((t, i) => {
              const st = status(t);
              return (
                <div key={t.id} className="reveal card lift p-4">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ui-brand-fill text-xs font-bold text-white">{i + 1}</span>
                    <h3 className="min-w-0 font-bold">{t.title}</h3>
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-ui-orange-tint px-2 py-0.5 text-[11px] font-semibold text-ui-orange-text">
                      <Flame className="h-3 w-3" />{formatNumber(t.attempts_count)} lượt làm
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-ui-muted"><span>{EXAM_LABELS[examType(t)]}</span>{t.level && <span>· {t.level}</span>}{t.difficulty && <span>· Mức {t.difficulty}</span>}</div>
                  <div className="mt-3 flex gap-4 text-xs text-ui-muted">
                    <span className="flex items-center gap-1"><FileText className="h-3.5 w-3.5" />{fixedParts ? "Theo Part" : `${t.total_questions} câu`}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{t.duration_minutes} phút</span>
                  </div>
                  <div className={`mt-3 rounded-lg px-3 py-2 text-xs ${st.tone}`}>{st.label}</div>
                  {t.exam_type === "toeic_sw" && t.sw_revision_id ? <Link className="btn btn-primary mt-3 w-full !py-2" href={`/luyen-de-toeic/${t.slug}`}><Play className="h-4 w-4" />Thi Speaking &amp; Writing</Link> : <div className={`mt-3 grid gap-2 ${t.exam_type === "cefr_placement" ? "grid-cols-1" : "grid-cols-2"}`}>
                    <button className="btn btn-primary !py-2" onClick={() => setDialog({ test: t, mode: "exam" })}><Play className="h-4 w-4" />Thi thử</button>
                    {t.exam_type !== "cefr_placement" && <button className="btn btn-outline !py-2" onClick={() => setDialog({ test: t, mode: "practice" })}><Dumbbell className="h-4 w-4" />Luyện tập</button>}
                  </div>}
                </div>
              );
            })}
          </div>
          {n > PAGE && (
            <div className="mt-4 text-center">
              <button className="btn btn-outline" onClick={() => setExpanded((e) => ({ ...e, [c]: !e[c] }))}>
                {expanded[c] ? "Thu gọn" : `Xem thêm ${n - PAGE} đề`}
              </button>
            </div>
          )}
        </section>
      ))}
      {dialog && <ModeDialog test={dialog.test} initialMode={dialog.mode} fixedParts={fixedParts} onClose={() => setDialog(null)} />}
    </>
  );
}
