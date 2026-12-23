"use client";

import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import type { Outcome } from "@/lib/minigame/round";
import type { GameWord } from "@/lib/minigame/words";

export type Hud = { score: number; combo: number; info: string };
export type GameProps = {
  /** In the order they should be asked. */
  words: GameWord[];
  paused: boolean;
  onHud: (hud: Hud) => void;
  /** Called once, when the round is over. */
  onEnd: (outcome: Outcome) => void;
};

/** Runs `step` every frame while active, with the seconds since the last one. */
export function useFrame(active: boolean, step: (dt: number) => void) {
  const run = useEffectEvent(step);
  useEffect(() => {
    if (!active) return;
    let last = performance.now(), id = requestAnimationFrame(function tick(now) {
      run(Math.min(0.25, (now - last) / 1000)); // a stalled tab must not skip the game forward
      last = now;
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [active]);
}

const calm = "(prefers-reduced-motion: reduce)";
export function useCalm() {
  return useSyncExternalStore((cb) => {
    const m = window.matchMedia(calm);
    m.addEventListener("change", cb);
    return () => m.removeEventListener("change", cb);
  }, () => window.matchMedia(calm).matches, () => false);
}
