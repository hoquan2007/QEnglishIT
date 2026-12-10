"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark, ChevronDown, ChevronUp, ExternalLink, Gauge, Languages, ListVideo, Pause, Play, Repeat1, SkipBack, SkipForward, Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL, PLATFORM_LABEL, TOPICS, type ShortCue, type ShortVideo, type TopicSlug } from "@/lib/shorts/types";
import { ShortPlayer, posterUrl, type PlayerApi } from "./ShortPlayer";
import { useStoredSet, useStoredString, writeStored } from "@/lib/shorts/storage";

type SubMode = "both" | "en" | "vi" | "off";
const SUB_MODES: { id: SubMode; label: string }[] = [
  { id: "both", label: "Song ngữ" },
  { id: "en", label: "Chỉ EN" },
  { id: "vi", label: "Chỉ VI" },
  { id: "off", label: "Tắt" },
];
const RATES = [1, 0.75, 0.5];

const SAVED_KEY = "qe:shorts:saved";
const SEEN_KEY = "qe:shorts:seen";
const SUB_KEY = "qe:shorts:sub";

const SUB_IDS = SUB_MODES.map((m) => m.id);

function cueAt(cues: ShortCue[], t: number) {
  for (let i = cues.length - 1; i >= 0; i--) if (t >= cues[i].s - 0.05) return t < cues[i].e + 0.3 ? i : -1;
  return -1;
}

type Filter = TopicSlug | "all" | "saved";

/** Next lap of an endless feed: clips not seen yet first, each group shuffled, never repeating the clip just watched. */
function nextRound(list: ShortVideo[], seen: ReadonlySet<string>, lastKey?: string) {
  const shuffle = (a: ShortVideo[]) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const round = [...shuffle(list.filter((v) => !seen.has(v.key))), ...shuffle(list.filter((v) => seen.has(v.key)))];
  if (round.length > 1 && round[0].key === lastKey) round.push(round.shift()!);
  return round;
}

