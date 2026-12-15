'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getAdminContext } from '@/utils/admin';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function updateSemester(formData: FormData) {
  const { supabase, user, isAdmin } = await getAdminContext();
  if (!user || !isAdmin) redirect('/dashboard');

  const id = String(formData.get('id') ?? '');
  const academicYear = String(formData.get('academic_year') ?? '').trim();
  const uas = String(formData.get('uas_start_date') ?? '').trim();
  const target = Number(formData.get('tuition_target_amount') ?? 0);

  if (!id || !academicYear || !Number.isFinite(target) || target < 0 || (uas && !DATE_RE.test(uas))) {
    redirect('/admin?msg=invalid');
  }

  const { error } = await supabase
    .from('semesters')
    .update({
      academic_year: academicYear,
      uas_start_date: uas || null,
      tuition_target_amount: target,
    })
    .eq('id', id)
    .eq('user_id', user.id);

  revalidatePath('/admin');
  revalidatePath('/dashboard');
  redirect(error ? '/admin?msg=error' : '/admin?msg=saved');
}

export async function setActiveSemester(formData: FormData) {
  const { supabase, user, isAdmin } = await getAdminContext();
  if (!user || !isAdmin) redirect('/dashboard');

  const id = String(formData.get('id') ?? '');
  if (!id) redirect('/admin?msg=invalid');

  // Aktifkan target dulu, baru matikan yang lain: tidak pernah ada kondisi tanpa semester aktif.
  const on = await supabase.from('semesters').update({ is_active: true }).eq('id', id).eq('user_id', user.id);
  if (on.error) redirect('/admin?msg=error');
  const off = await supabase
    .from('semesters')
    .update({ is_active: false })
    .eq('user_id', user.id)
    .neq('id', id);

  revalidatePath('/', 'layout');
  redirect(off.error ? '/admin?msg=error' : '/admin?msg=activated');
}
