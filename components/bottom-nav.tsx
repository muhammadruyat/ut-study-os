'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_ITEMS } from '@/lib/nav';

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label='Navigasi utama'
      className='fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-800 dark:bg-slate-900 md:hidden'
    >
      <ul className='grid grid-cols-5'>
        {NAV_ITEMS.map(({ href, short, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? 'text-navy dark:text-blue-300' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon size={20} aria-hidden />
                <span className='max-w-full truncate px-0.5'>{short}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
