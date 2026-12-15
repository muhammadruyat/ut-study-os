'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type TabItem = { href: string; label: string };

export default function SectionTabs({ label, tabs }: { label: string; tabs: TabItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className='-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0'>
      <ul className='flex min-w-max gap-2'>
        {tabs.map((t) => {
          const active = pathname === t.href;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition ${
                  active
                    ? 'bg-navy text-white dark:bg-blue-600'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
