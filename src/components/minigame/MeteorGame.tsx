"use client";

import { useEffect, useRef, useState } from "react";
import { Round } from "@/lib/minigame/round";
import { sfx } from "@/lib/minigame/sfx";
import { isMuted } from "@/lib/minigame/save";
import { hint, label, nextMeteor, typed, type GameWord } from "@/lib/minigame/words";
import { speakWord } from "@/lib/tts";
import { cn } from "@/lib/utils";
import { useCalm, useFrame, type GameProps } from "./play";

const TOTAL = 20, LIVES = 3;
type Rock = { word: GameWord; x: number; art: number; hit: boolean };
type Falling = { word: GameWord; lane: number; y: number; speed: number };

export function MeteorGame({ words, paused, onHud, onEnd }: GameProps) {
  const calm = useCalm();
  const [rocks, setRocks] = useState<Rock[]>([]);
  const [text, setText] = useState("");
  const [foreign, setForeign] = useState(false);
  const [note, setNote] = useState<{ word: GameWord; ok: boolean } | null>(null);
  const [ship, setShip] = useState(50);
  const [beam, setBeam] = useState<{ x: number; y: number } | null>(null);
  const [ready, setReady] = useState(false); // phones only open the keyboard after a tap, so wait for it
  const stage = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const timers = useRef(new Set<number>());
  const round = useRef<Round>(null);
  const game = useRef({ falling: [] as Falling[], queue: words, sent: 0, lives: LIVES, wait: 0.3, time: 0, over: false });
  const total = Math.min(TOTAL, words.length);
  const current = () => (round.current ??= new Round());
  const hud = () => onHud({ score: current().score, combo: current().combo, info: `${"♥".repeat(game.current.lives)}${"♡".repeat(LIVES - game.current.lives)}` });
  const later = (ms: number, run: () => void) => {
    const id = window.setTimeout(() => { timers.current.delete(id); run(); }, ms);
    timers.current.add(id);
  };
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach((id) => window.clearTimeout(id));
  }, []);
  useEffect(() => {
    if (!paused) input.current?.focus({ preventScroll: true });
  }, [paused]);

  function spawn(lanes: number) {
    const g = game.current;
    const free = Array.from({ length: lanes }, (_, i) => i).filter((l) => !g.falling.some((f) => f.lane === l && f.y < 0.45));
    const word = free.length ? nextMeteor(g.queue, g.falling.map((f) => f.word)) : null;
    if (!word) return;
    const lane = free[Math.floor(Math.random() * free.length)], pace = g.sent / total;
    g.queue = g.queue.filter((w) => w.id !== word.id);
    g.falling.push({ word, lane, y: 0, speed: 1 / (14 - 5 * pace) });
    g.sent++;
    g.wait = 3.8 - 1.4 * pace;
    const rock = { word, x: ((lane + 0.5) / lanes) * 100, art: 1 + Math.floor(Math.random() * 4), hit: false };
    setRocks((r) => [...r, rock]);
  }

  useFrame(!paused && ready, (dt) => {
    const g = game.current, height = stage.current?.clientHeight ?? 0;
    if (g.over) return;
    if (!g.time) hud();
    g.time += dt;
    g.wait -= dt;
    if (g.sent < total && (g.wait <= 0 || !g.falling.length)) spawn((stage.current?.clientWidth ?? 0) < 560 ? 3 : 4);
    const landed: Falling[] = [];
    for (const f of g.falling) {
      f.y += f.speed * dt;
      const el = els.current.get(f.word.id);
      if (el) el.style.transform = `translate(-50%, ${Math.round((height - 40) * f.y - 60)}px)`;
      if (f.y >= 1) landed.push(f);
    }
    for (const f of landed) {
      g.falling = g.falling.filter((x) => x !== f);
      g.lives--;
      current().miss(f.word.id);
      sfx("wrong");
      setNote({ word: f.word, ok: false });
      setRocks((r) => r.filter((x) => x.word.id !== f.word.id));
      hud();
      if (!g.lives) break;
    }
    if (!g.lives || (g.sent >= total && !g.falling.length)) {
      g.over = true;
      const outcome = current().outcome(g.time);
      later(700, () => onEnd(outcome));
    }
  });

  function change(raw: string) {
    const g = game.current, t = typed(raw);
    setForeign(t.foreign);
    const target = !paused && !g.over && g.falling.find((f) => f.word.word === t.text);
    if (!target) return setText(raw);
    setText("");
    g.falling = g.falling.filter((f) => f !== target);
    current().hit(target.word.id, target.y < 0.5 ? 15 : 10);
    const x = rocks.find((r) => r.word.id === target.word.id)?.x ?? 50;
    setShip(x);
    setBeam({ x, y: Math.max(0, target.y) });
    setRocks((r) => r.map((k) => (k.word.id === target.word.id ? { ...k, hit: true } : k)));
    setNote({ word: target.word, ok: true });
    sfx("shoot", 0.2);
    if (!isMuted()) speakWord(target.word);
    later(120, () => { setBeam(null); sfx("boom", 0.25); });
    later(380, () => setRocks((r) => r.filter((k) => k.word.id !== target.word.id)));
    hud();
  }

  return (
    <div className="flex h-full flex-col bg-[#2b1f3f] bg-[url(/game/mini/stars.webp)]" onPointerDown={(e) => { if (e.target !== input.current) { e.preventDefault(); input.current?.focus({ preventScroll: true }); } }}>
      <div ref={stage} className="relative min-h-0 flex-1 overflow-hidden">
        {rocks.map((r) => (
          <div key={r.word.id} ref={(el) => { if (el) els.current.set(r.word.id, el); else els.current.delete(r.word.id); }}
            className="absolute top-0 grid w-[31%] max-w-44 place-items-center will-change-transform" style={{ left: `${r.x}%`, transform: "translate(-50%, -200px)" }}>
            <div className={cn("col-start-1 row-start-1 h-24 w-28 bg-contain bg-center bg-no-repeat", !calm && "mini-spin", r.hit && "opacity-0")} style={{ backgroundImage: `url(/game/mini/meteor-${r.art}.webp)` }} />
            {r.hit
              ? <div className="mini-boom col-start-1 row-start-1 h-28 w-28 bg-[url(/game/mini/burst.webp)] bg-contain bg-center bg-no-repeat" />
              : (
                <div className="relative z-10 col-start-1 row-start-1 max-w-full rounded-xl bg-slate-950/85 px-2 py-1 text-center text-white ring-1 ring-white/25">
                  <span className="block text-sm font-bold leading-tight sm:text-base">{label(r.word.meaning_vi)}</span>
                  <span lang="en" aria-label={`Bắt đầu bằng chữ ${r.word.word[0]}, ${r.word.word.length} chữ cái`} className="block font-mono text-sm tracking-wider text-amber-300">{hint(r.word.word)}</span>
                </div>
              )}
          </div>
        ))}
        {beam && <div className="absolute w-1.5 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_14px_4px_rgb(34_211_238/0.7)]" style={{ left: `${beam.x}%`, bottom: 56, top: `${beam.y * 85}%` }} />}
        <div className="absolute bottom-1 h-14 w-18 -translate-x-1/2 bg-[url(/game/mini/ship.webp)] bg-contain bg-center bg-no-repeat" style={{ left: `${ship}%` }} />
      </div>
      <div className="border-t border-white/15 bg-slate-950/90 p-3">
        <div className="mx-auto max-w-xl">
          <p role="status" className="mb-2 h-5 truncate text-center text-sm font-semibold text-slate-200">
            {foreign ? <span className="text-amber-300">Hãy tắt bộ gõ tiếng Việt để gõ tiếp.</span>
              : note && <span className={note.ok ? "text-emerald-300" : "text-rose-300"}><b lang="en">{note.word.word}</b> = {label(note.word.meaning_vi)}</span>}
          </p>
          <input ref={input} lang="en" value={text} onChange={(e) => change(e.target.value)} onFocus={() => setReady(true)}
            onKeyDown={(e) => { if (e.key === "Enter") setText(""); }} aria-label="Gõ từ tiếng Anh" placeholder={ready ? "Gõ từ tiếng Anh…" : "Chạm vào đây để bắt đầu gõ"}
            autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done"
            className="h-12 w-full rounded-2xl border-2 border-cyan-400/60 bg-slate-900 px-4 text-center text-xl font-bold text-white outline-none placeholder:text-base placeholder:font-medium placeholder:text-slate-400 focus:border-cyan-300" />
        </div>
      </div>
    </div>
  );
}
