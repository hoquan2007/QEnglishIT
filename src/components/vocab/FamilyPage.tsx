import Link from "next/link";
import { BookOpen, Library, LineChart, Heart } from "lucide-react";
import { FAMILIES, getFamily } from "@/lib/vocab";
import { PageHero } from "@/components/PageHero";
import { FamilyTabs } from "./FamilyTabs";
import { NgslAttribution } from "./NgslAttribution";

export async function FamilyPage({ family }: { family: string }) {
  const meta = FAMILIES[family], sentences = family === "mau-cau";
  const collections = await getFamily(family);
  const totalWords = collections.reduce(
    (s, c) => s + c.vocab_lessons.reduce((x: number, l: { vocab_lesson_words: unknown }) => x + ((l.vocab_lesson_words as unknown as { count: number }[])?.[0]?.count ?? 0), 0),
    0,
  );

  return (
    <>
      <PageHero
        badge={meta.badge}
        icon={<BookOpen className="h-3.5 w-3.5" />}
        title={<>{meta.title} <span className="text-ui-brand-bright">{meta.highlight}</span></>}
        desc={meta.desc}
        right={
          <div className="grid grid-cols-2 gap-2 md:w-80">
            {[[Library, `${totalWords}+`, sentences ? "Mẫu câu" : "Từ vựng"], [BookOpen, `${collections.reduce((s, c) => s + c.vocab_lessons.length, 0)}`, "Bài học"], [LineChart, "SRS", "Ghi nhớ lâu hơn"], [Heart, "Miễn phí", "Học mọi lúc"]].map(([I, v, l]) => {
              const Icon = I as typeof Library;
              return (
                <div key={l as string} className="flex items-center gap-2 rounded-xl bg-ui-surface p-3 shadow-sm">
                  <Icon className="h-5 w-5 text-ui-brand-bright" />
                  <div><div className="text-sm font-bold">{v as string}</div><div className="text-[11px] text-ui-muted">{l as string}</div></div>
                </div>
              );
            })}
          </div>
        }
      />
      {collections.length === 0 ? (
        <div className="card p-10 text-center text-ui-muted">Bộ từ vựng đang được cập nhật.</div>
      ) : (
        <FamilyTabs
          unit={sentences ? "câu" : "từ"}
          collections={collections.map((c) => ({
            slug: c.slug,
            title: c.title,
            lessons: c.vocab_lessons.map((l: { id: string; slug: string; title: string; title_vi: string | null; day_number: number | null; vocab_lesson_words: unknown }) => ({
              id: l.id, slug: l.slug, title: l.title, title_vi: l.title_vi, day: l.day_number,
              count: (l.vocab_lesson_words as unknown as { count: number }[])?.[0]?.count ?? 0,
            })),
          }))}
        />
      )}
      {family === "ngsl" && <NgslAttribution />}
      <p className="mt-8 text-center text-sm text-ui-muted">
        Mẹo: đánh dấu <Heart className="inline h-3.5 w-3.5 text-ui-rose-bright" /> những từ khó để ôn lại trong <Link href="/vocabulary-cart" className="text-ui-brand-text underline">Giỏ từ vựng</Link>.
      </p>
    </>
  );
}
