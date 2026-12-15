import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import ModuleVault from '@/components/module-vault';
import { createClient } from '@/utils/supabase/server';
import type { ModuleNote } from '@/lib/types';

export const runtime = 'edge';
export const metadata = { title: 'Catatan Modul | UT Study OS' };

export default async function CourseNotesPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const supabase = await createClient();

  const { data: course } = await supabase
    .from('courses')
    .select('id, course_code, course_name')
    .eq('id', courseId)
    .maybeSingle();
  if (!course) notFound();

  const { data: notes } = await supabase
    .from('module_notes')
    .select('id, course_id, module_number, module_title, is_read, summary_notes, flashcard_question, flashcard_answer')
    .eq('course_id', courseId)
    .order('module_number');

  return (
    <div className='space-y-3'>
      <Link
        href='/modul'
        className='inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-navy dark:text-blue-300'
      >
        <ChevronLeft size={18} aria-hidden /> Kembali ke pacer
      </Link>
      <div>
        <h1 className='break-words text-2xl font-bold'>{course.course_name}</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>{course.course_code} · Catatan dan flashcard Modul 1 sampai 9</p>
      </div>
      <ModuleVault initial={(notes ?? []) as ModuleNote[]} />
    </div>
  );
}
