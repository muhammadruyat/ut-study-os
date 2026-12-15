'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';

function fail(message: string): never {
  redirect(`/onboarding?error=${encodeURIComponent(message)}`);
}

export async function createSemester(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const semesterNumber = Number(formData.get('semester_number'));
  const academicYear = String(formData.get('academic_year') ?? '').trim();
  const uasStart = String(formData.get('uas_start_date') ?? '').trim();
  const tuition = Number(formData.get('tuition_target_amount') || 0);

  if (!Number.isInteger(semesterNumber) || semesterNumber < 1 || semesterNumber > 14) {
    fail('Nomor semester harus berupa angka 1 sampai 14.');
  }
  if (!academicYear) fail('Tahun akademik wajib diisi.');
  if (!Number.isFinite(tuition) || tuition < 0) fail('Target dana kuliah tidak valid.');

  const { error: deactivateError } = await supabase
    .from('semesters')
    .update({ is_active: false })
    .eq('user_id', user.id)
    .eq('is_active', true);
  if (deactivateError) fail('Gagal memperbarui semester sebelumnya: ' + deactivateError.message);

  const { error } = await supabase.from('semesters').insert({
    user_id: user.id,
    semester_number: semesterNumber,
    academic_year: academicYear,
    uas_start_date: uasStart || null,
    tuition_target_amount: tuition,
    is_active: true,
  });
  if (error) fail('Gagal menyimpan semester: ' + error.message);

  redirect('/dashboard');
}
