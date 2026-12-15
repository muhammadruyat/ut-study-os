'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GraduationCap, LogOut, ShieldCheck } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

export default function MobileHeader({
  semesterLabel,
  isAdmin = false,
}: {
  semesterLabel: string;
  isAdmin?: boolean;
}) {
  const router = useRouter();

  async function logout() {
    const supabase = await createClient();
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <header className='sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-1.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:hidden'>
      <div className='flex min-w-0 items-center gap-2'>
        <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-white'>
          <GraduationCap size={18} aria-hidden />
        </span>
        <p className='truncate text-sm font-semibold'>{semesterLabel}</p>
      </div>
      <div className='flex items-center'>
        {isAdmin && (
          <Link
            href='/admin'
            aria-label='Admin'
            className='flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          >
            <ShieldCheck size={18} aria-hidden />
          </Link>
        )}
        <button
          type='button'
          onClick={logout}
          aria-label='Keluar'
          className='flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
        >
          <LogOut size={18} aria-hidden />
        </button>
      </div>
    </header>
  );
}
