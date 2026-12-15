import { redirect } from 'next/navigation';
import { CalendarPlus } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import { createSemester } from './actions';

export const runtime = 'edge';
export const metadata = { title: 'Semester Aktif | UT Study OS' };

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { error } = await searchParams;

  return (
    <main className='flex min-h-dvh items-center justify-center px-4 py-8'>
      <div className='w-full max-w-md'>
        <div className='mb-6 flex flex-col items-center text-center'>
          <span className='mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-white'>
            <CalendarPlus size={26} aria-hidden />
          </span>
          <h1 className='text-xl font-bold'>Buat semester aktif</h1>
          <p className='mt-1 text-sm text-slate-600 dark:text-slate-400'>
            Checklist 6 langkah administrasi akan dibuat otomatis untuk semester ini.
          </p>
        </div>

        <form action={createSemester} className='card space-y-4'>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div>
              <label htmlFor='semester_number' className='label'>Semester ke-</label>
              <input id='semester_number' name='semester_number' type='number' inputMode='numeric' min={1} max={14} defaultValue={1} required className='input' />
            </div>
            <div>
              <label htmlFor='academic_year' className='label'>Tahun akademik</label>
              <input id='academic_year' name='academic_year' type='text' placeholder='2026/2027 Ganjil' required className='input' />
            </div>
          </div>
          <div>
            <label htmlFor='uas_start_date' className='label'>Tanggal mulai UAS</label>
            <input id='uas_start_date' name='uas_start_date' type='date' className='input' />
            <p className='mt-1 text-xs text-slate-500'>Boleh dikosongkan dulu, bisa diisi nanti.</p>
          </div>
          <div>
            <label htmlFor='tuition_target_amount' className='label'>Target dana kuliah semester ini (Rp)</label>
            <input id='tuition_target_amount' name='tuition_target_amount' type='number' inputMode='numeric' min={0} step={1000} defaultValue={0} className='input' />
          </div>

          {error && (
            <p role='alert' className='rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300'>
              {error}
            </p>
          )}

          <button type='submit' className='btn-primary'>Simpan &amp; masuk ke Command Center</button>
        </form>
      </div>
    </main>
  );
}
