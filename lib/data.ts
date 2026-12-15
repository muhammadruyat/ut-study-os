import type { SupabaseClient } from '@supabase/supabase-js';
import type { ActiveSemester, Course, TutonSession } from './types';

const COURSE_COLS =
  'id, course_code, course_name, sks, has_practicum, total_bmp_pages, pages_read, target_finish_date, total_uas_questions, target_grade, status';
const SESSION_COLS =
  'id, course_id, session_number, attendance_done, discussion_done, discussion_score, has_assignment, assignment_done, assignment_score, due_date';

export async function getActiveSemester(supabase: SupabaseClient): Promise<ActiveSemester | null> {
  const { data } = await supabase
    .from('semesters')
    .select('id, semester_number, academic_year, uas_start_date')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as ActiveSemester | null) ?? null;
}

export async function getCourses(supabase: SupabaseClient, semesterId: string): Promise<Course[]> {
  const { data } = await supabase
    .from('courses')
    .select(COURSE_COLS)
    .eq('semester_id', semesterId)
    .order('course_code');
  return ((data ?? []) as Course[]).map((c) => ({ ...c, pages_read: Number(c.pages_read ?? 0) }));
}

export async function getCoursesWithSessions(supabase: SupabaseClient, semesterId: string) {
  const courses = await getCourses(supabase, semesterId);
  const ids = courses.map((c) => c.id);

  let sessions: TutonSession[] = [];
  if (ids.length > 0) {
    const { data: sessionRows } = await supabase
      .from('tuton_sessions')
      .select(SESSION_COLS)
      .in('course_id', ids)
      .order('session_number');
    sessions = (sessionRows ?? []).map((s) => ({
      ...(s as TutonSession),
      discussion_score: Number(s.discussion_score ?? 0),
      assignment_score: Number(s.assignment_score ?? 0),
    }));
  }

  return { courses, sessions };
}
