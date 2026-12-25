"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Backpack, BookMarked, Bus, Car, CheckCircle2, Contact, FerrisWheel, Gamepad2, HelpCircle, ListChecks, Map as MapIcon, Maximize, RotateCcw, Smartphone, Target, Volume2, X, Zap } from "lucide-react";
import { BUS_FARE, BUS_LINES, DISTRICTS, HERO_VOICES, HEROES, ITEMS, MISSIONS, PLACES, item, place } from "@/lib/game/data";
import { NPCS } from "@/lib/game/npcs";
import { getSave, levelOf, updateSave, useSave } from "@/lib/game/save";
import type { Effect, Hero, PlaceId } from "@/lib/game/types";
import { playLine } from "@/lib/speech";
import { dbBrowser } from "@/lib/db/client";
import { cn } from "@/lib/utils";
import { BaristaShift } from "./BaristaShift";
import { MiniMap, WHOLE_CITY, type MapView } from "./MiniMap";
import { TalkPanel } from "./TalkPanel";
import type { Game, Hud, Prompt, Walker } from "./engine/game";

type Tab = "missions" | "map" | "people" | "bag" | "phrases" | "help";
type Toast = { id: number; title: string; text?: string; big?: boolean };

const clock = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

async function recordStudy(ref: string, xp: number) {
  const sb = dbBrowser();
  const { data } = await sb.auth.getUser();
  if (data.user) await sb.rpc("record_study", { _activity: "city_game", _ref: ref, _correct: 1, _total: 1, _xp: xp, _seconds: 0 });
}

export function EnglishCity({ aiReady }: { aiReady: boolean }) {
  const save = useSave();
  const [playing, setPlaying] = useState<Hero | null>(null);
  if (playing) return <World key={playing.id} hero={playing} aiReady={aiReady} onExit={() => setPlaying(null)} />;
  return (
    <HeroSelect
      current={save.hero}
      onStart={(h, fresh) => {
        if (fresh || save.hero !== h.id) updateSave(() => ({ hero: h.id, cash: h.cash, energy: 80, xp: 0, done: [], bag: {}, phrases: [], met: [] }));
        setPlaying(h);
      }}
    />
  );
}

