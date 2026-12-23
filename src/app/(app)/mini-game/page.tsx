import Link from "next/link";
import { Gamepad2 } from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { GAMES } from "@/lib/minigame/catalog";

export const metadata = {
  title: "Mini game học từ vựng tiếng Anh",
  description: "Nối từ, bắn thiên thạch, câu cá nghe từ: mỗi ván 1–3 phút, từ trả lời sai tự vào lịch ôn tập.",
};

export default function Page() {
  return (
    <>
      <PageHero badge="Mini game" icon={<Gamepad2 className="h-3.5 w-3.5" />} title={<>Vừa chơi <span className="text-ui-brand-bright">vừa học</span></>}
        desc="Mỗi ván chỉ 1–3 phút, dùng bộ từ bạn chọn. Từ bạn trả lời sai sẽ vào lịch ôn tập khi bạn đã đăng nhập." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {GAMES.map((g) => (
          <li key={g.key}>
            <Link href={`/mini-game/${g.slug}`} className="card lift flex h-full flex-col overflow-hidden">
              <span className={`grid h-40 place-items-center ${g.scene}`}>
                {g.art ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.art} alt="" width={112} height={112} className="h-28 w-28 object-contain drop-shadow-lg" />
                ) : (
                  <span aria-hidden className="flex -space-x-2 text-lg font-extrabold">
                    <span className="-rotate-6 rounded-2xl border-b-4 border-indigo-300 bg-white px-5 py-4 text-indigo-950 shadow-lg">book</span>
                    <span className="rotate-6 rounded-2xl border-b-4 border-amber-400 bg-amber-100 px-5 py-4 text-amber-950 shadow-lg">sách</span>
                  </span>
                )}
              </span>
              <span className="flex flex-1 flex-col p-5">
                <span className="text-xs font-bold text-ui-brand-text">{g.skill}</span>
                <h2 className="mt-1 text-lg font-bold text-ui-strong">{g.title}</h2>
                <span className="mt-1 text-sm text-ui-muted">{g.desc}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
