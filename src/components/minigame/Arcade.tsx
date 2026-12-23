"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Flame, LoaderCircle, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, X } from "lucide-react";
import { gameBySlug, type GameKey } from "@/lib/minigame/catalog";
import { loadDeck, type DeckId } from "@/lib/minigame/deck";
import { multiplier, type Outcome } from "@/lib/minigame/round";
import { keepBest, saveRound, toggleMuted, useLocal, type Saved } from "@/lib/minigame/save";
import { loadSfx, sfx } from "@/lib/minigame/sfx";
import type { GameWord } from "@/lib/minigame/words";
import { speakWord, stopSpeaking } from "@/lib/tts";
import { cn, formatNumber, shuffle } from "@/lib/utils";
import { DeckPicker } from "./DeckPicker";
import type { GameProps, Hud } from "./play";

const VIEWS: Record<GameKey, React.ComponentType<GameProps>> = {
  match: dynamic(() => import("./MatchGame").then((m) => m.MatchGame), { ssr: false }),
  meteor: dynamic(() => import("./MeteorGame").then((m) => m.MeteorGame), { ssr: false }),
  fishing: dynamic(() => import("./FishingGame").then((m) => m.FishingGame), { ssr: false }),
};
type Phase = "setup" | "loading" | "count" | "play" | "done";
type Result = { outcome: Outcome; best: boolean; saved: Saved | null };

export function Arcade({ slug, lesson }: { slug: string; lesson?: string }) {
  const game = gameBySlug(slug)!;
  const [deck, setDeck] = useState<DeckId | null>(lesson ? `lesson:${lesson}` : "level:A2");
  const [phase, setPhase] = useState<Phase>("setup");
  const [error, setError] = useState<string | null>(null);
  const [pool, setPool] = useState<GameWord[]>([]);
  const [words, setWords] = useState<GameWord[]>([]);
  const [roundNo, setRoundNo] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const local = useLocal();
  const playing = phase === "count" || phase === "play" || phase === "done";

  function begin(list: GameWord[]) {
    setWords(list);
    setResult(null);
    setRoundNo((n) => n + 1);
    setPhase("count");
  }
  async function start() {
    if (!deck) return;
    loadSfx();
    setError(null);
    setPhase("loading");
    try {
      const usable = (await loadDeck(deck)).filter(game.usable);
      if (usable.length < game.min) {
        setError(deck === "due"
          ? `Bạn có ${usable.length} từ đến hạn dùng được cho game này, cần ít nhất ${game.min}. Hãy chọn cấp độ hoặc bài học khác.`
          : `Bộ này chỉ có ${usable.length} từ hợp với game, cần ít nhất ${game.min}. Hãy chọn bộ khác.`);
        setPhase("setup");
        return;
      }
      setPool(usable);
      begin(usable);
    } catch {
      setError("Không tải được từ vựng. Kiểm tra mạng rồi thử lại.");
      setPhase("setup");
    }
  }
  function again(missedFirst: boolean) {
    const missed = missedFirst ? pool.filter((w) => result?.outcome.wrong.includes(w.id)) : [];
    begin([...shuffle(missed), ...shuffle(pool.filter((w) => !missed.includes(w)))]);
  }
  function end(outcome: Outcome) {
    const best = keepBest(game.key, outcome.score);
    sfx(best ? "best" : "end", 0.4);
    setResult({ outcome, best, saved: null });
    setPhase("done");
    void saveRound(game.key, deck!, outcome).catch((): Saved => ({ status: "failed" })).then((saved) => setResult((r) => (r?.outcome === outcome ? { ...r, saved } : r)));
  }
  function leave() {
    stopSpeaking();
    setPhase("setup");
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="card p-5 md:p-7">
          <DeckPicker value={deck} onChange={(d) => { setDeck(d); setError(null); }} />
          {error && <p role="alert" className="mt-4 rounded-xl bg-ui-rose-tint p-3 text-sm font-medium text-ui-rose-strong">{error}</p>}
          <button type="button" disabled={!deck || phase === "loading"} onClick={() => void start()} className="btn btn-primary mt-5 w-full !py-3.5 !text-base">
            {phase === "loading" ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}{phase === "loading" ? "Đang chuẩn bị…" : "Bắt đầu chơi"}
          </button>
        </div>
        <aside className="card p-5">
          <h2 className="font-bold text-ui-strong">Cách chơi</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ui-secondary">{game.how.map((h) => <li key={h}>{h}</li>)}</ol>
          <p className="mt-4 flex items-center gap-2 border-t border-ui-line pt-4 text-sm text-ui-secondary"><Trophy className="h-4 w-4 text-ui-amber-bright" />Kỷ lục trên máy này: <b className="text-ui-strong">{formatNumber(local.best[game.key] ?? 0)}</b></p>
        </aside>
      </div>
      {playing && (
        <Stage key={roundNo} title={game.title} scene={game.scene} view={game.key} words={words} phase={phase} result={result} pool={pool} muted={local.muted} score={local.best[game.key] ?? 0}
          onReady={() => setPhase("play")} onEnd={end} onLeave={leave} onAgain={again} />
      )}
    </>
  );
}

