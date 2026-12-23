"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpenText, CheckCircle2, Eye, EyeOff, Headphones, Lightbulb, ListChecks, Mic, MicOff, Pause, Play, RotateCcw, Theater, Turtle, Volume2 } from "lucide-react";
import { Quiz } from "@/components/Quiz";
import { CAST, type CastId, type Story } from "@/lib/daily/stories";
import { canListen, compareSpeech, listen, playLine, stopLine } from "@/lib/speech";
import { cn } from "@/lib/utils";

type Mode = "listen" | "act" | "quiz";
const PASS = 0.7;

export function StoryPlayer({ story, next }: { story: Story; next: { slug: string; titleVi: string } | null }) {
  const [mode, setMode] = useState<Mode>("listen");
  const pick = (m: Mode) => { stopLine(); setMode(m); };
  useEffect(() => () => stopLine(), []);
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Cách học">
        {([["listen", "Nghe chuyện", Headphones], ["act", "Nhập vai", Theater], ["quiz", "Kiểm tra", ListChecks]] as const).map(([k, label, Icon]) => (
          <button key={k} aria-pressed={mode === k} onClick={() => pick(k)} className={cn("btn !py-2", mode === k ? "btn-primary" : "btn-outline")}><Icon className="h-4 w-4" />{label}</button>
        ))}
      </div>
      <div className="mt-5">
        {mode === "listen" && <ListenMode story={story} onAct={() => pick("act")} />}
        {mode === "act" && <ActMode story={story} onQuiz={() => pick("quiz")} />}
        {mode === "quiz" && (
          <>
            <Quiz activity="daily_life" refId={`daily:${story.slug}`} progressType="daily_life"
              items={story.quiz.map((q) => ({ question_text: q.q, options: q.options.map((text, i) => ({ key: "ABC"[i], text })), correct_answer: "ABC"[q.answer], explanation: q.why }))} />
            {next && <Link href={`/doi-song-hang-ngay/${next.slug}`} className="btn btn-outline mt-4 w-full">Chuyện tiếp theo: {next.titleVi}<ArrowRight className="h-4 w-4" /></Link>}
          </>
        )}
      </div>
    </div>
  );
}

