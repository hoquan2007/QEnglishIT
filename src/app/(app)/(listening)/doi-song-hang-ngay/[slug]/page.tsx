import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StoryPlayer } from "@/components/daily/StoryPlayer";
import { STORIES, story as find } from "@/lib/daily/stories";

export const dynamicParams = false;
export function generateStaticParams() {
  return STORIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = find((await params).slug);
  return s ? { title: `${s.titleVi} – ${s.title}`, description: s.scene } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const s = find((await params).slug);
  if (!s) notFound();
  const next = STORIES[(STORIES.indexOf(s) + 1) % STORIES.length];
  return (
    <>
      <Link href="/doi-song-hang-ngay" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ui-brand-text hover:underline"><ArrowLeft className="h-4 w-4" />Tất cả câu chuyện</Link>
      <header className="mb-5 mt-3">
        <p className="text-sm font-semibold text-ui-muted">{s.topic}, trình độ {s.level}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl"><span aria-hidden>{s.icon}</span> {s.titleVi}</h1>
        <p lang="en" className="text-ui-brand-text">{s.title}</p>
        <p className="mt-2 max-w-2xl text-ui-secondary">{s.scene}</p>
      </header>
      <StoryPlayer key={s.slug} story={s} next={{ slug: next.slug, titleVi: next.titleVi }} />
    </>
  );
}
