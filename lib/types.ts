export type Course = {
  id: string;
  course_code: string;
  course_name: string;
  sks: number;
  has_practicum: boolean;
  total_bmp_pages: number;
  total_uas_questions: number;
  target_grade: string;
  status: string;
};

export type TutonSession = {
  id: string;
  course_id: string;
  session_number: number;
  attendance_done: boolean;
  discussion_done: boolean;
  discussion_score: number;
  has_assignment: boolean;
  assignment_done: boolean;
  assignment_score: number;
  due_date: string | null;
};

export type ActiveSemester = {
  id: string;
  semester_number: number;
  academic_year: string;
  uas_start_date: string | null;
};