export function ShortsFeed({ videos, initialKey }: { videos: ShortVideo[]; initialKey?: string }) {
  const [filter, setFilter] = useState<Filter>("all");
  const saved = useStoredSet(SAVED_KEY);
  const seen = useStoredSet(SEEN_KEY);
  const subMode = useStoredString<SubMode>(SUB_KEY, SUB_IDS, "both");

  const list = useMemo(() => {
    if (filter === "all") {
      // Deep link: the shared clip first, then the rest.
      const first = initialKey ? videos.find((v) => v.key === initialKey) : undefined;
      return first ? [first, ...videos.filter((v) => v !== first)] : videos;
    }
    if (filter === "saved") return videos.filter((v) => saved.has(v.key));
    return videos.filter((v) => v.topic === filter);
  }, [filter, videos, saved, initialKey]);

  // Endless scrolling: when the learner nears the end, another lap of the same clips is appended.
  const [rounds, setRounds] = useState<ShortVideo[][]>([]);
  const items = useMemo(
    () => [list, ...rounds].flatMap((r, ri) => r.map((v) => ({ v, id: `${ri}:${v.key}` }))),
    [list, rounds],
  );

  const [active, setActive] = useState(0);
  const feed = useRef<HTMLDivElement>(null);

  const selectFilter = (f: Filter) => {
    setFilter(f);
    setRounds([]);
    setActive(0);
    feed.current?.scrollTo({ top: 0 });
  };

  // The slide that fills most of the viewport is the active one.
  useEffect(() => {
    const root = feed.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || e.intersectionRatio < 0.6) continue;
          const i = Number((e.target as HTMLElement).dataset.index);
          setActive(i);
          if (i >= items.length - 3 && list.length > 1) {
            const laps = rounds.length;
            const last = items[items.length - 1]?.v.key;
            setRounds((r) => (r.length === laps ? [...r, nextRound(list, seen, last)] : r));
          }
        }
      },
      { root, threshold: [0.6] },
    );
    root.querySelectorAll("[data-index]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items, list, rounds, seen]);

  const current = items[active]?.v;
  useEffect(() => {
    if (!current) return;
    const url = new URL(window.location.href);
    url.searchParams.set("v", current.key);
    window.history.replaceState(null, "", url);
    if (!seen.has(current.key)) writeStored(SEEN_KEY, JSON.stringify([...seen, current.key]));
  }, [current, seen]);

  const go = useCallback(
    (delta: number) => {
      const i = Math.min(items.length - 1, Math.max(0, active + delta));
      feed.current?.querySelector(`[data-index="${i}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [active, items.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      const delta = e.key === "ArrowDown" || e.key === "j" ? 1 : e.key === "ArrowUp" || e.key === "k" ? -1 : 0;
      if (!delta) return;
      e.preventDefault();
      go(delta);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const toggleSaved = (key: string) => {
    const next = new Set(saved);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    writeStored(SAVED_KEY, JSON.stringify([...next]));
  };

  const changeSub = (m: SubMode) => writeStored(SUB_KEY, m);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const v of videos) c[v.topic] = (c[v.topic] ?? 0) + 1;
    return c;
  }, [videos]);

  return (
    <div className="flex flex-col gap-3">
      {/* Topic chips + subtitle mode */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="-mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
          <Chip active={filter === "all"} onClick={() => selectFilter("all")}>
            ✨ Tất cả <span className="opacity-60">{videos.length}</span>
          </Chip>
          {TOPICS.filter((t) => counts[t.slug]).map((t) => (
            <Chip key={t.slug} active={filter === t.slug} onClick={() => selectFilter(t.slug)}>
              {t.emoji} {t.label} <span className="opacity-60">{counts[t.slug]}</span>
            </Chip>
          ))}
          <Chip active={filter === "saved"} onClick={() => selectFilter("saved")}>
            🔖 Đã lưu <span className="opacity-60">{saved.size}</span>
          </Chip>
        </div>
        <div className="flex shrink-0 items-center gap-1 rounded-full bg-ui-subtle p-1 text-xs font-semibold" role="radiogroup" aria-label="Phụ đề">
          <Languages className="ml-1.5 h-4 w-4 text-ui-muted" />
          {SUB_MODES.map((m) => (
            <button
              key={m.id}
              role="radio"
              aria-checked={subMode === m.id}
              onClick={() => changeSub(m.id)}
              className={cn("rounded-full px-2.5 py-1", subMode === m.id ? "bg-ui-surface text-ui-brand-strong shadow-sm" : "text-ui-secondary hover:text-ui-strong")}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="grid h-[60vh] place-items-center rounded-3xl border border-dashed border-ui-line text-center text-sm text-ui-muted">
          <div>
            <Bookmark className="mx-auto mb-2 h-8 w-8" />
            {filter === "saved" ? "Bạn chưa lưu video nào. Bấm biểu tượng 🔖 trên video để lưu lại học sau." : "Chưa có video cho chủ đề này."}
          </div>
        </div>
      ) : (
        <div
          ref={feed}
          className="relative h-[calc(100dvh-14rem)] snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-3xl [scrollbar-width:none] md:h-[calc(100dvh-12rem)]"
        >
          {items.map(({ v, id }, i) => (
            <Slide
              key={`${filter}-${id}`}
              index={i}
              video={v}
              mounted={i === active}
              near={Math.abs(i - active) <= 1}
              subMode={subMode}
              saved={saved.has(v.key)}
              seen={seen.has(v.key)}
              onSave={() => toggleSaved(v.key)}
              onPrev={i > 0 ? () => go(-1) : undefined}
              onNext={i < items.length - 1 ? () => go(1) : undefined}
            />
          ))}
        </div>
      )}
      <p className="text-center text-xs text-ui-faint">
        Video của các giáo viên & creator thật, phát trực tiếp qua trình phát chính thức của YouTube / TikTok / Vimeo · bản quyền thuộc tác giả · phụ đề song ngữ do QEnglishIT biên soạn với AI. Dùng ↑ ↓ để chuyển video.
      </p>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
        active ? "bg-ui-brand-fill text-white shadow" : "bg-ui-subtle text-ui-secondary hover:bg-ui-brand-tint hover:text-ui-brand-strong",
      )}
    >
      {children}
    </button>
  );
}

function Slide({
  index, video, mounted, near, subMode, saved, seen, onSave, onPrev, onNext,
}: {
  index: number;
  video: ShortVideo;
  mounted: boolean;
  near: boolean;
  subMode: SubMode;
  saved: boolean;
  seen: boolean;
  onSave: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const api = useRef<PlayerApi | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [loopIdx, setLoopIdx] = useState<number | null>(null);
  const [rate, setRate] = useState(1);
  const [panel, setPanel] = useState(false);
  const transcript = useRef<HTMLOListElement>(null);

  // Leaving the slide unmounts its player; reset the per-play state with it
  // (adjusting state during render, as React recommends over an effect).
  const [wasMounted, setWasMounted] = useState(mounted);
  if (wasMounted !== mounted) {
    setWasMounted(mounted);
    if (!mounted) {
      setReady(false);
      setPlaying(false);
      setTime(0);
      setLoopIdx(null);
      setRate(1);
    }
  }
  useEffect(() => {
    if (!mounted) api.current = null;
  }, [mounted]);

  const cues = video.cues;
  const idx = cueAt(cues, time);

  // Sentence loop: jump back to the start of the looped line when it ends.
  const onTime = useCallback(
    (t: number) => {
      setTime(t);
      if (loopIdx !== null) {
        const c = cues[loopIdx];
        if (c && (t > c.e || t < c.s - 1)) api.current?.seek(c.s);
      }
    },
    [loopIdx, cues],
  );

  useEffect(() => {
    if (idx < 0 || !transcript.current) return;
    // Scroll only the transcript list: scrollIntoView would also scroll the feed itself.
    const list = transcript.current;
    const el = list.children[idx] as HTMLElement | undefined;
    if (!el) return;
    const top = el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    if (top < list.scrollTop || top + el.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: top - list.clientHeight / 3, behavior: "smooth" });
    }
  }, [idx]);

  const seekTo = (i: number) => {
    const c = cues[i];
    if (!c || !api.current) return;
    api.current.seek(c.s);
    api.current.play();
    if (loopIdx !== null) setLoopIdx(i);
  };

  const toggleLoop = () => {
    if (loopIdx !== null) return setLoopIdx(null);
    const i = idx >= 0 ? idx : Math.max(0, cues.findIndex((c) => c.s > time) - 1);
    setLoopIdx(i);
    if (cues[i]) api.current?.seek(cues[i].s);
  };

  const cycleRate = () => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    if (api.current?.setRate(next)) setRate(next);
  };

  const topic = TOPICS.find((t) => t.slug === video.topic);
  const cue = idx >= 0 ? cues[idx] : null;
  const poster = posterUrl(video.platform, video.videoId);

  return (
    <section data-index={index} className="flex h-full snap-start snap-always items-center justify-center gap-4 py-2" aria-label={video.titleVi}>
      {/* Video column */}
      <div className="relative flex h-full items-end gap-3">
        <div className="relative aspect-[9/16] h-full max-h-full max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl bg-black shadow-xl ring-1 ring-black/10">
          {mounted ? (
            <ShortPlayer
              platform={video.platform}
              videoId={video.videoId}
              title={video.title}
              onReady={(p) => {
                api.current = p;
                setReady(true);
              }}
              onTime={onTime}
              onPlaying={setPlaying}
            />
          ) : (
            <div className="absolute inset-0">
              {poster && near && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={poster} alt="" className="h-full w-full scale-[1.34] object-cover opacity-80 blur-[1px]" loading="lazy" />
              )}
              <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-black/20 via-transparent to-black/60">
                <Play className="h-14 w-14 text-white/80" />
              </div>
            </div>
          )}

          {/* Top info */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent p-3 pb-8 text-white">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur">{topic?.emoji} {topic?.label}</span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur">{video.level}</span>
              {seen && !mounted && <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur">Đã xem</span>}
            </div>
            <h2 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug drop-shadow">{video.titleVi}</h2>
            {video.channel && <p className="mt-0.5 truncate text-xs font-medium text-white/80 drop-shadow">@{video.channelHandle ?? video.channel}</p>}
          </div>

          {/* Bilingual subtitle overlay */}
          {mounted && subMode !== "off" && cue && (
            <div className="pointer-events-none absolute inset-x-3 bottom-[17%] flex flex-col items-center gap-1 text-center" aria-live="polite">
              {subMode !== "vi" && (
                <p className="rounded-lg bg-black/65 px-2.5 py-1 text-[15px] font-bold leading-snug text-white md:text-base">{cue.en}</p>
              )}
              {subMode !== "en" && (
                <p className="rounded-lg bg-black/55 px-2.5 py-0.5 text-[13px] font-medium leading-snug text-amber-200 md:text-sm">{cue.vi}</p>
              )}
            </div>
          )}

          {/* Action rail (inside the video on small screens) */}
          <div className="absolute bottom-[30%] right-2 flex flex-col gap-2.5 md:hidden">
            <RailButtons
              compact
              saved={saved}
              onSave={onSave}
              loop={loopIdx !== null}
              onLoop={toggleLoop}
              rate={rate}
              onRate={cycleRate}
              canRate={video.platform !== "tiktok"}
              onPanel={() => setPanel((p) => !p)}
              disabled={!ready}
            />
          </div>
        </div>

        {/* Action rail (beside the video on wider screens) */}
        <div className="hidden flex-col gap-3 pb-4 md:flex">
          <RailButtons
            saved={saved}
            onSave={onSave}
            loop={loopIdx !== null}
            onLoop={toggleLoop}
            rate={rate}
            onRate={cycleRate}
            canRate={video.platform !== "tiktok"}
            onPanel={() => setPanel((p) => !p)}
            disabled={!ready}
          />
          <div className="mt-2 flex flex-col gap-2">
            <RoundButton label="Video trước" onClick={onPrev} disabled={!onPrev}>
              <ChevronUp className="h-5 w-5" />
            </RoundButton>
            <RoundButton label="Video tiếp" onClick={onNext} disabled={!onNext}>
              <ChevronDown className="h-5 w-5" />
            </RoundButton>
          </div>
        </div>
      </div>

      {/* Transcript + phrases: side panel on large screens, sheet on small ones */}
      <aside
        className={cn(
          "flex-col overflow-hidden rounded-3xl border border-ui-line bg-ui-surface shadow-sm",
          "xl:static xl:flex xl:h-full xl:w-[22rem] xl:shrink-0",
          panel ? "fixed inset-x-2 bottom-2 z-40 flex max-h-[60dvh]" : "hidden",
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-ui-line px-4 py-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-ui-strong" title={video.title}>{video.title}</div>
            <div className="truncate text-xs text-ui-muted">
              {PLATFORM_LABEL[video.platform]}
              {video.channel && (
                <>
                  {" · "}
                  {video.channelHandle ? (
                    <a href={`https://www.youtube.com/@${video.channelHandle}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-ui-brand-text hover:underline">
                      {video.channel}
                    </a>
                  ) : (
                    video.channel
                  )}
                </>
              )}
              {" · "}
              {LEVEL_LABEL[video.level]}
            </div>
          </div>
          <a href={video.url} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-lg p-1.5 text-ui-muted hover:bg-ui-subtle hover:text-ui-strong" title="Mở video gốc">
            <ExternalLink className="h-4 w-4" />
          </a>
          <button className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-ui-muted hover:bg-ui-subtle xl:hidden" onClick={() => setPanel(false)}>
            Đóng
          </button>
        </div>

        <div className="flex items-center gap-1 border-b border-ui-line px-3 py-2">
          <MiniButton label="Câu trước" onClick={() => seekTo(Math.max(0, idx - 1))} disabled={!ready}>
            <SkipBack className="h-4 w-4" />
          </MiniButton>
          <MiniButton label={playing ? "Tạm dừng" : "Phát"} onClick={() => api.current?.toggle()} disabled={!ready}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </MiniButton>
          <MiniButton label="Câu tiếp" onClick={() => seekTo(Math.min(cues.length - 1, idx + 1))} disabled={!ready}>
            <SkipForward className="h-4 w-4" />
          </MiniButton>
          <span className="ml-auto text-xs text-ui-faint">{mounted ? "Bấm vào câu để nghe lại" : "Cuộn tới video để phát"}</span>
        </div>

        <ol ref={transcript} className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
          {cues.map((c, i) => (
            <li key={i}>
              <button
                onClick={() => seekTo(i)}
                disabled={!ready}
                className={cn(
                  "w-full rounded-xl px-3 py-2 text-left transition",
                  i === idx && mounted ? "bg-ui-brand-tint ring-1 ring-ui-brand-soft" : "hover:bg-ui-subtle",
                  loopIdx === i && "ring-2 ring-ui-amber-bright",
                )}
              >
                <span className="block text-sm font-semibold text-ui-strong">{c.en}</span>
                <span className="block text-[13px] text-ui-muted">{c.vi}</span>
              </button>
            </li>
          ))}
        </ol>

        {video.phrases.length > 0 && (
          <div className="border-t border-ui-line bg-ui-subtle/60 px-4 py-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ui-brand-strong">
              <Sparkles className="h-3.5 w-3.5" /> Cụm từ đáng học
            </div>
            <ul className="space-y-1">
              {video.phrases.map((p, i) => (
                <li key={i} className="text-sm">
                  <span className="font-semibold text-ui-strong">{p.en}</span>
                  <span className="text-ui-muted"> — {p.vi}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </section>
  );
}

function RailButtons({
  compact, saved, onSave, loop, onLoop, rate, onRate, canRate, onPanel, disabled,
}: {
  compact?: boolean;
  saved: boolean;
  onSave: () => void;
  loop: boolean;
  onLoop: () => void;
  rate: number;
  onRate: () => void;
  canRate: boolean;
  onPanel: () => void;
  disabled: boolean;
}) {
  return (
    <>
      <RoundButton compact={compact} label={saved ? "Bỏ lưu" : "Lưu video"} onClick={onSave} active={saved}>
        <Bookmark className={cn("h-5 w-5", saved && "fill-current")} />
      </RoundButton>
      <RoundButton compact={compact} label={loop ? "Tắt lặp câu" : "Lặp lại câu đang nghe"} onClick={onLoop} active={loop} disabled={disabled}>
        <Repeat1 className="h-5 w-5" />
      </RoundButton>
      {canRate && (
        <RoundButton compact={compact} label={`Tốc độ ${rate}x`} onClick={onRate} active={rate !== 1} disabled={disabled}>
          {rate === 1 ? <Gauge className="h-5 w-5" /> : <span className="text-xs font-extrabold">{rate}x</span>}
        </RoundButton>
      )}
      <span className="xl:hidden">
        <RoundButton compact={compact} label="Lời thoại song ngữ" onClick={onPanel}>
          <ListVideo className="h-5 w-5" />
        </RoundButton>
      </span>
    </>
  );
}

function RoundButton({
  label, onClick, active, disabled, compact, children,
}: {
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "grid h-11 w-11 place-items-center rounded-full transition disabled:opacity-40",
        compact
          ? cn("bg-black/45 text-white backdrop-blur", active && "bg-ui-brand-fill")
          : cn("bg-ui-subtle text-ui-body hover:bg-ui-brand-tint hover:text-ui-brand-strong", active && "bg-ui-brand-fill text-white hover:bg-ui-brand-fill-hover hover:text-white"),
      )}
    >
      {children}
    </button>
  );
}

function MiniButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={disabled} title={label} aria-label={label} className="rounded-lg p-1.5 text-ui-secondary hover:bg-ui-subtle hover:text-ui-strong disabled:opacity-40">
      {children}
    </button>
  );
}
