import { redirect } from 'next/navigation';
import CashflowTracker from '@/components/cashflow-tracker';
import { createClient } from '@/utils/supabase/server';
import { getActiveSemester } from '@/lib/data';
import type { Cashflow } from '@/lib/types';

export const runtime = 'edge';
export const metadata = { title: 'Dana Kuliah | UT Study OS' };

export default async function DanaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const semester = await getActiveSemester(supabase);
  if (!semester) redirect('/onboarding');

  const [{ data: sem }, { data: rows }] = await Promise.all([
    supabase.from('semesters').select('tuition_target_amount').eq('id', semester.id).maybeSingle(),
    supabase
      .from('tuition_cashflows')
      .select('id, transaction_type, category, amount, notes, transaction_date')
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(300),
  ]);

  const items: Cashflow[] = (rows ?? []).map((r) => ({
    id: r.id,
    transaction_type: r.transaction_type,
    category: r.category,
    amount: Number(r.amount),
    notes: r.notes,
    transaction_date: r.transaction_date,
  }));

  return (
    <div className='space-y-3'>
      <div>
        <h1 className='text-2xl font-bold'>Dana Kuliah</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Tabungan SPP, buku cetak, dan biaya ujian, terpisah dari kas usaha.
        </p>
      </div>
      <CashflowTracker
        userId={user.id}
        semesterId={semester.id}
        semesterLabel={`Semester ${semester.semester_number}`}
        target={Number(sem?.tuition_target_amount ?? 0)}
        initial={items}
      />
    </div>
  );
}
