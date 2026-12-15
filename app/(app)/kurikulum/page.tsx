import { redirect } from 'next/navigation';
import CurriculumTracker from '@/components/curriculum-tracker';
import AdminChecklist from '@/components/admin-checklist';
import SemesterSettings from '@/components/semester-settings';
import { createClient } from '@/utils/supabase/server';
import { getActiveSemester } from '@/lib/data';
import type { AdminStep, CourseResult } from '@/lib/types';

export const runtime = 'edge';
export const metadata = { title: 'Kurikulum dan Administrasi | UT Study OS' };

export default async function KurikulumPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const semester = await getActiveSemester(supabase);
  if (!semester) redirect('/onboarding');

  const [{ data: profile }, { data: courseRows }, { data: semesterRows }, { data: stepRows }] = await Promise.all([
    supabase.from('profiles').select('target_total_sks, target_gpa').eq('id', user.id).maybeSingle(),
    supabase
      .from('courses')
      .select('id, course_code, course_name, sks, status, final_grade, grade_point, target_grade, semester_id')
      .order('created_at'),
    supabase.from('semesters').select('id, semester_number, academic_year'),
    supabase
      .from('admin_checklists')
      .select('id, step_order, title, is_completed, completed_at')
      .eq('semester_id', semester.id)
      .order('step_order'),
  ]);

  const labels = new Map<string, string>(
    (semesterRows ?? []).map((s) => [s.id as string, `Semester ${s.semester_number} (${s.academic_year})`])
  );

  const courses: CourseResult[] = (courseRows ?? []).map((c) => ({
    id: c.id,
    course_code: c.course_code,
    course_name: c.course_name,
    sks: c.sks,
    status: c.status as CourseResult['status'],
    final_grade: c.final_grade,
    grade_point: c.grade_point === null || c.grade_point === undefined ? null : Number(c.grade_point),
    target_grade: c.target_grade ?? 'A',
    semesterLabel: labels.get(c.semester_id) ?? '-',
  }));

  return (
    <div className='space-y-4'>
      <div>
        <h1 className='text-2xl font-bold'>Peta Kurikulum 144 SKS</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Pantau SKS lulus, IPK kumulatif, dan checklist administrasi semester.
        </p>
      </div>
      <CurriculumTracker
        profileId={user.id}
        targetSks={profile?.target_total_sks ?? 144}
        targetGpa={Number(profile?.target_gpa ?? 3.5)}
        courses={courses}
      />
      <AdminChecklist initial={(stepRows ?? []) as AdminStep[]} />
      <SemesterSettings
        semesterId={semester.id}
        label={`Semester ${semester.semester_number} · ${semester.academic_year}`}
        uasStart={semester.uas_start_date}
      />
    </div>
  );
}
