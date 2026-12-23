"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Lightbulb, LogOut, Mic, MicOff, Send, Sparkles, Turtle, Volume2 } from "lucide-react";
import type { NpcTurn } from "@/app/api/npc-chat/route";
import { DIDNT_CATCH, HERO_VOICES, SMALL_TALK, STREET_VOICES, item } from "@/lib/game/data";
import { npc as findNpc } from "@/lib/game/npcs";
import type { Beat, Choice, Effect, Hero, PlaceId } from "@/lib/game/types";
import { canListen, closest, compareSpeech, listen, playLine, stopLine } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { Game, Walker } from "./engine/game";

type Line = { who: "npc" | "me"; en: string; vi: string; note?: { better?: string; tip: string; good?: boolean }; marks?: { word: string; ok: boolean }[]; score?: number };
type Reply = Choice & { said?: string };

/** Turns a passer-by greeting into the same shape as a scripted NPC. */
function strangerScript(index: number): Record<string, Beat> {
  const t = SMALL_TALK[index % SMALL_TALK.length];
  const beats: Record<string, Beat> = { start: { en: t.en, vi: t.vi, choices: t.replies.map((r, i) => ({ en: r.en, vi: r.vi, to: `back${i}`, tone: "good" })) } };
  t.replies.forEach((r, i) => { beats[`back${i}`] = { en: r.back, vi: r.backVi }; });
  return beats;
}

