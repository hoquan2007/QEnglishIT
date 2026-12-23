import { notFound } from "next/navigation";
import { Arcade } from "@/components/minigame/Arcade";
import { gameBySlug } from "@/lib/minigame/catalog";

type Props = { params: Promise<{ game: string }>; searchParams: Promise<{ bai?: string | string[] }> };

export async function generateMetadata({ params }: Props) {
  const game = gameBySlug((await params).game);
  return game ? { title: `${game.title} – mini game tiếng Anh`, description: game.desc } : { title: "Mini game" };
}

export default async function Page({ params, searchParams }: Props) {
  const game = gameBySlug((await params).game), { bai } = await searchParams;
  if (!game) notFound();
  const lesson = typeof bai === "string" && /^[\w-]+\/[\w-]+$/.test(bai) ? bai : undefined;
  return (
    <>
      <h1 className="text-2xl font-extrabold md:text-3xl">{game.title}</h1>
      <p className="mb-6 mt-1 text-ui-secondary">{game.desc}</p>
      <Arcade key={game.slug} slug={game.slug} lesson={lesson} />
    </>
  );
}
