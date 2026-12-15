'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { tutonBreakdown } from '@/lib/grading';
import type { Course, TutonSession } from '@/lib/types';

type Status = 'idle' | 'saving' | 'saved' | 'error';

function clampScore(raw: string): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n * 100) / 100));
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className='flex min-h-9 cursor-pointer items-center gap-2 text-xs'>
      <input
        type='checkbox'
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className='h-5 w-5 shrink-0 rounded accent-navy'
      />
      <span className='leading-tight'>{label}</span>
    </label>
  );
}

function ScoreInput({ value, label, onChange }: { value: number; label: string; onChange: (v: number) => void }) {
  return (
    <input
      type='number'
      inputMode='decimal'
      min={0}
      max={100}
      value={value}
      aria-label={label}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => onChange(clampScore(e.target.value))}
      className='h-9 w-14 shrink-0 rounded-md border border-slate-300 bg-white px-1 text-center text-sm text-slate-900 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
    />
  );
}

export default function TutonMatrix({ courses, sessions: initial }: { courses: Course[]; sessions: TutonSession[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [sessions, setSessions] = useState<TutonSession[]>(initial);
  const [status, setStatus] = useState<Status>('idle');
  const latest = useRef<TutonSession[]>(initial);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const inflight = useRef(0);

  async function flush(id: string) {
    timers.current.delete(id);
    const s = latest.current.find((x) => x.id === id);
    if (!s) return;
    inflight.current += 1;
    const { error } = await supabase
      .from('tuton_sessions')
      .update({
        attendance_done: s.attendance_done,
        discussion_done: s.discussion_done,
        discussion_score: s.discussion_score,
        assignment_done: s.assignment_done,
        assignment_score: s.assignment_score,
        due_date: s.due_date,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    inflight.current -= 1;
    if (error) setStatus('error');
    else if (inflight.current === 0 && timers.current.size === 0) setStatus('saved');
  }

  function update(id: string, patch: Partial<TutonSession>) {
    latest.current = latest.current.map((s) => (s.id === id ? { ...s, ...patch } : s));
    setSessions(latest.current);
    setStatus('saving');
    const existing = timers.current.get(id);
    if (existing) clearTimeout(existing);
    timers.current.set(id, setTimeout(() => void flush(id), 500));
  }

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((t, id) => {
        clearTimeout(t);
        void flush(id);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (status !== 'saved') return;
    const t = setTimeout(() => setStatus('idle'), 2000);
    return () => clearTimeout(t);
  }, [status]);

  if (courses.length === 0) {
    return (
      <div className='card text-center'>
        <p className='font-semibold'>Belum ada mata kuliah di semester ini.</p>
        <p className='mt-1 text-sm text-slate-600 dark:text-slate-400'>
          Tambahkan mata kuliah, lalu 8 sesi Tuton dibuat otomatis.
        </p>
        <Link href='/tuton/matkul' className='btn-primary mx-auto mt-4 max-w-xs'>
          Tambah mata kuliah
        </Link>
      </div>
    );
  }

  return (
    <div className='space-y-4'>
      {courses.map((course) => {
        const rows = sessions.filter((s) => s.course_id === course.id);
        const b = tutonBreakdown(rows);
        return (
          <section key={course.id} className='card' aria-labelledby={`c-${course.id}`}>
            <header className='mb-3 flex flex-wrap items-start justify-between gap-2'>
              <div className='min-w-0'>
                <h2 id={`c-${course.id}`} className='text-base font-bold'>{course.course_name}</h2>
                <p className='text-xs text-slate-600 dark:text-slate-400'>
                  {course.course_code} · {course.sks} SKS
                  {course.has_practicum ? ' · Praktik' : ''}
                </p>
              </div>
              <div className='text-right'>
                <p className='text-xs text-slate-600 dark:text-slate-400'>Nilai Tuton</p>
                <p className='text-2xl font-extrabold text-navy dark:text-blue-300'>{b.total.toFixed(1)}</p>
              </div>
            </header>

            <div className='grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8'>
              {rows.map((s) => (
                <div key={s.id} className='space-y-1 rounded-lg border border-slate-200 p-2 dark:border-slate-800'>
                  <p className='text-xs font-bold text-navy dark:text-blue-300'>Sesi {s.session_number}</p>
                  <Check
                    label='Hadir & baca'
                    checked={s.attendance_done}
                    onChange={(v) => update(s.id, { attendance_done: v })}
                  />
                  <div className='flex items-center justify-between gap-1'>
                    <Check
                      label='Diskusi'
                      checked={s.discussion_done}
                      onChange={(v) => update(s.id, { discussion_done: v })}
                    />
                    <ScoreInput
                      value={s.discussion_score}
                      label={`Skor diskusi sesi ${s.session_number}`}
                      onChange={(v) =>
                        update(s.id, { discussion_score: v, discussion_done: v > 0 ? true : s.discussion_done })
                      }
                    />
                  </div>
                  {s.has_assignment && (
                    <div className='space-y-1 border-t border-dashed border-slate-300 pt-1 dark:border-slate-700'>
                      <div className='flex items-center justify-between gap-1'>
                        <Check
                          label='Tugas'
                          checked={s.assignment_done}
                          onChange={(v) => update(s.id, { assignment_done: v })}
                        />
                        <ScoreInput
                          value={s.assignment_score}
                          label={`Skor tugas sesi ${s.session_number}`}
                          onChange={(v) =>
                            update(s.id, { assignment_score: v, assignment_done: v > 0 ? true : s.assignment_done })
                          }
                        />
                      </div>
                      <input
                        type='date'
                        value={s.due_date ?? ''}
                        aria-label={`Tenggat tugas sesi ${s.session_number}`}
                        onChange={(e) => update(s.id, { due_date: e.target.value || null })}
                        className='h-9 w-full rounded-md border border-slate-300 bg-white px-1 text-xs text-slate-900 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <div
        aria-live='polite'
        className='pointer-events-none fixed bottom-20 right-4 z-50 md:bottom-4'
      >
        {status === 'saving' && (
          <span className='inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1.5 text-xs font-medium text-white shadow-lg'>
            <Loader2 size={14} className='animate-spin' aria-hidden /> Menyimpan…
          </span>
        )}
        {status === 'saved' && (
          <span className='inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white shadow-lg'>
            <CheckCircle2 size={14} aria-hidden /> Tersimpan
          </span>
        )}
        {status === 'error' && (
          <span className='inline-flex items-center gap-1.5 rounded-full bg-red-700 px-3 py-1.5 text-xs font-medium text-white shadow-lg'>
            <AlertTriangle size={14} aria-hidden /> Gagal menyimpan, coba lagi
          </span>
        )}
      </div>
    </div>
  );
}
