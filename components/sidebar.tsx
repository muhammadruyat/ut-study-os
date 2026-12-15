'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { GraduationCap, LogOut, ShieldCheck } from 'lucide-react';
import { NAV_ITEMS } from '@/lib/nav';
import { createClient } from '@/utils/supabase/client';

export default function Sidebar({
  semesterLabel,
  isAdmin = false,
}: {
  semesterLabel: string;
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    const supabase = await createClient();
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  const items = isAdmin
    ? [...NAV_ITEMS, { href: '/admin', label: 'Admin', icon: ShieldCheck }]
    : NAV_ITEMS;

  return (
    <aside className='sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:flex'>
      <div className='mb-6 flex items-center gap-3'>
        <span className='flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-white'>
          <GraduationCap size={22} aria-hidden />
        </span>
        <div className='min-w-0'>
          <p className='truncate text-sm font-bold'>UT Study OS</p>
          <p className='truncate text-xs text-slate-500'>{semesterLabel}</p>
        </div>
      </div>

      <nav aria-label='Navigasi utama' className='flex-1 space-y-1'>
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
                active
                  ? 'bg-navy text-white dark:bg-blue-600'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon size={18} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <button
        type='button'
        onClick={logout}
        className='flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
      >
        <LogOut size={18} aria-hidden />
        Keluar
      </button>
    </aside>
  );
}
