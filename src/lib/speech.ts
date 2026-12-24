"use client";

// Plays one spoken line: a pre-generated clip when it exists, the browser voice otherwise.
// Also wraps the browser's speech recognition for speaking practice.

import { mediaUrl } from "./media";
import { lineVoice, TAP_VOICE } from "./tap";
import { clipPath } from "./voice-clip";
import { speakLines, stopSpeaking } from "./tts";

let playing: { audio?: HTMLAudioElement; finish: () => void } | null = null;

export function stopLine() {
  const p = playing;
  playing = null;
  p?.audio?.pause();
  stopSpeaking();
  p?.finish();
}

/** Rough speaking time, used when the browser voice reads the line. */
const guess = (text: string, rate: number) => Math.max(0.9, text.split(/\s+/).length * 0.36) / rate;

export function playLine(voice: string, text: string, opts: { rate?: number; clip?: boolean; src?: string; onStart?: (seconds: number) => void } = {}): Promise<void> {
  stopLine();
  const rate = opts.rate ?? 1;
  return new Promise((resolve) => {
    let done = false, timer = 0;
    const me: { audio?: HTMLAudioElement; finish: () => void } = {
      finish: () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        if (playing === me) playing = null;
        resolve();
      },
    };
    playing = me;
    const browserVoice = () => {
      if (done || (me.audio === undefined && opts.clip !== false)) return;
      me.audio = undefined;
      const seconds = guess(text, rate);
      opts.onStart?.(seconds);
      // Kokoro voice ids: the second letter is the speaker's sex.
      speakLines([{ speaker: voice[1] === "m" ? "M" : "W", text }], { rate, onEnd: me.finish });
      timer = window.setTimeout(me.finish, seconds * 2000 + 1500); // some browsers never fire "end"
    };
    if (opts.clip === false) return browserVoice();
    const audio = new Audio(opts.src ?? mediaUrl(clipPath(voice, text)));
    me.audio = audio;
    audio.playbackRate = rate;
    let started = false;
    audio.onplaying = () => {
      if (started) return;
      started = true;
      const seconds = (Number.isFinite(audio.duration) ? audio.duration : guess(text, 1)) / rate;
      timer = window.setTimeout(me.finish, seconds * 1000 + 4000);
      opts.onStart?.(seconds);
    };
    audio.onended = me.finish;
    audio.onerror = browserVoice;
    audio.play().catch(browserVoice);
  });
}

/** One sentence, in the voice of its speaker. Long passages have no clip and use the browser voice. */
export const sayLine = (text: string, speaker = "N", rate = 1) => playLine(lineVoice(speaker), text, { rate, clip: text.length <= 400 });

/** One tapped word: its dictionary recording when there is one. */
export const sayWord = (word: string) => playLine(TAP_VOICE, word, { src: `/say/${encodeURIComponent(word)}` });

// ─── Recognition ─────────────────────────────────────────────────────────

type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
};

function recognitionClass(): (new () => Recognition) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
export const canListen = () => !!recognitionClass();

/** Listens for one utterance. Returns a function that stops listening early. */
export function listen(on: { partial?: (text: string) => void; result: (alternatives: string[]) => void; error: (message: string) => void }) {
  const Rec = recognitionClass();
  if (!Rec) {
    on.error("Trình duyệt này chưa hỗ trợ nhận giọng nói. Hãy dùng Chrome hoặc Edge, hoặc gõ câu trả lời.");
    return () => {};
  }
  stopLine();
  const r = new Rec();
  let settled = false;
  const fail = (message: string) => {
    if (settled) return;
    settled = true;
    on.error(message);
  };
  r.lang = "en-US";
  r.interimResults = true;
  r.maxAlternatives = 4;
  r.continuous = false;
  r.onresult = (e) => {
    if (settled) return;
    const last = e.results[e.results.length - 1];
    if (!last.isFinal) {
      on.partial?.(Array.from(e.results, (x) => x[0].transcript).join(" "));
      return;
    }
    settled = true;
    on.result(Array.from({ length: last.length }, (_, i) => last[i].transcript.trim()));
  };
  r.onerror = (e) =>
    fail(
      e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "Trình duyệt chưa được phép dùng micro. Hãy bật quyền micro cho trang này."
        : e.error === "no-speech"
          ? "Mình chưa nghe thấy gì. Bấm micro rồi nói lại nhé."
          : "Không nhận được giọng nói lúc này. Bạn có thể gõ câu trả lời.",
    );
  r.onend = () => fail("Mình chưa nghe rõ. Thử lại nhé.");
  try {
    r.start();
  } catch {
    fail("Micro đang bận. Thử lại sau giây lát.");
  }
  return () => {
    settled = true;
    r.abort();
  };
}

// ─── Comparing speech with a target sentence ─────────────────────────────

const words = (s: string) => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);
const LOOSE: Record<string, string> = {
  "i'd": "i would", "i'll": "i will", "i'm": "i am", "i've": "i have", "it's": "it is", "that's": "that is", "don't": "do not", "didn't": "did not",
  "what's": "what is", "where's": "where is", "can't": "cannot", "we've": "we have", "there's": "there is", "isn't": "is not", gonna: "going to", wanna: "want to", yeah: "yes",
};
const expand = (s: string) => words(s).flatMap((w) => (LOOSE[w] ?? w).split(" "));

function tally(list: string[]) {
  const m = new Map<string, number>();
  for (const w of list) m.set(w, (m.get(w) ?? 0) + 1);
  return m;
}

/** Overall score (0–1) and which words of the target were heard. */
export function compareSpeech(said: string, target: string) {
  const heard = expand(said), goal = expand(target), pool = tally(heard), rest = tally(heard);
  const marks = target.split(/\s+/).filter(Boolean).map((raw) => {
    const need = expand(raw);
    const ok = need.every((w) => (pool.get(w) ?? 0) > 0);
    if (ok) need.forEach((w) => pool.set(w, pool.get(w)! - 1));
    return { word: raw, ok };
  });
  let hit = 0;
  for (const w of goal) {
    if ((rest.get(w) ?? 0) > 0) {
      hit++;
      rest.set(w, rest.get(w)! - 1);
    }
  }
  return { score: goal.length && heard.length ? (2 * hit) / (goal.length + heard.length) : 0, marks };
}

const SMALL = new Set(["i", "a", "the", "to", "is", "it", "am", "please", "you", "me", "and", "of", "for", "my", "do", "in", "that"]);

/** Picks the option closest in wording to a free answer, or null when nothing is close. */
export function closest<T extends { en: string }>(said: string, options: T[], min = 0.45): { option: T; score: number } | null {
  const heard = new Set(expand(said).filter((w) => !SMALL.has(w)));
  let best: { option: T; score: number } | null = null;
  for (const option of options) {
    const key = [...new Set(expand(option.en).filter((w) => !SMALL.has(w)))];
    const shared = key.filter((w) => heard.has(w)).length;
    const content = heard.size && key.length ? shared / Math.min(heard.size, key.length) : 0;
    const score = compareSpeech(said, option.en).score * 0.6 + content * 0.4;
    if (!best || score > best.score) best = { option, score };
  }
  return best && best.score >= min ? best : null;
}
