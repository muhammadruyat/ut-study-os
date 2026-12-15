'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/tuton', label: 'Matriks' },
  { href: '/tuton/simulator', label: 'Simulator Nilai' },
  { href: '/tuton/matkul', label: 'Mata Kuliah' },
];

export default function TutonTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label='Bagian Tuton' className='-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0'>
      <ul className='flex min-w-max gap-2'>
        {TABS.map((t) => {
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
