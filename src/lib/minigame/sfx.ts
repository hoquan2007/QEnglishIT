"use client";

import { isMuted } from "./save";

const NAMES = ["click", "right", "wrong", "shoot", "boom", "end", "best"] as const;
export type Sfx = (typeof NAMES)[number];

let context: AudioContext | undefined;
const buffers = new Map<Sfx, AudioBuffer>();

/** Call from a click: browsers only allow sound after one. */
export function loadSfx() {
  if (context) return void context.resume();
  try {
    const ctx = (context = new AudioContext());
    for (const name of NAMES) {
      fetch(`/game/mini/${name}.m4a`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText)))).then((b) => ctx.decodeAudioData(b)).then((b) => buffers.set(name, b)).catch(() => {});
    }
  } catch {} // no Web Audio: the game stays silent
}

export function sfx(name: Sfx, volume = 0.35) {
  const buffer = buffers.get(name);
  if (!context || !buffer || isMuted()) return;
  const source = context.createBufferSource(), gain = context.createGain();
  gain.gain.value = volume;
  source.buffer = buffer;
  source.connect(gain).connect(context.destination);
  source.start();
}
