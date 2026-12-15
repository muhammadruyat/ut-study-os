import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Circle,
  ClipboardList,
  Hourglass,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import { getActiveSemester, getCoursesWithSessions } from '@/lib/data';
import { daysUntil, formatDateId, formatMinutes, todayWib, toMinutes } from '@/lib/date';
import { computePace, defaultTargetDate } from '@/lib/pacer';

export const runtime = 'edge';
export const metadata = { title: 'Command Center | UT Study OS' };

type Step = { id: string; step_order: number; title: string; is_completed: boolean };
type Tone = 'urgent' | 'warn' | 'info';
type RadarItem = { key: string; tone: Tone; title: string; detail: string; href: string };

const ASSIGNMENT_SESSIONS = [3, 5, 7];
const TONE_ORDER: Record<Tone, number> = { urgent: 0, warn: 1, info: 2 };
const TONE_STYLE: Record<Tone, string> = {
  urgent: 'border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40',
  warn: 'border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40',
  info: 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const semester = await getActiveSemester(supabase);
  if (!semester) redirect('/onboarding');

  const today = todayWib();
  const [{ data: profile }, { courses, sessions }, { data: stepsData }, { data: blockData }] = await Promise.all([
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    getCoursesWithSessions(supabase, semester.id),
    supabase
      .from('admin_checklists')
      .select('id, step_order, title, is_completed')
      .eq('semester_id', semester.id)
      .order('step_order'),
    supabase.from('daily_blocks').select('start_time, end_time, category, is_done').eq('block_date', today),
  ]);

  const steps = (stepsData ?? []) as Step[];
  const stepsDone = steps.filter((s) => s.is_completed).length;
  const stepPercent = steps.length ? Math.round((stepsDone / steps.length) * 100) : 0;
  const nextStep = steps.find((s) => !s.is_completed);
  const daysToUas = daysUntil(semester.uas_start_date);
  const firstName = profile?.full_name?.split(' ')[0];
  const courseName = new Map(courses.map((c) => [c.id, c.course_name]));

  // Tugas wajib yang belum selesai
  const pendingAssignments = sessions
    .filter((s) => s.has_assignment && !s.assignment_done)
    .map((s) => ({ ...s, days: daysUntil(s.due_date) }));
  const dated = pendingAssignments
    .filter((s): s is typeof s & { days: number } => s.days !== null)
    .sort((a, b) => a.days - b.days);
  const nearest = dated.find((s) => s.days >= 0) ?? dated[0] ?? null;

  const radar: RadarItem[] = [];
  dated.forEach((s) => {
    if (s.days > 7) return;
    const n = ASSIGNMENT_SESSIONS.indexOf(s.session_number) + 1;
    const name = `Tugas ${n} · ${courseName.get(s.course_id) ?? ''}`;
    if (s.days < 0) {
      radar.push({ key: `a-${s.id}`, tone: 'urgent', title: name, detail: `Terlambat ${Math.abs(s.days)} hari, segera kumpulkan.`, href: '/tuton' });
    } else {
      radar.push({
        key: `a-${s.id}`,
        tone: s.days <= 2 ? 'urgent' : 'warn',
        title: name,
        detail: s.days === 0 ? 'Jatuh tempo hari ini.' : `Jatuh tempo ${s.days} hari lagi (${formatDateId(s.due_date)}).`,
        href: '/tuton',
      });
    }
  });

  courses.forEach((c) => {
    const rows = sessions.filter((s) => s.course_id === c.id).sort((a, b) => a.session_number - b.session_number);
    const next = rows.find((s) => !s.attendance_done || !s.discussion_done);
    if (!next) return;
    const missing = [!next.attendance_done && 'kehadiran dan baca materi', !next.discussion_done && 'diskusi']
      .filter(Boolean)
      .join(' serta ');
    radar.push({
      key: `s-${c.id}`,
      tone: 'info',
      title: `${c.course_name} · Sesi ${next.session_number}`,
      detail: `Belum lengkap: ${missing}.`,
      href: '/tuton',
    });
  });

  if (daysToUas !== null && daysToUas > 0 && daysToUas <= 14) {
    radar.push({ key: 'uas', tone: 'urgent', title: 'Masa tenang menuju UAS', detail: `UAS dimulai ${daysToUas} hari lagi. Fokus mengulang catatan dan flashcard.`, href: '/modul' });
  }
  if (nextStep) {
    radar.push({ key: 'admin', tone: 'warn', title: 'Administrasi semester', detail: `Berikutnya: ${nextStep.title}.`, href: '/kurikulum' });
  }
  radar.sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);

  // Target baca harian
  const defaultTarget = defaultTargetDate(semester.uas_start_date);
  const pacing = courses
    .map((c) => ({
      id: c.id,
      name: c.course_name,
      pace: computePace(c.total_bmp_pages, c.pages_read, c.target_finish_date ?? defaultTarget),
    }))
    .filter((p) => !p.pace.done);
  const pagesToday = pacing.reduce((sum, p) => sum + (p.pace.perDay ?? 0), 0);
  const hasTarget = pacing.some((p) => p.pace.perDay !== null);

  // Time-blocking hari ini
  const blocks = (blockData ?? []) as { start_time: string; end_time: string; category: string; is_done: boolean }[];
  const minutes = (cat: string, onlyDone: boolean) =>
    blocks
      .filter((b) => b.category === cat && (!onlyDone || b.is_done))
      .reduce((sum, b) => sum + Math.max(0, toMinutes(b.end_time) - toMinutes(b.start_time)), 0);
  const studyPlanned = minutes('ut_study', false);
  const studyDone = minutes('ut_study', true);
  const bizPlanned = minutes('business_work', false);
  const bizDone = minutes('business_work', true);

  return (
    <div className='space-y-4'>
      <div>
        <h1 className='text-2xl font-bold'>Halo{firstName ? `, ${firstName}` : ''}</h1>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Semester {semester.semester_number} · {semester.academic_year}
        </p>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <section className='card' aria-labelledby='uas-heading'>
          <h2 id='uas-heading' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400'>
            <CalendarClock size={16} aria-hidden /> Hitung mundur UAS
          </h2>
          {daysToUas === null ? (
            <p className='text-sm text-slate-600 dark:text-slate-400'>
              Tanggal mulai UAS belum diisi.{' '}
              <Link href='/kurikulum' className='font-semibold text-navy underline dark:text-blue-300'>Isi sekarang</Link>
            </p>
          ) : daysToUas > 0 ? (
            <p>
              <span className='text-4xl font-extrabold text-navy dark:text-blue-300'>{daysToUas}</span>{' '}
              <span className='text-sm text-slate-600 dark:text-slate-400'>hari lagi · {formatDateId(semester.uas_start_date)}</span>
            </p>
          ) : (
            <p className='text-sm font-semibold text-status'>UAS sudah dimulai pada {formatDateId(semester.uas_start_date)}.</p>
          )}
        </section>

        <section className='card' aria-labelledby='due-heading'>
          <h2 id='due-heading' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400'>
            <Hourglass size={16} aria-hidden /> Tenggat tugas terdekat
          </h2>
          {nearest ? (
            <>
              <p>
                {nearest.days < 0 ? (
                  <span className='text-2xl font-extrabold text-status'>Terlambat {Math.abs(nearest.days)} hari</span>
                ) : (
                  <>
                    <span className='text-4xl font-extrabold text-status'>{nearest.days}</span>{' '}
                    <span className='text-sm text-slate-600 dark:text-slate-400'>hari lagi</span>
                  </>
                )}
              </p>
              <p className='mt-1 break-words text-sm text-slate-600 dark:text-slate-400'>
                Tugas {ASSIGNMENT_SESSIONS.indexOf(nearest.session_number) + 1} · {courseName.get(nearest.course_id)} · {formatDateId(nearest.due_date)}
              </p>
            </>
          ) : (
            <p className='text-sm text-slate-600 dark:text-slate-400'>
              {pendingAssignments.length > 0
                ? 'Isi tanggal tenggat tugas pada Matriks Tuton agar hitung mundur aktif.'
                : 'Tidak ada tugas wajib yang tertunda.'}
            </p>
          )}
        </section>
      </div>

      <section className='card space-y-3' aria-labelledby='radar-heading'>
        <h2 id='radar-heading' className='flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400'>
          <ClipboardList size={16} aria-hidden /> Radar minggu ini
        </h2>
        {radar.length === 0 ? (
          <p className='flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400'>
            <CheckCircle2 size={18} aria-hidden /> Tidak ada tindakan mendesak. Pertahankan ritme.
          </p>
        ) : (
          <ul className='space-y-2'>
            {radar.slice(0, 8).map((r) => (
              <li key={r.key}>
                <Link href={r.href} className={`flex min-h-12 items-start gap-3 rounded-lg border p-3 ${TONE_STYLE[r.tone]}`}>
                  {r.tone === 'info' ? (
                    <ArrowRight size={18} className='mt-0.5 shrink-0 text-slate-500' aria-hidden />
                  ) : (
                    <AlertTriangle size={18} className={`mt-0.5 shrink-0 ${r.tone === 'urgent' ? 'text-red-600' : 'text-status'}`} aria-hidden />
                  )}
                  <span className='min-w-0'>
                    <span className='block break-words text-sm font-semibold'>{r.title}</span>
                    <span className='block break-words text-xs text-slate-600 dark:text-slate-400'>{r.detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className='card space-y-4' aria-labelledby='daily-heading'>
        <h2 id='daily-heading' className='flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400'>
          <BookOpenCheck size={16} aria-hidden /> Target harian terpadu
        </h2>
        <div>
          {hasTarget ? (
            <p>
              <span className='text-4xl font-extrabold text-status'>{pagesToday}</span>{' '}
              <span className='text-sm text-slate-600 dark:text-slate-400'>halaman BMP hari ini</span>
            </p>
          ) : pacing.length === 0 && courses.length > 0 ? (
            <p className='text-sm text-emerald-700 dark:text-emerald-400'>Seluruh halaman BMP sudah dibaca.</p>
          ) : (
            <p className='text-sm text-slate-600 dark:text-slate-400'>
              Tambahkan mata kuliah dan isi tanggal UAS untuk menghitung target baca harian.
            </p>
          )}
          {hasTarget && (
            <ul className='mt-2 space-y-1 text-sm'>
              {pacing.map((p) => (
                <li key={p.id} className='flex justify-between gap-2'>
                  <span className='min-w-0 break-words'>{p.name}</span>
                  <span className='shrink-0 font-semibold'>{p.pace.perDay === null ? '-' : `${p.pace.perDay} hal.`}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href='/modul' className='mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-navy dark:text-blue-300'>
            Buka pacer BMP
          </Link>
        </div>

        <div className='border-t border-slate-200 pt-3 dark:border-slate-800'>
          <p className='mb-2 text-sm font-semibold'>Time-blocking hari ini</p>
          {blocks.length === 0 ? (
            <p className='text-sm text-slate-600 dark:text-slate-400'>Belum ada blok waktu hari ini.</p>
          ) : (
            <dl className='grid grid-cols-2 gap-2 text-center'>
              <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
                <dt className='text-xs text-slate-600 dark:text-slate-400'>Bisnis / Kerja</dt>
                <dd className='text-sm font-bold'>{formatMinutes(bizDone)} / {formatMinutes(bizPlanned)}</dd>
              </div>
              <div className='rounded-lg bg-amber-100 p-2 dark:bg-amber-900/40'>
                <dt className='text-xs text-amber-900 dark:text-amber-200'>Study sprint</dt>
                <dd className='text-sm font-bold text-amber-900 dark:text-amber-200'>{formatMinutes(studyDone)} / {formatMinutes(studyPlanned)}</dd>
              </div>
            </dl>
          )}
          <Link href='/waktu-dana' className='mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-navy dark:text-blue-300'>
            Atur jadwal hari ini
          </Link>
        </div>
      </section>

      <section className='card' aria-labelledby='admin-heading'>
        <div className='mb-3 flex items-center justify-between'>
          <h2 id='admin-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>Administrasi semester</h2>
          <span className='text-sm font-bold text-status'>{stepsDone}/{steps.length}</span>
        </div>
        <div
          className='mb-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800'
          role='progressbar'
          aria-valuenow={stepPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label='Progres administrasi semester'
        >
          <div className='h-full rounded-full bg-navy dark:bg-blue-500' style={{ width: `${stepPercent}%` }} />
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
        <Link href='/kurikulum' className='mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-navy dark:text-blue-300'>
          Kelola checklist
        </Link>
      </section>
    </div>
  );
}
