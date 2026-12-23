import Link from "next/link";
import { Gamepad2, House } from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { CAST, STORIES } from "@/lib/daily/stories";

export const metadata = {
  title: "Đời sống hằng ngày – học tiếng Anh qua câu chuyện nhân vật",
  description: "Nghe các nhân vật kể về cuộc sống thường ngày và trò chuyện bằng tiếng Anh, có phụ đề Việt, nhập vai nói theo và bài kiểm tra ngắn.",
};

export default function Page() {
  return (
    <>
      <PageHero badge="Đời sống hằng ngày" icon={<House className="h-3.5 w-3.5" />} title={<>Sống cùng <span className="text-ui-brand-bright">những cư dân nói tiếng Anh</span></>}
        desc="Mỗi chuyện là một lát cắt đời thường: dậy sớm, giặt đồ, nấu ăn, nhớ nhà. Nghe nhân vật kể, rồi vào vai và nói cùng họ."
        right={<Link href="/thanh-pho-tieng-anh" className="btn btn-primary"><Gamepad2 className="h-4 w-4" />Vào thành phố 3D</Link>} />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {STORIES.map((s) => {
          const cast = [...new Set(s.lines.map((l) => l[0]))];
          return (
            <li key={s.slug}>
              <Link href={`/doi-song-hang-ngay/${s.slug}`} className="card lift flex h-full flex-col p-5">
                <div className="flex items-start justify-between">
                  <span className="text-3xl" aria-hidden>{s.icon}</span>
                  <span className="rounded-full bg-ui-brand-tint px-2.5 py-0.5 text-xs font-bold text-ui-brand-strong">{s.level}</span>
                </div>
                <h2 className="mt-3 font-bold text-ui-strong">{s.titleVi}</h2>
                <p lang="en" className="text-sm text-ui-brand-text">{s.title}</p>
                <p className="mt-2 flex-1 text-sm text-ui-muted">{s.scene}</p>
                <div className="mt-4 flex items-center gap-2">
                  <span className="flex -space-x-2">
                    {cast.map((c) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={c} src={`/game/faces/${CAST[c].model}.webp`} alt="" width={32} height={32} className="h-8 w-8 rounded-full bg-ui-subtle object-cover ring-2 ring-ui-surface" />
                    ))}
                  </span>
                  <span className="text-xs font-semibold text-ui-secondary">{cast.map((c) => CAST[c].name).join(" & ")}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
