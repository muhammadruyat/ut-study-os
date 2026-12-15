import { CalendarClock, CheckCircle2, Circle } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import { daysUntil, formatDateId } from '@/lib/date';

export const runtime = 'edge';
export const metadata = { title: 'Command Center | UT Study OS' };

type Step = { id: string; step_order: number; title: string; is_completed: boolean };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: semester }] = await Promise.all([
    supabase.from('profiles').select('full_name').eq('id', user!.id).maybeSingle(),
    supabase
      .from('semesters')
      .select('id, semester_number, academic_year, uas_start_date')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const { data: stepsData } = semester
    ? await supabase
        .from('admin_checklists')
        .select('id, step_order, title, is_completed')
        .eq('semester_id', semester.id)
        .order('step_order')
    : { data: null };

  const steps = (stepsData ?? []) as Step[];
  const done = steps.filter((s) => s.is_completed).length;
  const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;
  const daysLeft = daysUntil(semester?.uas_start_date);
  const firstName = profile?.full_name?.split(' ')[0];

  return (
    <div className='space-y-4'>
      <div>
        <h1 className='text-2xl font-bold'>Halo{firstName ? `, ${firstName}` : ''}</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Semester {semester?.semester_number} · {semester?.academic_year}
        </p>
      </div>

      <section className='card' aria-labelledby='uas-heading'>
        <h2 id='uas-heading' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400'>
          <CalendarClock size={16} aria-hidden /> Hitung mundur UAS
        </h2>
        {daysLeft === null ? (
          <p className='text-sm text-slate-600 dark:text-slate-400'>
            Tanggal mulai UAS belum diisi untuk semester ini.
          </p>
        ) : daysLeft > 0 ? (
          <p>
            <span className='text-4xl font-extrabold text-navy dark:text-blue-300'>{daysLeft}</span>{' '}
            <span className='text-sm text-slate-600 dark:text-slate-400'>
              hari lagi · mulai {formatDateId(semester?.uas_start_date)}
            </span>
          </p>
        ) : (
          <p className='text-sm font-semibold text-status'>
            UAS sudah dimulai pada {formatDateId(semester?.uas_start_date)}.
          </p>
        )}
      </section>

      <section className='card' aria-labelledby='admin-heading'>
        <div className='mb-3 flex items-center justify-between'>
          <h2 id='admin-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>
            Administrasi semester
          </h2>
          <span className='text-sm font-bold text-status'>{done}/{steps.length}</span>
        </div>
        <div
          className='mb-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800'
          role='progressbar'
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label='Progres administrasi semester'
        >
          <div className='h-full rounded-full bg-navy dark:bg-blue-500' style={{ width: `${percent}%` }} />
        </div>
        <ul className='space-y-2'>
          {steps.map((s) => (
            <li key={s.id} className='flex items-start gap-2 text-sm'>
              {s.is_completed ? (
                <CheckCircle2 size={18} className='mt-0.5 shrink-0 text-emerald-600' aria-label='Selesai' />
              ) : (
                <Circle size={18} className='mt-0.5 shrink-0 text-slate-400' aria-label='Belum selesai' />
              )}
              <span className={s.is_completed ? 'text-slate-500 line-through' : ''}>{s.title}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