function Face({ who, size = 44 }: { who: CastId; size?: number }) {
  const c = CAST[who];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/game/faces/${c.model}.webp`} alt="" width={size} height={size} className="shrink-0 rounded-full bg-ui-subtle object-cover" style={{ width: size, height: size, boxShadow: `0 0 0 2px ${c.color}` }} />;
}

function ListenMode({ story, onAct }: { story: Story; onAct: () => void }) {
  const [at, setAt] = useState(-1);
  const [auto, setAuto] = useState(false);
  const [slow, setSlow] = useState(false);
  const [vi, setVi] = useState(true);
  const run = useRef(0);
  const rows = useRef<(HTMLLIElement | null)[]>([]);

  async function play(from: number, all: boolean) {
    const id = ++run.current;
    setAuto(all);
    for (let i = from; i < story.lines.length; i++) {
      const [who, en] = story.lines[i];
      setAt(i);
      rows.current[i]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      await playLine(CAST[who].voice, en, { rate: slow ? 0.75 : 1 });
      if (run.current !== id) return;
      if (!all) break;
      await new Promise((r) => setTimeout(r, 380));
      if (run.current !== id) return;
    }
    setAuto(false);
    setAt(-1);
  }
  function stop() { run.current++; stopLine(); setAuto(false); setAt(-1); }
  useEffect(() => { const r = run; return () => { r.current++; }; }, []);

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-primary" onClick={() => (auto ? stop() : void play(0, true))}>{auto ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{auto ? "Dừng" : "Nghe cả chuyện"}</button>
          <button className="btn btn-ghost" aria-pressed={slow} onClick={() => setSlow(!slow)}><Turtle className="h-4 w-4" />{slow ? "Đang chậm" : "Nghe chậm"}</button>
          <button className="btn btn-ghost" aria-pressed={vi} onClick={() => setVi(!vi)}>{vi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}Tiếng Việt</button>
        </div>
        <ol className="mt-4 space-y-1">
          {story.lines.map(([who, en, vn], i) => (
            <li key={i} ref={(el) => { rows.current[i] = el; }}>
              <button onClick={() => void play(i, false)} className={cn("flex w-full items-start gap-3 rounded-xl p-2.5 text-left", at === i ? "bg-ui-brand-tint ring-1 ring-ui-brand-line" : "hover:bg-ui-canvas")}>
                <Face who={who} />
                <span className="min-w-0 flex-1">
                  <span className="text-xs font-bold text-ui-muted">{CAST[who].name}</span>
                  <span lang="en" className="block font-medium text-ui-strong">{en}</span>
                  {vi && <span className="block text-sm text-ui-muted">{vn}</span>}
                </span>
                <Volume2 className="mt-3 h-4 w-4 shrink-0 text-ui-brand-text" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
        <button className="btn btn-outline mt-4 w-full" onClick={onAct}><Theater className="h-4 w-4" />Đóng vai một nhân vật</button>
      </div>
      <aside className="card h-fit p-4 sm:p-5">
        <h2 className="flex items-center gap-2 font-bold"><BookOpenText className="h-4 w-4 text-ui-brand-text" />Câu nên nhớ</h2>
        <ul className="mt-3 space-y-4">
          {story.phrases.map((p) => (
            <li key={p.en}>
              <button onClick={() => { run.current++; setAuto(false); setAt(-1); void playLine("af_heart", p.en, { rate: slow ? 0.75 : 1 }); }} className="flex w-full items-start gap-2 text-left">
                <span className="flex-1"><span lang="en" className="block font-semibold text-ui-strong">{p.en}</span><span className="block text-sm text-ui-secondary">{p.vi}</span></span>
                <Volume2 className="mt-1 h-4 w-4 shrink-0 text-ui-brand-text" aria-label="Nghe" />
              </button>
              <p className="mt-1 text-xs leading-relaxed text-ui-muted">{p.note}</p>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function ActMode({ story, onQuiz }: { story: Story; onQuiz: () => void }) {
  const cast = [...new Set(story.lines.map((l) => l[0]))];
  const [role, setRole] = useState<CastId | null>(null);
  if (!role) {
    return (
      <div className="card p-5">
        <h2 className="text-lg font-bold">Bạn muốn vào vai ai?</h2>
        <p className="mt-1 text-sm text-ui-muted">Nhân vật còn lại sẽ nói với bạn. Tới lượt mình, bạn đọc to câu của nhân vật.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {cast.map((id) => (
            <button key={id} onClick={() => setRole(id)} className="flex items-center gap-4 rounded-2xl border border-ui-line p-4 text-left hover:border-brand-400 hover:bg-ui-brand-tint">
              <Face who={id} size={64} />
              <span><span className="block font-bold">{CAST[id].name}</span><span className="block text-sm text-ui-muted">{CAST[id].about}</span><span className="mt-1 block text-xs font-semibold text-ui-brand-text">{story.lines.filter((l) => l[0] === id).length} câu thoại</span></span>
            </button>
          ))}
        </div>
      </div>
    );
  }
  return <Scene key={role} story={story} role={role} onChange={() => { stopLine(); setRole(null); }} onQuiz={onQuiz} />;
}

type Take = { said: string; score: number; marks: { word: string; ok: boolean }[] };

function Scene({ story, role, onChange, onQuiz }: { story: Story; role: CastId; onChange: () => void; onQuiz: () => void }) {
  const [i, setI] = useState(0);
  const [hearing, setHearing] = useState<string | null>(null);
  const [take, setTake] = useState<Take | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const stopHearing = useRef<(() => void) | null>(null);
  const [mic] = useState(canListen);
  const done = i >= story.lines.length;
  const line = done ? null : story.lines[i];
  const mine = line?.[0] === role;

  useEffect(() => {
    if (!line || mine) return;
    let live = true;
    const t = window.setTimeout(() => {
      void playLine(CAST[line[0]].voice, line[1]).then(() => { if (live) setI((n) => n + 1); });
    }, 350);
    return () => { live = false; window.clearTimeout(t); };
  }, [line, mine]);
  useEffect(() => () => { stopHearing.current?.(); stopLine(); }, []);

  function record() {
    if (!line) return;
    if (hearing !== null) { stopHearing.current?.(); setHearing(null); return; }
    setNotice(null); setTake(null); setHearing("");
    stopHearing.current = listen({
      partial: setHearing,
      result: (alts) => {
        setHearing(null);
        const best = alts.map((said) => ({ said, ...compareSpeech(said, line[1]) })).sort((a, b) => b.score - a.score)[0];
        if (best) setTake(best);
      },
      error: (m) => { setHearing(null); setNotice(m); },
    });
  }
  function go() {
    if (take) setScores((s) => [...s, take.score]);
    setTake(null); setNotice(null);
    setI(i + 1);
  }

  if (done) {
    const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
    return (
      <div className="card p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-ui-emerald-bright" />
        <h2 className="mt-3 text-xl font-extrabold">Diễn xong rồi!</h2>
        <p className="mt-1 text-ui-secondary">{avg === null ? "Lần tới hãy bấm micro để được chấm phát âm nhé." : `Trung bình bạn nói khớp ${Math.round(avg * 100)}% lời thoại.`}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button className="btn btn-outline" onClick={() => { setI(0); setScores([]); }}><RotateCcw className="h-4 w-4" />Diễn lại</button>
          <button className="btn btn-outline" onClick={onChange}><Theater className="h-4 w-4" />Đổi vai</button>
          <button className="btn btn-primary" onClick={onQuiz}><ListChecks className="h-4 w-4" />Làm bài kiểm tra</button>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-ui-muted">Câu {i + 1}/{story.lines.length}</span>
        <button className="font-semibold text-ui-brand-text hover:underline" onClick={onChange}>Đổi vai</button>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ui-track"><div className="h-full origin-left bg-brand-500 transition-transform" style={{ transform: `scaleX(${i / story.lines.length})` }} /></div>
      <div className="mt-6 flex flex-col items-center text-center" aria-live="polite">
        <Face who={line![0]} size={96} />
        <p className="mt-3 text-sm font-bold text-ui-muted">{mine ? `Tới lượt bạn (${CAST[role].name})` : `${CAST[line![0]].name} đang nói`}</p>
        <p lang="en" className="mt-1 max-w-xl text-xl font-bold leading-snug text-ui-strong sm:text-2xl">
          {take ? take.marks.map((m, k) => <span key={k} className={m.ok ? "text-ui-emerald-text" : "text-ui-rose-text underline decoration-dotted underline-offset-4"}>{m.word} </span>) : line![1]}
        </p>
        <p className="mt-1.5 text-ui-muted">{line![2]}</p>
      </div>
      {mine && (
        <div className="mt-6 flex flex-col items-center gap-3">
          <div className="flex items-center gap-3">
            <button aria-label="Nghe mẫu" onClick={() => void playLine(CAST[role].voice, line![1])} className="grid h-12 w-12 place-items-center rounded-full border border-ui-line text-ui-brand-text hover:bg-ui-brand-tint"><Volume2 className="h-5 w-5" /></button>
            {mic && <button aria-label={hearing !== null ? "Dừng ghi" : "Bấm để nói"} onClick={record} className={cn("grid h-16 w-16 place-items-center rounded-full text-white", hearing !== null ? "animate-pulse bg-ui-rose-fill" : "bg-ui-brand-fill hover:bg-ui-brand-fill-hover")}>{hearing !== null ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}</button>}
            <button aria-label="Câu tiếp theo" onClick={go} className="grid h-12 w-12 place-items-center rounded-full border border-ui-line text-ui-brand-text hover:bg-ui-brand-tint"><ArrowRight className="h-5 w-5" /></button>
          </div>
          {hearing !== null && <p className="text-sm text-ui-muted">{hearing || "Đang nghe bạn nói…"}</p>}
          {!mic && <p className="max-w-md text-center text-sm text-ui-muted">Trình duyệt này chưa chấm được giọng nói. Hãy đọc to rồi bấm mũi tên. Chrome và Edge có hỗ trợ chấm.</p>}
          {notice && <p role="status" className="text-sm text-ui-amber-strong">{notice}</p>}
          {take && (
            <div className={cn("w-full max-w-md rounded-xl p-3 text-center text-sm", take.score >= PASS ? "bg-ui-emerald-tint text-ui-emerald-deep" : "bg-ui-amber-tint text-ui-amber-strong")}>
              <p className="font-bold">Khớp {Math.round(take.score * 100)}%</p>
              <p className="flex items-center justify-center gap-1.5">{take.score >= PASS ? "Rất tốt, đi tiếp thôi!" : <><Lightbulb className="h-4 w-4" />Nghe mẫu rồi thử lại các từ gạch chân.</>}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
