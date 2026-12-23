"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { Round } from "@/lib/minigame/round";
import { sfx } from "@/lib/minigame/sfx";
import { decoys, distinct, label, type GameWord } from "@/lib/minigame/words";
import { speakWord, stopSpeaking } from "@/lib/tts";
import { cn, shuffle } from "@/lib/utils";
import { useCalm, useFrame, type GameProps } from "./play";

const TURNS = 12, FISH = 5, REVEAL = 1.9;
const COLORS = ["blue", "orange", "pink", "green", "red"];
type Accent = "us" | "uk";
type Turn = { target: GameWord; accent: Accent; seconds: number; fish: { word: GameWord; color: string; delay: number; pace: number }[] };

function plan(words: GameWord[]): Turn[] {
  return distinct(words, TURNS).map((target, i) => {
    const colors = shuffle(COLORS);
    const accent: Accent = !target.audio_uk_url ? "us" : !target.audio_us_url ? "uk" : i % 2 ? "uk" : "us";
    return {
      target, accent, seconds: 10 - i * 0.25,
      fish: shuffle([target, ...decoys(target, words, FISH - 1)]).map((word, n) => ({ word, color: colors[n % colors.length], delay: Math.random() * 0.1, pace: 1.12 + Math.random() * 0.15 })),
    };
  });
}

export function FishingGame({ words, paused, onHud, onEnd }: GameProps) {
  const calm = useCalm();
  const [turns] = useState(() => plan(words));
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null); // word id, or "" when the fish got away
  const stage = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<number, HTMLElement>());
  const round = useRef<Round>(null);
  const game = useRef({ t: 0, reveal: 0, time: 0, answered: false, over: false });
  const current = () => (round.current ??= new Round());
  const turn = turns[at];
  const hud = (n = at) => onHud({ score: current().score, combo: current().combo, info: `Cá ${n + 1}/${turns.length}` });

  const say = useEffectEvent(() => speakWord(turn.target, turn.accent));
  useEffect(() => {
    if (paused) return;
    say();
    return stopSpeaking;
  }, [at, paused]);
  useEffect(() => {
    // The next word should start without a download pause.
    const next = turns[at + 1], url = next && (next.accent === "us" ? next.target.audio_us_url : next.target.audio_uk_url);
    if (url) new Audio(url).preload = "auto";
  }, [at, turns]);

  function answer(id: string) {
    const g = game.current;
    if (paused || g.answered || g.over) return;
    g.answered = true;
    g.reveal = REVEAL;
    const ok = id === turn.target.id;
    if (ok) current().hit(id, g.t < 0.4 ? 15 : 10);
    else current().miss(turn.target.id);
    sfx(ok ? "right" : "wrong");
    setPicked(id);
    hud();
  }

  useFrame(!paused, (dt) => {
    const g = game.current, width = stage.current?.clientWidth ?? 0;
    if (g.over) return;
    if (!g.time) hud();
    g.time += dt;
    if (g.answered) {
      g.reveal -= dt;
      if (g.reveal > 0) return;
      if (at + 1 >= turns.length) {
        g.over = true;
        onEnd(current().outcome(g.time));
        return;
      }
      g.t = 0;
      g.answered = false;
      setPicked(null);
      setAt(at + 1);
      hud(at + 1);
      return;
    }
    g.t += dt / turn.seconds;
    turn.fish.forEach((f, i) => {
      const el = els.current.get(i);
      if (!el) return;
      const size = el.offsetWidth;
      // Calm mode: the fish stay put and only the time bar moves. Otherwise each one crosses from edge to edge.
      const x = calm ? (((i * 2) % FISH) / (FISH - 1)) * (width - size) : (g.t - f.delay) * f.pace * (width + size) - size;
      el.style.transform = `translateX(${Math.round(x)}px)`;
    });
    if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, 1 - g.t)})`;
    if (g.t >= 1) answer("");
  });

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (paused) return;
    const n = Number(e.key);
    if (n >= 1 && n <= turn.fish.length) answer(turn.fish[n - 1].word.id);
    else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      say();
    }
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const caught = picked === turn.target.id;
  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-sky-300 via-sky-500 to-blue-800">
      <div className="z-10 mx-auto flex w-full max-w-xl flex-col items-center gap-2 px-3 pt-3">
        {picked === null ? (
          <button type="button" onClick={() => speakWord(turn.target, turn.accent)} className="flex h-14 items-center gap-2 rounded-full bg-white px-6 font-bold text-sky-900 shadow-lg hover:bg-sky-50">
            <Volume2 className="h-6 w-6" />Nghe lại <span className="text-sm font-medium text-sky-700">giọng {turn.accent === "us" ? "Mỹ" : "Anh"}</span>
          </button>
        ) : (
          <div role="status" className={cn("flex h-14 max-w-full items-center gap-2 rounded-full px-6 font-bold text-white shadow-lg", caught ? "bg-emerald-700" : "bg-rose-700")}>
            <span className="truncate"><span lang="en">{turn.target.word}</span> = {label(turn.target.meaning_vi) ?? turn.target.meaning_vi}</span>
          </div>
        )}
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/30"><div ref={bar} className="h-full origin-left rounded-full bg-white" /></div>
      </div>
      <div ref={stage} className="relative min-h-0 flex-1 overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-12 bg-[url(/game/mini/sand.webp)] bg-[length:64px_64px] bg-repeat-x" />
        {[["weed-green", "8%"], ["coral", "30%"], ["weed-pink", "55%"], ["rock", "72%"], ["weed-green", "88%"]].map(([art, left]) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={left} src={`/game/mini/${art}.webp`} alt="" className="absolute bottom-6 h-20 w-20 object-contain object-bottom" style={{ left }} />
        ))}
        <div className="absolute inset-x-0 bottom-8 top-2 flex flex-col">
          {turn.fish.map((f, i) => {
            const right = picked !== null && f.word.id === turn.target.id, wrong = picked === f.word.id && !right;
            return (
              <div key={`${at}-${f.word.id}`} className="relative min-h-0 flex-1">
                <button type="button" ref={(el) => { if (el) els.current.set(i, el); else els.current.delete(i); }} onClick={() => answer(f.word.id)}
                  className={cn("group absolute inset-y-0 left-0 grid w-36 place-items-center will-change-transform focus-visible:outline-none sm:w-44", picked !== null && !right && !wrong && "opacity-40")} style={{ transform: "translateX(-400px)" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/game/mini/fish-${f.color}.webp`} alt="" draggable={false} className={cn("col-start-1 row-start-1 h-full max-h-28 w-full object-contain", right && !calm && "mini-hop")} />
                  <span lang="en" className={cn("col-start-1 row-start-1 flex max-w-full items-center gap-1.5 rounded-lg bg-white/95 px-2 py-0.5 text-base font-bold text-slate-900 shadow group-focus-visible:ring-4 group-focus-visible:ring-amber-300 sm:text-lg", right && "bg-emerald-700 text-white", wrong && "bg-rose-700 text-white")}>
                    <kbd className="hidden font-sans text-xs font-semibold opacity-60 sm:inline">{i + 1}</kbd>{f.word.word}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
