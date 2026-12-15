import { redirect } from 'next/navigation';
import BmpPacerList, { type PacerRow } from '@/components/bmp-pacer';
import { createClient } from '@/utils/supabase/server';
import { getActiveSemester, getCourses } from '@/lib/data';
import { defaultTargetDate } from '@/lib/pacer';

export const runtime = 'edge';
export const metadata = { title: 'BMP dan Catatan | UT Study OS' };

export default async function ModulPage() {
  const supabase = await createClient();
  const semester = await getActiveSemester(supabase);
  if (!semester) redirect('/onboarding');

  const courses = await getCourses(supabase, semester.id);
  const readCount = new Map<string, number>();
  if (courses.length > 0) {
    const { data } = await supabase
      .from('module_notes')
      .select('course_id')
      .in('course_id', courses.map((c) => c.id))
      .eq('is_read', true);
    (data ?? []).forEach((n) => readCount.set(n.course_id, (readCount.get(n.course_id) ?? 0) + 1));
  }

  const rows: PacerRow[] = courses.map((c) => ({
    id: c.id,
    course_code: c.course_code,
    course_name: c.course_name,
    total_bmp_pages: c.total_bmp_pages,
    pages_read: c.pages_read,
    target_finish_date: c.target_finish_date,
    modulesRead: readCount.get(c.id) ?? 0,
  }));

  return (
    <div className='space-y-3'>
      <div>
        <h1 className='text-2xl font-bold'>BMP Reading Pacer</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Isi halaman yang sudah dibaca, target harian dihitung otomatis hingga H-14 sebelum UAS.
        </p>
      </div>
      <BmpPacerList rows={rows} defaultTarget={defaultTargetDate(semester.uas_start_date)} />
    </div>
  );
}