export function TalkPanel({
  game, who, hero, cash, goals, aiReady, onEffects, onXp, onClose,
}: {
  game: Game;
  who: { npc: string } | { walker: Walker };
  hero: Hero;
  cash: number;
  goals: string[];
  aiReady: boolean;
  onEffects: (fx: Effect[]) => void;
  onXp: (xp: number, phrase?: { en: string; vi: string }) => void;
  onClose: (ride?: PlaceId, shift?: boolean) => void;
}) {
  const npc = "npc" in who ? findNpc(who.npc)! : null;
  const [seed] = useState(() => Math.floor(Math.random() * 1000));
  const walker = "walker" in who ? who.walker : null;
  const name = npc?.name ?? walker!.name;
  const role = npc?.role ?? "Người đi đường";
  const voice = npc?.voice ?? STREET_VOICES[walker!.sex][seed % 3];
  const script = npc?.script ?? strangerScript(seed);
  const heroVoice = HERO_VOICES[hero.sex];
  const fill = (s: string) => s.replaceAll("{name}", hero.name);

  const [lines, setLines] = useState<Line[]>([]);
  const [beat, setBeat] = useState<Beat>(script.start);
  const [ideas, setIdeas] = useState<{ en: string; vi: string }[] | null>(null); // AI suggestions
  const [free, setFree] = useState(false);
  const [busy, setBusy] = useState(true);
  const [showVi, setShowVi] = useState(true);
  const [slow, setSlow] = useState(false);
  const [text, setText] = useState("");
  const [hearing, setHearing] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const stopHearing = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  const box = useRef<HTMLDivElement>(null);

  const npcLine = async (en: string, vi: string, opts: { clip?: boolean; tone?: "good" | "ok" | "rude" } = {}) => {
    setLines((l) => [...l, { who: "npc", en, vi }]);
    await playLine(voice, en, { rate: slow ? 0.75 : 1, clip: opts.clip, onStart: (s) => game.npcSays(en, s, opts.tone) });
    if (alive.current) game.npcListens();
  };

  useEffect(() => {
    alive.current = true;
    // Deferred one tick so React's development double-mount does not speak twice.
    const t = window.setTimeout(() => { void npcLine(script.start.en, script.start.vi).then(() => alive.current && setBusy(false)); }, 350);
    return () => { alive.current = false; window.clearTimeout(t); stopHearing.current?.(); stopLine(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }, [lines, busy]);

  const cost = (ch: Choice) => (ch.fx ?? []).reduce((n, f) => n + ("buy" in f ? item(f.buy)?.price ?? 0 : 0), 0);
  const choices: Reply[] = (beat.choices ?? []).map((ch) => ({ ...ch, en: fill(ch.en), vi: fill(ch.vi) }));

  async function answer(ch: Reply, said?: { text: string; score: number }) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    setText("");
    const marks = said ? compareSpeech(said.text, ch.en).marks : undefined;
    const good = ch.tone === "good";
    setLines((l) => [...l, { who: "me", en: ch.en, vi: ch.vi, marks, score: said?.score, note: ch.tip ? { tip: ch.tip, good } : undefined }]);
    // Speaking or typing the line yourself earns more than tapping it.
    onXp((good ? 4 : 1) + (said ? Math.round(6 * said.score) : 0), good ? { en: ch.en, vi: ch.vi } : undefined);
    if (!said) await playLine(heroVoice, ch.en, { onStart: (s) => game.heroSays(ch.en, s) });
    if (!alive.current) return;
    const fx = ch.fx ?? [];
    const ride = fx.find((f): f is { ride: PlaceId } => "ride" in f)?.ride, shift = fx.some((f) => "shift" in f);
    onEffects(fx);
    if (ride || shift) { onClose(ride, shift); return; }
    const next = ch.to === "end" ? null : script[ch.to];
    if (!next) { onClose(); return; }
    setBeat(next);
    await npcLine(next.en, next.vi, { tone: ch.tone });
    if (!alive.current) return;
    if (!next.choices?.length) setOver(true);
    setBusy(false);
  }

  async function chat(said: string, spoken: boolean) {
    if (!npc || busy) return;
    setBusy(true);
    setNotice(null);
    setText("");
    const mine: Line = { who: "me", en: said, vi: "" };
    const history = [...lines, mine].slice(-20).map(({ who: w, en }) => ({ who: w, en: en.slice(0, 400) }));
    setLines((l) => [...l, mine]);
    let turn: NpcTurn;
    try {
      const res = await fetch("/api/npc-chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ npc: npc.id, hero: hero.id, cash, hour: game.hour % 24, goals, history }),
      });
      const data = (await res.json()) as NpcTurn & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Có lỗi khi trò chuyện.");
      turn = data;
    } catch (e) {
      if (!alive.current) return;
      setLines((l) => l.filter((x) => x !== mine));
      setText(said);
      setNotice(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "Mất kết nối. Kiểm tra mạng rồi thử lại nhé.");
      setFree(false);
      setBusy(false);
      return;
    }
    if (!alive.current) return;
    if (turn.better) setLines((l) => l.map((x) => (x === mine ? { ...x, note: { better: turn.better, tip: turn.tip_vi } } : x)));
    onXp(spoken ? 10 : 7, turn.better ? { en: turn.better, vi: turn.tip_vi } : undefined);
    onEffects([...turn.sold.map((buy) => ({ buy })), ...turn.achieved.map((goal) => ({ goal }))]);
    setIdeas(turn.suggestions);
    await npcLine(turn.reply, turn.reply_vi, { clip: false });
    if (!alive.current) return;
    if (turn.ride_to) { onClose(turn.ride_to as PlaceId); return; }
    if (turn.finished) setOver(true);
    setBusy(false);
  }

  /** Free text or speech: goes to the AI in free mode, else to the closest scripted reply. */
  function submit(variants: string[], spoken: boolean) {
    const tries = variants.map((v) => v.trim()).filter(Boolean);
    if (!tries.length || busy) return;
    if (free) { void chat(tries[0], spoken); return; }
    const open = choices.filter((ch) => cost(ch) <= cash);
    const best = tries.map((t) => ({ t, hit: closest(t, open) })).filter((x) => x.hit).sort((a, b) => b.hit!.score - a.hit!.score)[0];
    if (best?.hit) { void answer(best.hit.option, { text: best.t, score: compareSpeech(best.t, best.hit.option.en).score }); return; }
    setBusy(true);
    setLines((l) => [...l, { who: "me", en: tries[0], vi: "" }]);
    void npcLine(DIDNT_CATCH.en, DIDNT_CATCH.vi, { clip: !!npc }).then(() => {
      if (!alive.current) return;
      setNotice("Câu của bạn chưa khớp ý nào ở dưới. Hãy thử nói theo một gợi ý.");
      setBusy(false);
    });
  }

  function toggleMic() {
    if (hearing !== null) { stopHearing.current?.(); setHearing(null); return; }
    setNotice(null);
    setHearing("");
    stopHearing.current = listen({
      partial: setHearing,
      result: (alts) => { setHearing(null); submit(alts, true); },
      error: (m) => { setHearing(null); setNotice(m); },
    });
  }

  const last = lines.findLast((l) => l.who === "npc");
  const options: { en: string; vi: string; pick: () => void; price?: number }[] = free
    ? (ideas ?? choices.slice(0, 3)).map((s) => ({ en: s.en, vi: s.vi, pick: () => void chat(s.en, false) }))
    : choices.map((ch) => ({ en: ch.en, vi: ch.vi, pick: () => void answer(ch), price: cost(ch) || undefined }));

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-end sm:justify-center">
      <section aria-label={`Trò chuyện với ${name}`} className="pointer-events-auto flex max-h-[72%] w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-slate-950/80 text-slate-100 shadow-2xl backdrop-blur-xl sm:ml-4 sm:mt-8 sm:max-h-[calc(100%-6.5rem)] sm:w-[430px] sm:rounded-3xl lg:ml-8 lg:w-[460px]">
        <header className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <div className="truncate font-extrabold leading-tight">{name}</div>
            <div className="truncate text-xs text-amber-200/90">{role}</div>
          </div>
          <Tool on={slow} label="Nói chậm" onClick={() => setSlow(!slow)}><Turtle className="h-4 w-4" /></Tool>
          <Tool on={showVi} label="Hiện tiếng Việt" onClick={() => setShowVi(!showVi)}>{showVi ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</Tool>
          <button onClick={() => onClose()} className="flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold hover:bg-white/20"><LogOut className="h-4 w-4" />Rời đi</button>
        </header>

        <div ref={box} className="min-h-24 flex-1 space-y-3 overflow-y-auto px-4 py-3" aria-live="polite">
          {lines.map((l, i) => (
            <div key={i} className={cn("flex", l.who === "me" && "justify-end")}>
              <div className={cn("max-w-[88%] rounded-2xl px-3.5 py-2", l.who === "npc" ? "rounded-tl-md bg-white/10" : "rounded-tr-md bg-cyan-700/70")}>
                <p lang="en" className="text-[15px] font-medium leading-snug">
                  {l.marks ? l.marks.map((m, k) => <span key={k} className={cn(!m.ok && "text-amber-300 underline decoration-dotted underline-offset-4")}>{m.word} </span>) : l.en}
                </p>
                {showVi && l.vi && <p className="mt-0.5 text-[13px] leading-snug text-slate-300">{l.vi}</p>}
                {l.score !== undefined && <p className="mt-1 text-xs font-semibold text-emerald-300">Khớp {Math.round(l.score * 100)}%{l.marks?.some((m) => !m.ok) ? ", chữ gạch chân là chỗ chưa nghe rõ" : ", rất rõ ràng!"}</p>}
                {l.note && (
                  <div className={cn("mt-2 rounded-xl px-2.5 py-1.5 text-[13px] leading-snug", l.note.good ? "bg-emerald-400/15 text-emerald-100" : "bg-amber-400/15 text-amber-100")}>
                    {l.note.better && <p lang="en" className="font-bold">{l.note.better}</p>}
                    <p className="flex gap-1.5"><Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />{l.note.tip}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && lines.at(-1)?.who === "me" && <div className="flex gap-1 px-2 py-1" aria-label={`${name} đang trả lời`}>{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-white/50" style={{ animationDelay: `${i * 120}ms` }} />)}</div>}
        </div>

        <div className="border-t border-white/10 px-4 pb-4 pt-3">
          {notice && <p role="status" className="mb-2 rounded-xl bg-amber-400/15 px-3 py-2 text-[13px] text-amber-100">{notice}</p>}
          {over ? (
            <button autoFocus onClick={() => onClose()} className="h-12 w-full rounded-2xl bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400">Tạm biệt {name}</button>
          ) : (
            <>
              {npc && (
                <div className="mb-2 flex gap-1 rounded-xl bg-white/5 p-1 text-[13px] font-semibold" role="group" aria-label="Kiểu trò chuyện">
                  <button aria-pressed={!free} onClick={() => setFree(false)} className={cn("h-8 flex-1 rounded-lg", !free ? "bg-white/15" : "text-slate-400 hover:text-white")}>Có gợi ý</button>
                  <button aria-pressed={free} onClick={() => { if (aiReady) { setFree(true); setNotice(null); } else setNotice("Trò chuyện tự do cần khóa AI trên máy chủ. Hiện bạn chơi bằng các câu gợi ý nhé."); }} className={cn("flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg", free ? "bg-violet-500/70" : "text-slate-400 hover:text-white")}><Sparkles className="h-3.5 w-3.5" />Nói tự do (AI)</button>
                </div>
              )}
              <div className="max-h-52 space-y-1.5 overflow-y-auto">
                {options.map((o) => {
                  const poor = !!o.price && o.price > cash;
                  return (
                    <div key={o.en} className="flex gap-1.5">
                      <button disabled={busy || poor} onClick={o.pick} className="group flex-1 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2 text-left hover:border-cyan-300/60 hover:bg-cyan-400/10 disabled:opacity-45">
                        <span lang="en" className="block text-sm font-semibold leading-snug">{o.en}{o.price ? <span className="ml-1.5 whitespace-nowrap rounded-md bg-emerald-400/20 px-1.5 text-xs text-emerald-200">${o.price.toFixed(2)}</span> : null}</span>
                        {showVi && <span className="block text-xs leading-snug text-slate-400">{poor ? "Bạn chưa đủ tiền. Làm nhiệm vụ hoặc ca pha chế để kiếm thêm." : o.vi}</span>}
                      </button>
                      <button disabled={busy} aria-label={`Nghe mẫu: ${o.en}`} onClick={() => void playLine(heroVoice, o.en, { rate: slow ? 0.75 : 1, clip: !free || !ideas })} className="grid w-10 shrink-0 place-items-center rounded-2xl text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-40"><Volume2 className="h-4 w-4" /></button>
                    </div>
                  );
                })}
              </div>
              <form className="mt-2.5 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); submit([text], false); }}>
                {canListen() && (
                  <button type="button" disabled={busy} onClick={toggleMic} aria-label={hearing !== null ? "Dừng ghi" : "Nói câu trả lời"} className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-full font-bold disabled:opacity-40", hearing !== null ? "animate-pulse bg-rose-500" : "bg-cyan-500 text-slate-950 hover:bg-cyan-400")}>
                    {hearing !== null ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                  </button>
                )}
                <input value={hearing !== null ? hearing || "Đang nghe bạn nói…" : text} readOnly={hearing !== null} onChange={(e) => setText(e.target.value)} disabled={busy} maxLength={300} lang="en" aria-label="Câu trả lời bằng tiếng Anh" placeholder="Nói hoặc gõ bằng tiếng Anh" className="h-12 min-w-0 flex-1 rounded-2xl border border-white/15 bg-white/5 px-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-cyan-400 disabled:opacity-50" />
                <button disabled={busy || !text.trim()} aria-label="Gửi" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-40"><Send className="h-4 w-4" /></button>
              </form>
              {last && <button disabled={busy} onClick={() => void playLine(voice, last.en, { rate: slow ? 0.75 : 1, clip: !ideas, onStart: (s) => game.npcSays(last.en, s) }).then(() => alive.current && game.npcListens())} className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold text-cyan-200 hover:text-white disabled:opacity-40"><Volume2 className="h-3.5 w-3.5" />Nghe lại {name}</button>}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function Tool({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button aria-pressed={on} aria-label={label} title={label} onClick={onClick} className={cn("grid h-9 w-9 place-items-center rounded-xl", on ? "bg-cyan-500/30 text-cyan-100" : "bg-white/5 text-slate-400 hover:text-white")}>
      {children}
    </button>
  );
}
