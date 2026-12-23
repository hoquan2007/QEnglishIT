// Explicit icon registry for client components that pick icons by name.
// `import * as Icons from "lucide-react"` pulls every icon (~1500) into the
// client bundle; listing only the ones we use keeps the bundle small.
import {
  BarChart3, BookOpen, BookOpenText, CalendarDays, ChartColumn, Clapperboard, FileStack, FolderHeart, Gamepad2, GraduationCap, Headphones,
  Heart, House, Image, Landmark, Languages, LayoutGrid, Map, MessageCircle, MessagesSquare, Mic, PenLine, Repeat, Smartphone, Users,
  type LucideIcon,
} from "lucide-react";

export const ICONS = {
  BarChart3, BookOpen, BookOpenText, CalendarDays, ChartColumn, Clapperboard, FileStack, FolderHeart, Gamepad2, GraduationCap, Headphones,
  Heart, House, Image, Landmark, Languages, LayoutGrid, Map, MessageCircle, MessagesSquare, Mic, PenLine, Repeat, Smartphone, Users,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;
