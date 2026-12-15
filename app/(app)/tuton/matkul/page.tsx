import { redirect } from 'next/navigation';
import CourseManager from '@/components/course-manager';
import { createClient } from '@/utils/supabase/server';
import { getActiveSemester, getCoursesWithSessions } from '@/lib/data';

export const runtime = 'edge';
export const metadata = { title: 'Mata Kuliah | UT Study OS' };

export default async function MatkulPage() {
  const supabase = await createClient();
  const semester = await getActiveSemester(supabase);
  if (!semester) redirect('/onboarding');
  const { courses } = await getCoursesWithSessions(supabase, semester.id);

  return (
    <div className='space-y-3'>
      <div>
        <h1 className='text-2xl font-bold'>Mata Kuliah</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Setiap mata kuliah otomatis mendapat 8 sesi Tuton dan 9 modul.
        </p>
      </div>
      <CourseManager courses={courses} />
    </div>
  );
}
