'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { getActiveSemester } from '@/lib/data';

export type CourseFormState = { error: string | null; ok: boolean };

function refresh() {
  ['/tuton', '/tuton/matkul', '/tuton/simulator', '/dashboard'].forEach((p) => revalidatePath(p));
}

export async function saveCourse(_prev: CourseFormState, formData: FormData): Promise<CourseFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi berakhir. Silakan masuk lagi.', ok: false };

  const id = String(formData.get('id') ?? '').trim();
  const code = String(formData.get('course_code') ?? '').trim().toUpperCase();
  const name = String(formData.get('course_name') ?? '').trim();
  const sks = Number(formData.get('sks'));
  const questions = Number(formData.get('total_uas_questions'));
  const pages = Number(formData.get('total_bmp_pages'));
  const targetGrade = String(formData.get('target_grade') ?? 'A');
  const hasPracticum = formData.get('has_practicum') === 'on';

  if (!code || !name) return { error: 'Kode dan nama mata kuliah wajib diisi.', ok: false };
  if (!Number.isInteger(sks) || sks < 1 || sks > 6) return { error: 'SKS harus 1 sampai 6.', ok: false };
  if (!Number.isInteger(questions) || questions < 1 || questions > 200)
    return { error: 'Jumlah soal UAS harus 1 sampai 200.', ok: false };
  if (!Number.isInteger(pages) || pages < 1) return { error: 'Total halaman BMP harus lebih dari 0.', ok: false };
  if (!['A', 'B', 'C'].includes(targetGrade)) return { error: 'Target nilai tidak valid.', ok: false };

  const fields = {
    course_code: code,
    course_name: name,
    sks,
    has_practicum: hasPracticum,
    total_uas_questions: questions,
    total_bmp_pages: pages,
    target_grade: targetGrade,
  };

  if (id) {
    const { error } = await supabase.from('courses').update(fields).eq('id', id).eq('user_id', user.id);
    if (error) return { error: 'Gagal memperbarui: ' + error.message, ok: false };
  } else {
    const semester = await getActiveSemester(supabase);
    if (!semester) return { error: 'Semester aktif tidak ditemukan.', ok: false };
    const { error } = await supabase
      .from('courses')
      .insert({ ...fields, user_id: user.id, semester_id: semester.id });
    if (error) return { error: 'Gagal menyimpan: ' + error.message, ok: false };
  }

  refresh();
  return { error: null, ok: true };
}

export async function deleteCourse(id: string): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi berakhir. Silakan masuk lagi.' };

  const { error } = await supabase.from('courses').delete().eq('id', id).eq('user_id', user.id);
  if (error) return { error: 'Gagal menghapus: ' + error.message };

  refresh();
  return { error: null };
}
