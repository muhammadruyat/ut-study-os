'use client';

import { useRouter } from 'next/navigation';
import { GraduationCap, LogOut } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

export default function MobileHeader({ semesterLabel }: { semesterLabel: string }) {
  const router = useRouter();

  async function logout() {
    const supabase = await createClient();
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <header className='sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:hidden'>
      <div className='flex min-w-0 items-center gap-2'>
        <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-white'>
          <GraduationCap size={18} aria-hidden />
        </span>
        <p className='truncate text-sm font-semibold'>{semesterLabel}</p>
      </div>
      <button
        type='button'
        onClick={logout}
        aria-label='Keluar'
        className='flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
      >
        <LogOut size={18} aria-hidden />
      </button>
    </header>
  );
}
