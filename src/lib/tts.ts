"use client";

import type { VocabWord } from "./types";

// Browser text-to-speech helpers. Lines like "M: ...", "W: ...", "N: ..." get different voices.
export type SpeakLine = { speaker: string; text: string };

export function parseTranscript(t: string | null | undefined): SpeakLine[] {
  if (!t) return [];
  return t
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const named = l.match(/^([A-Z]{3,}):\s+(.*)$/); // "TUTOR: …", "MAYA: …"
      if (named) return { speaker: named[1], text: named[2] };
      const m = l.match(/^([A-Z][A-Za-z0-9]{0,3}|\([A-D]\)|Q)\s*[:.)]?\s+(.*)$/);
      if (m && /^(M\d?|W\d?|N|Q|Man|Woman|\([A-D]\))$/.test(m[1])) return { speaker: m[1], text: m[2] };
      return { speaker: "N", text: l };
    });
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let wordAudio: HTMLAudioElement | undefined;
const localeOf = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-"); // Android reports en_US

export function getVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  const v = window.speechSynthesis.getVoices();
  if (v.length) cachedVoices = v.filter((x) => /^en([-_]|$)/i.test(x.lang));
  return cachedVoices;
}

/** Chrome loads voices asynchronously; the first call would otherwise use a random system voice. */
function whenVoicesReady(run: () => void) {
  const synth = window.speechSynthesis;
  if (synth.getVoices().length) return run();
  let ran = false;
  const once = () => {
    if (ran) return;
    ran = true;
    synth.removeEventListener?.("voiceschanged", once);
    run();
  };
  synth.addEventListener?.("voiceschanged", once);
  setTimeout(once, 600);
}

const FEMALE = /female|zira|samantha|aria|jenny|ava|emma|michelle|libby|sonia|susan|hazel|karen|moira|tessa|google us english/i;
const MALE = /\bmale|david|mark|guy|ryan|andrew|brian|christopher|eric|roger|steffan|thomas|daniel|alex|fred|george/i;
/** Neural voices first: they pronounce single words far better than the old system voices. */
const quality = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced/i.test(v.name) ? 0 : /google|online/i.test(v.name) ? 1 : /compact|espeak|novelty/i.test(v.name) ? 3 : 2);

function pickVoice(speaker: string, locale?: "en-US" | "en-GB"): SpeechSynthesisVoice | undefined {
  const voices = [...getVoices()].sort((a, b) => quality(a) - quality(b));
  if (locale) return voices.find((v) => localeOf(v) === locale) ?? voices[0];
  if (!voices.length) return undefined;
  const female = voices.filter((v) => FEMALE.test(v.name));
  const male = voices.filter((v) => MALE.test(v.name) && !/female/i.test(v.name));
  const s = speaker.toUpperCase();
  if (/^(W\d?|WOMAN|TUTOR|MAYA|LEA|RINA)$/.test(s)) return (s === "W2" ? female[1] : female[0]) ?? voices[0];
  if (/^(M\d?|[A-Z]{3,})$/.test(s)) return (s === "M2" ? male[1] : male[0]) ?? voices[1] ?? voices[0];
  if (s === "Q") return male[0] ?? voices[0];
  return voices.find((v) => localeOf(v) === "en-US") ?? voices[0];
}

let turn = 0;
export function speakLines(
  lines: SpeakLine[],
  opts: { rate?: number; locale?: "en-US" | "en-GB"; onLine?: (i: number) => void; onEnd?: () => void; startAt?: number } = {},
) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  stopSpeaking();
  const start = opts.startAt ?? 0, mine = turn;
  whenVoicesReady(() => {
    if (mine !== turn) return; // something else started or stopped meanwhile
    lines.slice(start).forEach((line, idx) => {
      // Listening options must be heard with their letter: "(B)" is spoken as "B."
      const letter = line.speaker.match(/^\(([A-D])\)$/)?.[1];
      const u = new SpeechSynthesisUtterance(letter ? `${letter}. ${line.text}` : line.text);
      const v = pickVoice(line.speaker, opts.locale);
      if (v) u.voice = v;
      u.lang = v ? localeOf(v) : (opts.locale ?? "en-US");
      u.rate = opts.rate ?? 1;
      u.onstart = () => opts.onLine?.(start + idx);
      if (idx === lines.length - start - 1) u.onend = () => opts.onEnd?.();
      window.speechSynthesis.speak(u);
    });
  });
}

export function speak(text: string, rate = 1) {
  speakLines([{ speaker: "N", text }], { rate });
}

export function speakWord(word: VocabWord, accent?: "us" | "uk") {
  if (typeof window === "undefined") return;
  const dialect = accent ?? (word.audio_us_url ? "us" : word.audio_uk_url ? "uk" : undefined);
  const url = dialect === "us" ? word.audio_us_url : word.audio_uk_url;
  const fallback = () => speakLines([{ speaker: "N", text: word.word }], {
    locale: dialect === "us" ? "en-US" : dialect === "uk" ? "en-GB" : undefined,
  });
  if (!url) {
    fallback();
    return;
  }
  stopSpeaking();
  const audio = new Audio(url);
  wordAudio = audio;
  audio.play().catch((e: unknown) => {
    // Autoplay blocked: stay silent instead of reading the word with a second voice.
    if (wordAudio === audio && !(e instanceof DOMException && e.name === "NotAllowedError")) fallback();
  });
}

export function stopSpeaking() {
  turn++;
  wordAudio?.pause();
  wordAudio = undefined;
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}
