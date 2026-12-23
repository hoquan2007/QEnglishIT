"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LEVELS, type Level } from "@/lib/minigame/catalog";
import { listCollections, listLessons, type CollectionOption, type DeckId, type LessonOption } from "@/lib/minigame/deck";
import { useAuthUser } from "@/lib/useAuth";
import { cn } from "@/lib/utils";

const TABS = [["level", "Theo cấp độ"], ["due", "Từ đến hạn ôn"], ["lesson", "Theo bài học"]] as const;

/** Which words to play with. `value` is empty until a lesson is chosen. */
export function DeckPicker({ value, onChange }: { value: DeckId | null; onChange: (deck: DeckId | null) => void }) {
  const user = useAuthUser(), path = usePathname();
  const start = value?.startsWith("lesson:") ? value.slice(7).split("/") : null;
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(start ? "lesson" : value === "due" ? "due" : "level");
  const [collections, setCollections] = useState<CollectionOption[] | null>(null);
  const [collection, setCollection] = useState(start?.[0] ?? "");
  const [lessons, setLessons] = useState<{ of: string; list: LessonOption[] } | null>(null);

  useEffect(() => {
    if (tab === "lesson" && !collections) void listCollections().then(setCollections);
  }, [tab, collections]);
  const id = collections?.find((c) => c.slug === collection)?.id;
  useEffect(() => {
    if (!id) return;
    let alive = true;
    void listLessons(id).then((list) => { if (alive) setLessons({ of: id, list }); });
    return () => { alive = false; };
  }, [id]);
  const ready = lessons && lessons.of === id ? lessons.list : null;

  function open(next: typeof tab) {
    setTab(next);
    if (next === tab) return;
    onChange(next === "level" ? "level:A2" : next === "due" ? "due" : null);
  }
  return (
    <fieldset>
      <legend className="font-bold text-ui-strong">Chọn bộ từ</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {TABS.map(([key, text]) => <button key={key} type="button" className="chip" data-active={tab === key} aria-pressed={tab === key} onClick={() => open(key)}>{text}</button>)}
      </div>
      <div className="mt-4 min-h-24">
        {tab === "level" && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(Object.keys(LEVELS) as Level[]).map((l) => (
              <button key={l} type="button" aria-pressed={value === `level:${l}`} onClick={() => onChange(`level:${l}`)}
                className={cn("rounded-xl border p-3 text-left", value === `level:${l}` ? "border-ui-brand-bright bg-ui-brand-tint" : "border-ui-line bg-ui-surface hover:border-ui-brand-outline")}>
                <span className="block text-lg font-extrabold text-ui-strong">{l}</span>
                <span className="text-xs text-ui-muted">{LEVELS[l].label}</span>
              </button>
            ))}
          </div>
        )}
        {tab === "due" && (user === null
          ? <p className="text-sm text-ui-secondary"><Link className="font-semibold text-ui-brand-text underline" href={`/login?next=${encodeURIComponent(path)}`}>Đăng nhập</Link> để chơi với những từ đã đến hạn ôn của bạn.</p>
          : <p className="text-sm text-ui-secondary">Chơi với những từ đã đến hạn trong lịch ôn. Trả lời đúng là xong lượt ôn của từ đó.</p>)}
        {tab === "lesson" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-ui-body">Bộ từ vựng
              <select className="input mt-1" value={collection} onChange={(e) => { setCollection(e.target.value); onChange(null); }}>
                <option value="">{collections ? "Chọn một bộ…" : "Đang tải…"}</option>
                {collections?.map((c) => <option key={c.id} value={c.slug}>{c.title}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-ui-body">Bài
              <select className="input mt-1" disabled={!ready} value={value?.startsWith("lesson:") ? value.split("/")[1] : ""} onChange={(e) => onChange(e.target.value ? `lesson:${collection}/${e.target.value}` : null)}>
                <option value="">{id && !ready ? "Đang tải…" : "Chọn một bài…"}</option>
                {ready?.map((l) => <option key={l.slug} value={l.slug}>{l.day_number ? `Ngày ${l.day_number}: ` : ""}{l.title_vi ?? l.title}</option>)}
              </select>
            </label>
          </div>
        )}
      </div>
    </fieldset>
  );
}
