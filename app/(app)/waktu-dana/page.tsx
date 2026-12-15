import { redirect } from 'next/navigation';
import TimeBlocker from '@/components/time-blocker';
import { createClient } from '@/utils/supabase/server';
import { todayWib } from '@/lib/date';
import type { DailyBlock } from '@/lib/types';

export const runtime = 'edge';
export const metadata = { title: 'Time-Blocking | UT Study OS' };

export default async function WaktuPage({ searchParams }: { searchParams: Promise<{ tanggal?: string }> }) {
  const { tanggal } = await searchParams;
  const today = todayWib();
  const date = tanggal && /^\d{4}-\d{2}-\d{2}$/.test(tanggal) ? tanggal : today;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data } = await supabase
    .from('daily_blocks')
    .select('id, block_date, start_time, end_time, category, task_title, is_done')
    .eq('block_date', date)
    .order('start_time');

  return (
    <div className='space-y-3'>
      <div>
        <h1 className='text-2xl font-bold'>Time-Blocking Harian</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Pisahkan blok Fokus Bisnis / Kerja, Study Sprint Kuliah, dan Istirahat / Evaluasi.
        </p>
      </div>
      <TimeBlocker key={date} userId={user.id} date={date} today={today} initial={(data ?? []) as DailyBlock[]} />
    </div>
  );
}