function HeroSelect({ current, onStart }: { current: string | null; onStart: (h: Hero, fresh: boolean) => void }) {
  const save = useSave();
  const [picked, setPicked] = useState<string | null>(null);
  const id = picked ?? current ?? HEROES[0].id;
  const hero = HEROES.find((h) => h.id === id)!;
  const resume = current === id;
  return (
    <main className="min-h-dvh bg-[radial-gradient(1200px_600px_at_70%_-10%,#f59e0b55,transparent),radial-gradient(900px_600px_at_0%_100%,#db277755,transparent),linear-gradient(180deg,#1e1b4b,#0b1020)] text-white">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-5 sm:px-6">
        <Link href="/" className="inline-flex w-fit items-center gap-2 rounded-lg py-1 text-sm font-semibold text-white/75 hover:text-white"><ArrowLeft className="h-4 w-4" />Về trang học</Link>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">English City</h1>
        <p className="mt-2 max-w-2xl text-white/75">Sống một ngày ở thành phố nói tiếng Anh: gọi cà phê, trả giá ở chợ phố cổ, làm thủ tục sân bay, ra biển ăn kem và trò chuyện với {NPCS.length} cư dân. Chọn nhân vật của bạn.</p>
        <div className="mt-6 grid flex-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Chọn nhân vật">
            {HEROES.map((h) => (
              <button key={h.id} role="radio" aria-checked={h.id === id} onClick={() => setPicked(h.id)} className={cn("group relative overflow-hidden rounded-3xl border text-left transition", h.id === id ? "border-amber-300 bg-white/15 ring-2 ring-amber-300" : "border-white/10 bg-white/5 hover:bg-white/10")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/game/portraits/${h.model}.webp`} alt="" width={300} height={340} className="aspect-[300/340] w-full object-cover object-top" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3 pt-10">
                  <span className="block text-lg font-extrabold leading-tight">{h.name}</span>
                  <span className="block text-xs text-white/75">{h.job}</span>
                </span>
              </button>
            ))}
          </div>
          <aside className="rounded-3xl border border-white/10 bg-black/30 p-5 lg:sticky lg:top-5">
            <h2 className="text-2xl font-extrabold">{hero.name}</h2>
            <p className="mt-1 text-sm text-white/75">{hero.bio}</p>
            <div className="mt-4 rounded-2xl bg-white/10 p-3">
              <p lang="en" className="font-semibold">{hero.goalEn}</p>
              <p className="text-sm text-white/70">{hero.goalVi}</p>
            </div>
            <p className="mt-3 text-sm text-white/75">Tiền mang theo: <b className="text-emerald-300">${resume ? save.cash.toFixed(2) : hero.cash}</b></p>
            <button onClick={() => onStart(hero, false)} className="mt-4 h-13 w-full rounded-2xl bg-amber-400 py-3.5 text-lg font-extrabold text-slate-950 hover:bg-amber-300">{resume ? "Chơi tiếp" : `Vào vai ${hero.name}`}</button>
            {resume && <button onClick={() => onStart(hero, true)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-sm font-semibold text-white/70 hover:text-white"><RotateCcw className="h-4 w-4" />Chơi lại từ đầu</button>}
            {current && !resume && <p className="mt-2 text-xs text-white/60">Đổi nhân vật sẽ bắt đầu ván mới và xóa tiến độ cũ.</p>}
          </aside>
        </div>
        <p className="mt-6 text-xs text-white/50">Nhân vật, động vật và chuyển động: Microsoft Rocketbox (MIT). Cây: EZ-Tree (MIT). Đồ vật và vật liệu: Poly Haven (CC0). Giọng đọc: Kokoro.</p>
      </div>
    </main>
  );
}

function World({ hero, aiReady, onExit }: { hero: Hero; aiReady: boolean; onExit: () => void }) {
  const save = useSave();
  const shell = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const [engine, setEngine] = useState<Game | null>(null);
  const [progress, setProgress] = useState({ ratio: 0.02, label: "Đang mở cổng thành phố…" });
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<Prompt>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const view = useRef<MapView>({ x: 0, z: -26, heading: Math.PI });
  const [talk, setTalk] = useState<{ npc: string } | { walker: Walker } | null>(null);
  const [shift, setShift] = useState(false);
  const [bus, setBus] = useState<string | null>(null); // id of the stop where the learner is waiting
  const [tab, setTab] = useState<Tab | null>(null);
  const [fade, setFade] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [waypoint, setWaypoint] = useState<PlaceId | null>(null);
  const [touch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);

  const mission = useMemo(() => {
    const open = MISSIONS.filter((m) => !save.done.includes(m.id));
    return open.find((m) => m.id === chosen) ?? open[0] ?? null;
  }, [save.done, chosen]);
  const target: PlaceId | null = waypoint ?? mission?.place ?? null;

  const toast = useCallback((title: string, text?: string, big = false) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, title, text, big }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), big ? 5200 : 3200);
  }, []);

  // ─ Engine lifetime
  useEffect(() => {
    let dead = false, g: Game | null = null;
    (async () => {
      try {
        const { Game: Engine } = await import("./engine/game");
        if (dead || !host.current) return;
        const strong = !window.matchMedia("(pointer: coarse)").matches && (navigator.hardwareConcurrency ?? 4) >= 6;
        g = new Engine(host.current, {
          onProgress: (ratio, label) => { if (!dead) setProgress({ ratio, label }); },
          onPrompt: (p) => { if (!dead) setPrompt(p); },
          onHud: (h) => { if (dead) return; view.current = h; setHud(h); },
        }, strong);
        game.current = g;
        if (process.env.NODE_ENV !== "production") Object.assign(window, { __city: g }); // for debugging and automated play-throughs
        await g.load(hero);
        if (!dead) setEngine(g);
      } catch (e) {
        console.error("english-city", e);
        if (!dead) setError("Trình duyệt chưa mở được đồ họa 3D. Hãy bật tăng tốc phần cứng, hoặc thử Chrome / Edge bản mới.");
      }
    })();
    return () => { dead = true; g?.dispose(); game.current = null; };
  }, [hero]);

  useEffect(() => { if (engine) engine.setTarget(target ? { place: target, npc: waypoint ? undefined : mission?.npc } : null); }, [engine, target, waypoint, mission]);
  useEffect(() => { engine?.setTired(save.energy < 8); }, [engine, save.energy]);
  useEffect(() => { engine?.setPaused(!!tab || shift || !!fade || !!bus); }, [engine, tab, shift, fade, bus]);

  // Energy runs down slowly, so food and coffee matter.
  useEffect(() => {
    if (!engine) return;
    const t = window.setInterval(() => {
      if (engine.paused || document.hidden) return;
      const before = getSave().energy;
      updateSave((s) => ({ energy: Math.max(0, s.energy - 1) }));
      if (before === 20) toast("Bạn bắt đầu đói", "Mua cà phê hoặc đồ ăn để lấy lại sức.");
    }, 12000);
    return () => window.clearInterval(t);
  }, [engine, toast]);

  // Reaching a waypoint clears it.
  useEffect(() => {
    if (!waypoint || !hud) return;
    let alive = true;
    void import("./engine/layout").then(({ doorOf }) => {
      const d = doorOf(waypoint);
      if (alive && Math.hypot(d.x - hud.x, d.z - hud.z) < 4) setWaypoint(null);
    });
    return () => { alive = false; };
  }, [hud, waypoint]);

  const addXp = useCallback((xp: number, phrase?: { en: string; vi: string }) => {
    const before = levelOf(getSave().xp);
    updateSave((s) => ({ xp: s.xp + xp, phrases: phrase && !s.phrases.some((p) => p.en === phrase.en) ? [phrase, ...s.phrases].slice(0, 150) : s.phrases }));
    const now = levelOf(getSave().xp);
    if (now > before) toast(`Lên cấp ${now}!`, "Tiếng Anh của bạn đang tiến bộ.", true);
  }, [toast]);

  const complete = useCallback((id: string) => {
    const m = MISSIONS.find((x) => x.id === id);
    if (!m || getSave().done.includes(id)) return;
    updateSave((s) => ({ done: [...s.done, id], cash: s.cash + m.cash, phrases: [...m.phrases.filter((p) => !s.phrases.some((q) => q.en === p.en)), ...s.phrases].slice(0, 150) }));
    addXp(m.xp);
    toast(`Hoàn thành: ${m.title}`, `${m.cash ? `+$${m.cash} và ` : ""}+${m.xp} XP`, true);
    setChosen(null);
    void recordStudy(`city:${id}`, Math.round(m.xp / 5));
  }, [addXp, toast]);

  const apply = useCallback((fx: Effect[]) => {
    for (const f of fx) {
      if ("buy" in f) {
        const it = item(f.buy);
        if (!it || getSave().cash < it.price) continue;
        const keep = !["taxi", "steak", "salmon", "pasta", "parcel", "daypass"].includes(it.id);
        updateSave((s) => ({ cash: Math.round((s.cash - it.price) * 100) / 100, energy: Math.min(100, s.energy + (keep && it.icon !== "☕" ? 0 : it.energy ?? 0)), bag: keep && it.icon !== "☕" ? { ...s.bag, [it.id]: (s.bag[it.id] ?? 0) + 1 } : s.bag }));
        toast(`${it.icon} ${it.en}`, `${it.vi}, −$${it.price.toFixed(2)}`);
        if (it.icon === "☕") game.current?.holdCup();
      } else if ("goal" in f) complete(f.goal);
    }
  }, [complete, toast]);

  const interact = useCallback(() => {
    const g = game.current, p = g?.interact();
    if (!g || !p || talk || tab || shift || fade || bus) return;
    if (p.kind === "car") { g.toggleCar(); return; }
    if (p.kind === "wheel") { g.toggleWheel(); return; }
    if (p.kind === "bus") { setBus(p.id); return; }
    if (p.kind === "npc") {
      setTalk({ npc: p.id });
      updateSave((s) => ({ met: s.met.includes(p.id) ? s.met : [...s.met, p.id] }));
    } else {
      const w = g.walker(p.id);
      if (!w) return;
      setTalk({ walker: { id: w.id, name: w.name, sex: w.sex } });
    }
    g.startTalk(p.id);
  }, [talk, tab, shift, fade, bus]);

  // Stable identity: TouchPad releases the stick whenever this function changes.
  const steer = useCallback((x: number, y: number, run: boolean) => game.current?.setStick(x, y, run), []);

  const travel = useCallback((to: PlaceId) => {
    setFade(`Đang tới ${place(to).en}…`);
    window.setTimeout(() => game.current?.teleport(to), 900);
    window.setTimeout(() => setFade(null), 2100);
  }, []);
  const endTalk = useCallback((ride?: PlaceId, startShift?: boolean) => {
    setTalk(null);
    game.current?.endTalk();
    if (startShift) setShift(true);
    if (ride) travel(ride);
  }, [travel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName) || e.repeat) {
        if (e.key === "Escape") (e.target as HTMLElement).blur();
        return;
      }
      if (e.code === "KeyE" || e.code === "KeyF") interact();
      else if (e.key === "Escape") { if (tab) setTab(null); else if (bus) setBus(null); else if (talk) endTalk(); }
      else if (!talk && !shift && !bus && !e.ctrlKey && !e.metaKey) {
        const keys: Record<string, Tab> = { KeyM: "map", KeyQ: "missions", KeyI: "bag", KeyC: "people", KeyP: "phrases", KeyH: "help" };
        const next = keys[e.code];
        if (next) setTab((t) => (t === next ? null : next));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [interact, tab, talk, shift, bus, endTalk]);

  function consume(id: string) {
    const it = item(id);
    if (!it?.energy || !save.bag[id]) return;
    updateSave((s) => {
      const bag = { ...s.bag, [id]: s.bag[id] - 1 };
      if (!bag[id]) delete bag[id];
      return { bag, energy: Math.min(100, s.energy + it.energy!) };
    });
    toast(`${it.icon} +${it.energy} năng lượng`);
  }

  const ready = !!engine && !error;
  const free = ready && !talk && !shift && !bus;

  return (
    <div ref={shell} className="fixed inset-0 select-none overflow-hidden bg-slate-950 text-white">
      <h1 className="sr-only">English City</h1>
      <div ref={host} className="absolute inset-0" />

      {!ready && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-[linear-gradient(180deg,#1e1b4b,#0b1020)] p-6 text-center">
          <div className="w-full max-w-sm">
            <p className="text-3xl font-extrabold">English City</p>
            {error ? (
              <><p role="alert" className="mt-3 text-white/80">{error}</p><button onClick={onExit} className="mt-5 h-11 rounded-xl bg-amber-400 px-6 font-bold text-slate-950">Quay lại</button></>
            ) : (
              <>
                <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={Math.round(progress.ratio * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Đang tải">
                  <div className="h-full origin-left bg-amber-400 transition-transform duration-300" style={{ transform: `scaleX(${progress.ratio})` }} />
                </div>
                <p className="mt-3 text-sm text-white/75">{progress.label}</p>
                <p className="mt-6 text-sm text-white/60">{touch ? "Kéo cần bên trái để đi, vuốt màn hình để nhìn quanh." : "WASD để đi, giữ Shift để chạy, kéo chuột để nhìn quanh, E để nói chuyện."}</p>
              </>
            )}
          </div>
        </div>
      )}

      {ready && (
        <>
          <div className={cn("pointer-events-none absolute left-3 top-3 z-20 flex max-w-[calc(100%-5rem)] flex-col gap-2 sm:left-4 sm:top-4", talk && "max-sm:hidden")}>
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
              <span className="rounded-xl bg-black/55 px-3 py-1.5 text-emerald-300 backdrop-blur" aria-label="Tiền">${save.cash.toFixed(2)}</span>
              <span className="rounded-xl bg-black/55 px-3 py-1.5 backdrop-blur">Cấp {levelOf(save.xp)}</span>
              <span className="rounded-xl bg-black/55 px-3 py-1.5 tabular-nums backdrop-blur">{clock(hud?.hour ?? 8)}</span>
              <span className={cn("flex items-center gap-1.5 rounded-xl bg-black/55 px-3 py-1.5 backdrop-blur", save.energy < 20 && "text-rose-300")} aria-label={`Năng lượng ${save.energy}%`}>
                <Zap className="h-3.5 w-3.5" /><span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/20"><span className={cn("block h-full", save.energy < 20 ? "bg-rose-400" : "bg-amber-300")} style={{ width: `${save.energy}%` }} /></span>
              </span>
            </div>
            {mission && !talk && (
              <button onClick={() => setTab("missions")} className="pointer-events-auto w-fit max-w-xs rounded-2xl border-l-4 border-amber-300 bg-black/55 px-3.5 py-2 text-left backdrop-blur hover:bg-black/70">
                <span className="block text-sm font-extrabold">{mission.title}</span>
                <span className="block text-xs leading-snug text-white/80">{mission.desc}</span>
              </button>
            )}
          </div>

          <nav aria-label="Menu game" className={cn("absolute right-3 top-3 z-20 flex flex-col gap-1.5 sm:right-4 sm:top-4", talk && "max-sm:hidden")}>
            {([["missions", "Nhiệm vụ (Q)", ListChecks], ["map", "Bản đồ (M)", MapIcon], ["people", "Danh bạ (C)", Contact], ["bag", "Túi đồ (I)", Backpack], ["phrases", "Sổ câu hay (P)", BookMarked], ["help", "Cách chơi (H)", HelpCircle]] as const).map(([k, label, Icon]) => (
              <button key={k} onClick={() => setTab(k)} aria-label={label} title={label} className="grid h-11 w-11 place-items-center rounded-xl bg-black/55 backdrop-blur hover:bg-black/75"><Icon className="h-5 w-5" /></button>
            ))}
            <button onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void shell.current?.requestFullscreen?.().catch(() => {}); }} aria-label="Toàn màn hình" title="Toàn màn hình" className="hidden h-11 w-11 place-items-center rounded-xl bg-black/55 backdrop-blur hover:bg-black/75 sm:grid"><Maximize className="h-5 w-5" /></button>
          </nav>

          {free && !tab && (
            <button onClick={() => setTab("map")} aria-label="Mở bản đồ" className={cn("absolute z-20 overflow-hidden rounded-full border-2 border-white/70 shadow-xl", touch ? "right-3 top-[20.5rem]" : "bottom-4 left-4")}>
              <MiniMap view={view} target={target} radius={48} size={touch ? 92 : 164} />
            </button>
          )}
          {free && hud?.driving && <div className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-2xl bg-black/55 px-5 py-2 text-center backdrop-blur"><span className="text-3xl font-extrabold tabular-nums">{Math.round(hud.speed)}</span> <span className="text-sm text-white/70">km/h</span></div>}

          {free && prompt && !tab && (
            <button onClick={interact} className={cn("absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-2xl bg-white px-4 py-2.5 font-bold text-slate-900 shadow-2xl hover:bg-amber-100", hud?.driving ? "bottom-24" : "bottom-28 sm:bottom-20")}>
              {!touch && <kbd className="grid h-6 w-6 place-items-center rounded-md bg-slate-900 text-xs text-white">E</kbd>}
              {prompt.kind === "car" ? <><Car className="h-4 w-4" />{prompt.name}</> : prompt.kind === "bus" ? <><Bus className="h-4 w-4" />{prompt.name}</> : prompt.kind === "wheel" ? <><FerrisWheel className="h-4 w-4" />{prompt.name}</> : `Nói chuyện với ${prompt.name}`}
            </button>
          )}
          {free && touch && !tab && <TouchPad onMove={steer} />}

          {talk && (
            <TalkPanel key={"npc" in talk ? talk.npc : talk.walker.id} game={engine} who={talk} hero={hero} cash={save.cash} aiReady={aiReady}
              goals={MISSIONS.filter((m) => !save.done.includes(m.id)).map((m) => m.id).slice(0, 10).concat("npc" in talk ? MISSIONS.filter((m) => m.npc === talk.npc && !save.done.includes(m.id)).map((m) => m.id) : []).filter((x, i, a) => a.indexOf(x) === i).slice(-10)}
              onEffects={apply} onXp={addXp} onClose={endTalk} />
          )}
          {shift && (
            <BaristaShift onDone={(right, total, pay) => {
              setShift(false);
              updateSave((s) => ({ cash: s.cash + pay }));
              addXp(right * 8);
              if (right >= 3) complete("shift");
              else toast("Gần được rồi", `Bạn làm đúng ${right}/${total}. Đúng từ 3 ly để hoàn thành nhiệm vụ.`);
              game.current?.cheer();
            }} />
          )}
          {bus && <BusPanel stop={bus} hero={hero} cash={save.cash} onClose={() => setBus(null)} onRide={(to, line) => {
            setBus(null);
            updateSave((s) => ({ cash: Math.round((s.cash - BUS_FARE) * 100) / 100 }));
            addXp(3, line);
            travel(to);
          }} />}
          {tab && <Phone tab={tab} setTab={setTab} view={view} target={target} missionId={mission?.id ?? null} hero={hero}
            onTrack={(id) => { setChosen(id); setWaypoint(null); setTab(null); }} onWaypoint={(p) => { setWaypoint(p); setTab(null); toast("Đã đánh dấu", `Đi theo cột sáng tới ${place(p).vi}.`); }} onUse={consume} onExit={onExit} />}
        </>
      )}

      <div className={cn("pointer-events-none absolute inset-x-0 z-50 flex flex-col items-center gap-2 px-4", tab || shift ? "top-2" : "top-24", talk && "sm:left-[460px]")} aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cn("enter rounded-2xl px-5 py-3 text-center shadow-2xl backdrop-blur", t.big ? "bg-amber-400 text-slate-950" : "bg-black/75")}>
            <p className={cn("font-extrabold", t.big && "text-lg")}>{t.title}</p>
            {t.text && <p className={cn("text-sm", t.big ? "text-slate-900" : "text-white/80")}>{t.text}</p>}
          </div>
        ))}
      </div>
      {fade && <div className="enter absolute inset-0 z-50 grid place-items-center bg-black text-xl font-bold">{fade}</div>}
    </div>
  );
}

/** Bus stop: the learner says where they want to go, then rides there. */
function BusPanel({ stop, hero, cash, onClose, onRide }: { stop: string; hero: Hero; cash: number; onClose: () => void; onRide: (to: PlaceId, line: { en: string; vi: string }) => void }) {
  const [busy, setBusy] = useState(false);
  const poor = cash < BUS_FARE;
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-black/50 p-3" onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="Xe buýt" className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-950/95 shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <Bus className="h-6 w-6 text-amber-300" />
          <div className="flex-1"><h2 className="text-lg font-extrabold leading-tight">Xe buýt thành phố</h2><p className="text-sm text-white/70">{poor ? "Bạn chưa đủ tiền mua vé ($1)." : "Chọn câu nói với tài xế. Vé $1."}</p></div>
          <button autoFocus aria-label="Đóng" disabled={busy} onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl text-white/70 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <ul className="space-y-2 overflow-y-auto p-4">
          {DISTRICTS.filter((d) => d.id !== stop).map((d) => {
            const line = BUS_LINES[d.id];
            return (
              <li key={d.id}>
                <button disabled={busy || poor} onClick={() => { setBusy(true); void playLine(HERO_VOICES[hero.sex], line.en).then(() => onRide(line.to, line)); }} className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-left hover:border-amber-300/60 hover:bg-amber-300/10 disabled:opacity-50">
                  <span className="text-2xl" aria-hidden>{d.icon}</span>
                  <span className="min-w-0 flex-1"><span lang="en" className="block font-semibold leading-snug">{line.en}</span><span className="block text-sm text-white/70">{line.vi}</span></span>
                  <span className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-xs font-bold">{d.vi}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function TouchPad({ onMove }: { onMove: (x: number, y: number, run: boolean) => void }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (id.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    setKnob({ x, y });
    onMove(x, -y, len > 0.92);
  };
  const end = (e: React.PointerEvent) => { if (id.current !== e.pointerId) return; id.current = null; setKnob({ x: 0, y: 0 }); onMove(0, 0, false); };
  useEffect(() => () => onMove(0, 0, false), [onMove]);
  return (
    <div className="absolute bottom-6 left-6 z-20 h-32 w-32 touch-none rounded-full border border-white/40 bg-black/30" aria-label="Cần di chuyển"
      onPointerDown={(e) => { id.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <span className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-white/80" style={{ transform: `translate(calc(-50% + ${knob.x * 40}px), calc(-50% + ${knob.y * 40}px))` }} />
    </div>
  );
}

function Phone({ tab, setTab, view, target, missionId, hero, onTrack, onWaypoint, onUse, onExit }: { tab: Tab; setTab: (t: Tab | null) => void; view: React.RefObject<MapView>; target: PlaceId | null; missionId: string | null; hero: Hero; onTrack: (id: string) => void; onWaypoint: (p: PlaceId) => void; onUse: (id: string) => void; onExit: () => void }) {
  const save = useSave();
  const [mapSize] = useState(() => (typeof window === "undefined" ? 360 : Math.min(420, window.innerWidth - 56)));
  const [area, setArea] = useState<string>("all");
  const frame = DISTRICTS.find((d) => d.id === area) ?? WHOLE_CITY;
  const titles: Record<Tab, string> = { missions: "Nhiệm vụ", map: "Bản đồ", people: "Danh bạ", bag: "Túi đồ", phrases: "Sổ câu hay", help: "Cách chơi" };
  const bag = ITEMS.filter((i) => save.bag[i.id]);
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-black/55 p-3 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) setTab(null); }}>
      <div role="dialog" aria-modal="true" aria-label={titles[tab]} className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-950/95 shadow-2xl">
        <div className="flex items-center gap-1 border-b border-white/10 p-2">
          {([["missions", ListChecks], ["map", MapIcon], ["people", Contact], ["bag", Backpack], ["phrases", BookMarked], ["help", Smartphone]] as const).map(([k, Icon]) => (
            <button key={k} aria-label={titles[k]} aria-pressed={tab === k} onClick={() => setTab(k)} className={cn("grid h-11 flex-1 place-items-center rounded-xl", tab === k ? "bg-amber-400 text-slate-950" : "text-white/70 hover:bg-white/10")}><Icon className="h-5 w-5" /></button>
          ))}
          <button autoFocus aria-label="Đóng" onClick={() => setTab(null)} className="grid h-11 w-11 place-items-center rounded-xl text-white/70 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto p-4">
          <h2 className="mb-3 text-xl font-extrabold">{titles[tab]}{tab === "missions" && <span className="ml-2 text-sm font-semibold text-white/60">{MISSIONS.filter((m) => save.done.includes(m.id)).length}/{MISSIONS.length}</span>}{tab === "people" && <span className="ml-2 text-sm font-semibold text-white/60">Đã gặp {NPCS.filter((n) => save.met.includes(n.id)).length}/{NPCS.length}</span>}</h2>
          {tab === "missions" && (
            <div className="space-y-5">{DISTRICTS.map((d) => <section key={d.id}><h3 className="mb-2 text-sm font-bold text-amber-200">{d.icon} {d.vi}</h3><ul className="space-y-2">
              {MISSIONS.filter((m) => place(m.place).district === d.id).map((m) => {
                const done = save.done.includes(m.id);
                return (
                  <li key={m.id} className={cn("rounded-2xl border p-3", m.id === missionId ? "border-amber-300 bg-amber-300/10" : "border-white/10 bg-white/5", done && "opacity-60")}>
                    <div className="flex items-start gap-3">
                      <span className="text-xl" aria-hidden>{place(m.place).icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{m.title}</p>
                        <p className="text-sm text-white/70">{m.desc}</p>
                        <p className="mt-1 text-xs font-semibold text-emerald-300">{m.cash ? `$${m.cash} · ` : ""}{m.xp} XP</p>
                      </div>
                      {done ? <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" aria-label="Đã xong" /> : <button onClick={() => onTrack(m.id)} className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-sm font-semibold hover:bg-white/25"><Target className="h-4 w-4" />Dẫn đường</button>}
                    </div>
                  </li>
                );
              })}
            </ul></section>)}</div>
          )}
          {tab === "map" && (
            <div className="text-center">
              <div className="mb-3 flex flex-wrap justify-center gap-1.5" role="group" aria-label="Chọn khu">
                {[{ id: "all", icon: "🗺️", vi: "Toàn thành phố" }, ...DISTRICTS].map((d) => <button key={d.id} aria-pressed={area === d.id} onClick={() => setArea(d.id)} className={cn("h-9 rounded-xl px-3 text-sm font-semibold", area === d.id ? "bg-amber-400 text-slate-950" : "bg-white/10 hover:bg-white/20")}>{d.icon} {d.vi}</button>)}
              </div>
              <div className="mx-auto w-fit overflow-hidden rounded-2xl"><MiniMap view={view} target={target} radius={null} frame={frame} size={mapSize} labels onPick={onWaypoint} /></div>
              <p className="mt-3 text-sm text-white/70">Bấm vào một địa điểm để đánh dấu đường đi. Trạm xe buýt 🚌 ở mỗi khu đưa bạn đi nhanh.</p>
              {area !== "all" && <ul className="mt-3 grid grid-cols-2 gap-1.5 text-left">{PLACES.filter((p) => p.district === area).map((p) => <li key={p.id}><button onClick={() => onWaypoint(p.id)} className="flex w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-left text-sm hover:bg-white/15"><span aria-hidden>{p.icon}</span><span className="min-w-0"><span lang="en" className="block truncate font-semibold">{p.en}</span><span className="block truncate text-xs text-white/65">{p.vi}</span></span></button></li>)}</ul>}
            </div>
          )}
          {tab === "people" && (
            <div className="space-y-5">{DISTRICTS.map((d) => <section key={d.id}><h3 className="mb-2 text-sm font-bold text-amber-200">{d.icon} {d.vi}</h3><ul className="space-y-1.5">
              {NPCS.filter((n) => place(n.place).district === d.id).map((n) => {
                const met = save.met.includes(n.id);
                return (
                  <li key={n.id} className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2">
                    <span className="text-xl" aria-hidden>{place(n.place).icon}</span>
                    <div className="min-w-0 flex-1"><p className="truncate font-bold">{n.name}{met && <CheckCircle2 className="ml-1.5 inline h-4 w-4 text-emerald-400" aria-label="Đã gặp" />}</p><p className="truncate text-sm text-white/70">{n.role}, {place(n.place).vi}</p></div>
                    <button aria-label={`Dẫn đường tới ${n.name}`} onClick={() => onWaypoint(n.place)} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 hover:bg-white/25"><Target className="h-4 w-4" /></button>
                  </li>
                );
              })}
            </ul></section>)}</div>
          )}
          {tab === "bag" && (bag.length ? (
            <ul className="space-y-2">{bag.map((i) => (
              <li key={i.id} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
                <span className="text-2xl" aria-hidden>{i.icon}</span>
                <div className="flex-1"><p lang="en" className="font-bold">{i.en} <span className="text-white/60">×{save.bag[i.id]}</span></p><p className="text-sm text-white/70">{i.vi}</p></div>
                {i.energy && <button onClick={() => onUse(i.id)} className="h-9 rounded-xl bg-emerald-500 px-3 text-sm font-bold text-slate-950 hover:bg-emerald-400">Dùng +{i.energy}</button>}
              </li>
            ))}</ul>
          ) : <p className="rounded-2xl bg-white/5 p-5 text-center text-white/70">Túi đang trống. Ghé Green Basket mua ít đồ nhé.</p>)}
          {tab === "phrases" && (save.phrases.length ? (
            <ul className="space-y-1.5">{save.phrases.map((p) => (
              <li key={p.en} className="flex items-center gap-2 rounded-2xl bg-white/5 px-3.5 py-2.5">
                <div className="flex-1"><p lang="en" className="font-semibold">{p.en}</p><p className="text-sm text-white/70">{p.vi}</p></div>
                <button aria-label={`Nghe: ${p.en}`} onClick={() => void playLine(HERO_VOICES[hero.sex], p.en)} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/10"><Volume2 className="h-4 w-4" /></button>
              </li>
            ))}</ul>
          ) : <p className="rounded-2xl bg-white/5 p-5 text-center text-white/70">Những câu bạn nói hay sẽ được lưu ở đây.</p>)}
          {tab === "help" && (
            <div className="space-y-4 text-sm">
              <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
                {[["W A S D", "Đi lại, lái xe"], ["Shift", "Chạy"], ["Space", "Nhảy, phanh xe"], ["Kéo chuột", "Nhìn quanh"], ["Con lăn", "Phóng to, thu nhỏ"], ["E", "Nói chuyện, lên xuống xe, đi xe buýt, lên vòng quay"], ["Q M C I P", "Nhiệm vụ, bản đồ, danh bạ, túi đồ, sổ câu"]].map(([k, v]) => <div key={k} className="contents"><dt><kbd className="rounded-lg bg-white/15 px-2.5 py-1 font-bold">{k}</kbd></dt><dd className="text-white/80">{v}</dd></div>)}
              </dl>
              <p className="flex gap-2 rounded-2xl bg-white/5 p-3 text-white/80"><Gamepad2 className="h-5 w-5 shrink-0" />Bấm micro và nói câu trả lời để nhận thêm XP. Câu nói lịch sự được nhiều điểm hơn câu cộc lốc.</p>
              <button onClick={onExit} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white/10 font-semibold hover:bg-white/20"><ArrowLeft className="h-4 w-4" />Đổi nhân vật</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