/** Full-screen playing area. It follows the visible part of the screen, so a phone keyboard never covers the input. */
function Stage({ title, scene, view, words, phase, result, pool, muted, score, onReady, onEnd, onLeave, onAgain }: {
  title: string; scene: string; view: GameKey; words: GameWord[]; phase: Phase; result: Result | null; pool: GameWord[]; muted: boolean; score: number;
  onReady: () => void; onEnd: (o: Outcome) => void; onLeave: () => void; onAgain: (missedFirst: boolean) => void;
}) {
  const [hud, setHud] = useState<Hud>({ score: 0, combo: 0, info: "" });
  const [count, setCount] = useState(3);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const Game = VIEWS[view];

  useEffect(() => {
    if (phase !== "count") return;
    const t = window.setTimeout(() => (count > 1 ? setCount(count - 1) : onReady()), 700);
    return () => window.clearTimeout(t);
  }, [phase, count, onReady]);

  useEffect(() => {
    const el = box.current!, vv = window.visualViewport, before = document.activeElement as HTMLElement | null;
    const fit = () => {
      el.style.top = `${vv?.offsetTop ?? 0}px`;
      el.style.height = `${vv?.height ?? window.innerHeight}px`;
    };
    fit();
    el.focus({ preventScroll: true });
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    return () => {
      document.documentElement.style.overflow = overflow;
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const key = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && phase === "play") setPaused(!paused);
    if (e.key !== "Tab") return;
    // Keep keyboard focus inside the dialog.
    const all = [...(box.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input, a[href]") ?? [])].filter((x) => !x.closest("[inert]"));
    const edge = e.shiftKey ? all[0] : all.at(-1);
    if (all.length && (document.activeElement === edge || !box.current?.contains(document.activeElement))) {
      e.preventDefault();
      (e.shiftKey ? all.at(-1) : all[0])?.focus();
    }
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => key(e);
    const onHide = () => { if (document.hidden) setPaused(true); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  const times = multiplier(hud.combo), hold = phase === "play" && paused;
  const icon = "grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 hover:bg-white/25";
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={cn("fixed inset-x-0 top-0 z-[60] flex h-dvh flex-col overflow-hidden text-white outline-none", scene)}>
      <div className="flex items-center gap-2 bg-slate-950/80 px-3 py-2">
        <button type="button" className={icon} onClick={onLeave} aria-label="Thoát game"><X className="h-5 w-5" /></button>
        <div className="min-w-0 flex-1 text-center leading-tight">
          <span className="text-xl font-extrabold tabular-nums">{formatNumber(hud.score)}</span>
          {times > 1 && <span key={times} className="mini-pop ml-2 inline-flex items-center gap-0.5 rounded-full bg-orange-700 px-2 py-0.5 text-sm font-bold"><Flame className="h-3.5 w-3.5" />×{times}</span>}
          <span className="block text-sm font-semibold text-slate-200 tabular-nums">{(phase === "play" && hud.info) || title}</span>
        </div>
        <button type="button" className={icon} onClick={toggleMuted} aria-pressed={muted} aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}>{muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</button>
        <button type="button" className={icon} disabled={phase !== "play"} onClick={() => setPaused(!paused)} aria-label={paused ? "Chơi tiếp" : "Tạm dừng"}>{paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}</button>
      </div>
      <div className="relative min-h-0 flex-1">
        {phase === "count" && <div className="grid h-full place-items-center"><span key={count} className="mini-pop text-9xl font-extrabold">{count}</span></div>}
        {phase === "play" && <div className="h-full" inert={hold}><Game words={words} paused={paused} onHud={setHud} onEnd={onEnd} /></div>}
        {hold && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950 p-4">
            <div className="text-center">
              <h2 className="text-3xl font-extrabold">Tạm dừng</h2>
              <div className="mt-5 flex justify-center gap-3">
                <button type="button" autoFocus className="btn btn-primary !px-6 !py-3" onClick={() => setPaused(false)}><Play className="h-5 w-5" />Chơi tiếp</button>
                <button type="button" className="btn bg-white/15 !px-6 !py-3 hover:bg-white/25" onClick={onLeave}>Thoát</button>
              </div>
            </div>
          </div>
        )}
        {phase === "done" && result && <Results result={result} pool={pool} record={score} onAgain={onAgain} onLeave={onLeave} />}
      </div>
    </div>
  );
}

function Results({ result, pool, record, onAgain, onLeave }: { result: Result; pool: GameWord[]; record: number; onAgain: (missedFirst: boolean) => void; onLeave: () => void }) {
  const { outcome: o, best, saved } = result;
  const missed = o.wrong.map((id) => pool.find((w) => w.id === id)).filter((w): w is GameWord => !!w);
  return (
    <div className="h-full overflow-y-auto bg-slate-950/60 p-4">
      <div className="mx-auto max-w-xl rounded-3xl border border-ui-line bg-ui-surface p-6 text-ui-body shadow-2xl">
        <div className="text-center">
          <p className="font-semibold text-ui-muted">{best ? "Kỷ lục mới!" : `Kỷ lục: ${formatNumber(record)}`}</p>
          <p className="mt-1 text-5xl font-extrabold text-ui-title">{formatNumber(o.score)}</p>
          <p className="mt-2 text-sm text-ui-secondary">Đúng <b>{o.correct}/{o.total}</b> · chuỗi dài nhất <b>{o.bestCombo}</b></p>
          <p role="status" className="mt-2 min-h-5 text-sm text-ui-secondary">
            {!saved ? "Đang lưu kết quả…"
              : saved.status === "guest" ? <><Link href="/login?next=/mini-game" className="font-semibold text-ui-brand-text underline">Đăng nhập</Link> để nhận XP và đưa từ sai vào lịch ôn.</>
              : saved.status === "failed" ? "Chưa lưu được kết quả vào tài khoản. Kỷ lục vẫn được giữ trên máy này."
              : `+${saved.xp} XP${saved.scheduled ? ` · ${saved.scheduled} từ sai đã vào lịch ôn` : ""}`}
          </p>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {missed.length > 0 && <button type="button" autoFocus className="btn btn-primary" onClick={() => onAgain(true)}><RotateCcw className="h-4 w-4" />Chơi lại với từ sai</button>}
          <button type="button" autoFocus={!missed.length} className={cn("btn", missed.length ? "btn-outline" : "btn-primary")} onClick={() => onAgain(false)}><RotateCcw className="h-4 w-4" />Chơi lại</button>
          <button type="button" className="btn btn-outline" onClick={onLeave}>Đổi bộ từ</button>
        </div>
        {missed.length > 0 && (
          <>
            <h3 className="mt-6 font-bold text-ui-strong">Từ cần ôn ({missed.length})</h3>
            <ul className="mt-2 divide-y divide-ui-divider">
              {missed.map((w) => (
                <li key={w.id} className="flex items-center gap-3 py-2.5">
                  <button type="button" onClick={() => speakWord(w)} aria-label={`Nghe ${w.word}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ui-brand-soft text-ui-brand-strong hover:bg-ui-brand-line"><Volume2 className="h-4 w-4" /></button>
                  <span className="min-w-0"><b lang="en" className="text-ui-strong">{w.word}</b> <span className="text-sm text-ui-muted">{w.ipa}</span><span className="block text-sm">{w.meaning_vi}</span></span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
