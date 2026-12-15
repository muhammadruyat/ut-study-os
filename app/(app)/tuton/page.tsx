import { redirect } from 'next/navigation';
import TutonMatrix from '@/components/tuton-matrix';
import { createClient } from '@/utils/supabase/server';
import { getActiveSemester, getCoursesWithSessions } from '@/lib/data';

export const runtime = 'edge';
export const metadata = { title: 'Matriks Tuton | UT Study OS' };

export default async function TutonPage() {
  const supabase = await createClient();
  const semester = await getActiveSemester(supabase);
  if (!semester) redirect('/onboarding');
  const { courses, sessions } = await getCoursesWithSessions(supabase, semester.id);

  return (
    <div className='space-y-3'>
      <div>
        <h1 className='text-2xl font-bold'>Matriks Tuton</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Centang kehadiran, diskusi, dan tugas wajib (Sesi 3, 5, 7). Perubahan tersimpan otomatis.
        </p>
      </div>
      <TutonMatrix courses={courses} sessions={sessions} />
    </div>
  );
}
