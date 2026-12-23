import { SectionShell, type ShellGroup } from "@/components/SectionShell";

const groups: ShellGroup[] = [
  {
    items: [
      { href: "/mini-game", label: "Tất cả mini game", desc: "Mỗi ván 1–3 phút", icon: "LayoutGrid", color: "bg-ui-subtle text-ui-secondary" },
      { href: "/mini-game/noi-tu", label: "Nối từ thần tốc", desc: "Nhớ nghĩa", icon: "Languages", color: "bg-ui-violet-soft text-ui-violet-text" },
      { href: "/mini-game/ban-thien-thach", label: "Bắn thiên thạch", desc: "Chính tả", icon: "PenLine", color: "bg-ui-indigo-soft text-ui-indigo-text" },
      { href: "/mini-game/cau-ca", label: "Câu cá nghe từ", desc: "Nghe từ", icon: "Headphones", color: "bg-ui-sky-soft text-ui-sky-text" },
    ],
  },
  {
    heading: "Game nhập vai",
    items: [
      { href: "/thanh-pho-tieng-anh", label: "English City (game 3D)", desc: "Trò chuyện với NPC", icon: "Gamepad2", color: "bg-ui-emerald-soft text-ui-emerald-text" },
      { href: "/doi-song-hang-ngay", label: "Đời sống hằng ngày", desc: "Nghe chuyện, nhập vai nói theo", icon: "House", color: "bg-ui-orange-soft text-ui-orange-text" },
      { href: "/on-tap-tu-vung", label: "Ôn tập hôm nay", desc: "Từ sai trong game ở đây", icon: "Repeat", color: "bg-ui-amber-soft text-ui-amber-text" },
    ],
  },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SectionShell brandSubtitle="Vừa chơi vừa học" title="Mini game" groups={groups}>{children}</SectionShell>;
}
