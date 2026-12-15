import {
  LayoutDashboard,
  Table2,
  BookOpen,
  GraduationCap,
  CalendarClock,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = { href: string; label: string; short: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Command Center', short: 'Beranda', icon: LayoutDashboard },
  { href: '/tuton', label: 'Matriks Tuton', short: 'Tuton', icon: Table2 },
  { href: '/modul', label: 'BMP & Catatan', short: 'Modul', icon: BookOpen },
  { href: '/kurikulum', label: 'Kurikulum & Admin', short: 'Kurikulum', icon: GraduationCap },
  { href: '/waktu-dana', label: 'Waktu & Dana', short: 'Waktu', icon: CalendarClock },
];
