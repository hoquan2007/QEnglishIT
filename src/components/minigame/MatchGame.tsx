"use client";

import { useEffect, useRef, useState } from "react";
import { Round } from "@/lib/minigame/round";
import { sfx } from "@/lib/minigame/sfx";
import { isMuted } from "@/lib/minigame/save";
import { distinct, label, type GameWord } from "@/lib/minigame/words";
import { speakWord } from "@/lib/tts";
import { cn, shuffle } from "@/lib/utils";
import { useFrame, type GameProps } from "./play";

const PAIRS = 5, SECONDS = 60;
type Board = { en: GameWord[]; vi: GameWord[]; queue: GameWord[] };

/** Deals the next pairs; dealt words go to the back of the queue. */
function deal(queue: GameWord[]): Board {
  const en = distinct(queue, PAIRS);
  return { en, vi: shuffle(en), queue: [...queue.filter((w) => !en.includes(w)), ...en] };
}

export function MatchGame({ words, paused, onHud, onEnd }: GameProps) {
  const [board, setBoard] = useState(() => deal(words));
  const [done, setDone] = useState<string[]>([]);
  const [en, setEn] = useState<string | null>(null);
  const [vi, setVi] = useState<string | null>(null);
  const [bad, setBad] = useState<{ en: string; vi: string } | null>(null);
  const round = useRef<Round>(null);
  const clock = useRef({ left: SECONDS, shown: -1, over: false });
  const timer = useRef(0);
  const current = () => (round.current ??= new Round());
  const hud = () => onHud({ score: current().score, combo: current().combo, info: `${Math.ceil(clock.current.left)} giây` });

  useFrame(!paused, (dt) => {
    const c = clock.current;
    if (c.over) return;
    c.left = Math.max(0, c.left - dt);
    if (c.left === 0) {
      c.over = true;
      onEnd(current().outcome(SECONDS));
    } else if (Math.ceil(c.left) !== c.shown) {
      c.shown = Math.ceil(c.left);
      hud();
    }
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function choose(side: "en" | "vi", id: string) {
    if (paused || bad || clock.current.over || done.includes(id)) return;
    const a = side === "en" ? id : en, b = side === "vi" ? id : vi;
    if (!a || !b) {
      sfx("click");
      setEn(a);
      setVi(b);
      return;
    }
    setEn(null);
    setVi(null);
    const word = board.en.find((w) => w.id === a)!;
    if (a === b) {
      current().hit(a);
      sfx("right");
      if (!isMuted()) speakWord(word);
      if (done.length + 1 === board.en.length) {
        setBoard(deal(board.queue));
        setDone([]);
      } else setDone([...done, a]);
    } else {
      current().miss(a);
      sfx("wrong");
      setBad({ en: a, vi: b });
      timer.current = window.setTimeout(() => setBad(null), 450);
    }
    hud();
  }

  const tile = (side: "en" | "vi", w: GameWord) => {
    const gone = done.includes(w.id), on = (side === "en" ? en : vi) === w.id, wrong = bad?.[side] === w.id;
    return (
      <button key={w.id} type="button" lang={side} disabled={gone} aria-pressed={on} onClick={() => choose(side, w.id)}
        className={cn("grid min-h-0 flex-1 place-items-center rounded-2xl border-b-4 px-2 py-1 text-center font-bold leading-tight shadow-lg transition duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white",
          side === "en" ? "border-indigo-300 bg-white text-lg text-indigo-950 sm:text-2xl" : "border-amber-400 bg-amber-100 text-sm text-amber-950 sm:text-lg",
          on && "-translate-y-0.5 ring-4 ring-cyan-300", wrong && "mini-shake border-rose-700 bg-rose-500 text-white", gone && "scale-90 opacity-0")}>
        {side === "en" ? w.word : label(w.meaning_vi, 60)}
      </button>
    );
  };
  return (
    <div className="mx-auto grid h-full max-h-[34rem] w-full max-w-3xl grid-cols-2 gap-3 p-3 sm:gap-6 sm:p-6">
      <div className="flex min-h-0 flex-col gap-2.5 sm:gap-3">{board.en.map((w) => tile("en", w))}</div>
      <div className="flex min-h-0 flex-col gap-2.5 sm:gap-3">{board.vi.map((w) => tile("vi", w))}</div>
    </div>
  );
}
