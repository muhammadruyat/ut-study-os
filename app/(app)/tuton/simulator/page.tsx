import { redirect } from 'next/navigation';
import GradeSimulator from '@/components/grade-simulator';
import { createClient } from '@/utils/supabase/server';
import { getActiveSemester, getCoursesWithSessions } from '@/lib/data';

export const runtime = 'edge';
export const metadata = { title: 'Simulator Nilai | UT Study OS' };

export default async function SimulatorPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const semester = await getActiveSemester(supabase);
  if (!semester) redirect('/onboarding');

  const [{ courses, sessions }, { data: profile }] = await Promise.all([
    getCoursesWithSessions(supabase, semester.id),
    supabase.from('profiles').select('major').eq('id', user.id).maybeSingle(),
  ]);

  const items = courses.map((course) => ({
    course,
    sessions: sessions.filter((s) => s.course_id === course.id),
  }));

  return (
    <div className='space-y-3'>
      <div>
        <h1 className='text-2xl font-bold'>Simulator Nilai Akhir</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Proyeksi nilai Tuton dan syarat UAS berdasarkan data matriks Anda.
        </p>
      </div>
      <GradeSimulator items={items} major={profile?.major ?? ''} />
    </div>
  );
}
