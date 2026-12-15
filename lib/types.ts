export type Course = {
  id: string;
  course_code: string;
  course_name: string;
  sks: number;
  has_practicum: boolean;
  total_bmp_pages: number;
  pages_read: number;
  target_finish_date: string | null;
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

export type ModuleNote = {
  id: string;
  course_id: string;
  module_number: number;
  module_title: string | null;
  is_read: boolean;
  summary_notes: string | null;
  flashcard_question: string | null;
  flashcard_answer: string | null;
};

export type AdminStep = {
  id: string;
  step_order: number;
  title: string;
  is_completed: boolean;
  completed_at: string | null;
};

export type BlockCategory = 'business_work' | 'ut_study' | 'personal';

export type DailyBlock = {
  id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  category: BlockCategory;
  task_title: string;
  is_done: boolean;
};

export type CashflowType = 'saving_in' | 'expense_out';

export type Cashflow = {
  id: string;
  transaction_type: CashflowType;
  category: string;
  amount: number;
  notes: string | null;
  transaction_date: string;
};

export type CourseResult = {
  id: string;
  course_code: string;
  course_name: string;
  sks: number;
  status: 'ongoing' | 'passed' | 'retake';
  final_grade: string | null;
  grade_point: number | null;
  target_grade: string;
  semesterLabel: string;
};
