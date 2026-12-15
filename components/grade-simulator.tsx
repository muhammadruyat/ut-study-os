'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Info } from 'lucide-react';
import {
  GRADE_THRESHOLDS,
  MIN_UAS_PERCENT,
  minCorrectForThreshold,
  requiredCorrect,
  simulateFinal,
  tutonBreakdown,
  tutonWeight,
  type TargetLetter,
} from '@/lib/grading';
import type { Course, TutonSession } from '@/lib/types';

export type SimulatorItem = { course: Course; sessions: TutonSession[] };

const TARGETS: TargetLetter[] = ['C', 'B', 'A'];

function defaultCorrect(item: SimulatorItem): number {
  const total = item.course.total_uas_questions;
  const target = (['A', 'B', 'C'].includes(item.course.target_grade) ? item.course.target_grade : 'A') as TargetLetter;
  const b = tutonBreakdown(item.sessions);
  return requiredCorrect(target, b.total, tutonWeight(item.course.has_practicum), total) ?? total;
}

export default function GradeSimulator({ items, major }: { items: SimulatorItem[]; major: string }) {
  const [courseId, setCourseId] = useState(items[0]?.course.id ?? '');
  const [correct, setCorrect] = useState<number>(items[0] ? defaultCorrect(items[0]) : 0);

  if (items.length === 0) {
    return (
      <div className='card text-center'>
        <p className='font-semibold'>Belum ada mata kuliah untuk disimulasikan.</p>
        <Link href='/tuton/matkul' className='btn-primary mx-auto mt-4 max-w-xs'>Tambah mata kuliah</Link>
      </div>
    );
  }

  const item = items.find((i) => i.course.id === courseId) ?? items[0];
  const { course, sessions } = item;
  const totalQ = course.total_uas_questions;
  const weight = tutonWeight(course.has_practicum);
  const b = tutonBreakdown(sessions);
  const minSafe = minCorrectForThreshold(totalQ);
  const safeCorrect = Math.min(totalQ, Math.max(0, correct));
  const sim = simulateFinal(b.total, weight, safeCorrect, totalQ);

  const missingAssignments = sessions.filter((s) => s.has_assignment && !s.assignment_done).length;
  const strictMajor = /sistem informasi|agribisnis/i.test(major);

  function onSelect(id: string) {
    setCourseId(id);
    const next = items.find((i) => i.course.id === id);
    if (next) setCorrect(defaultCorrect(next));
  }

  return (
    <div className='space-y-4'>
      <div>
        <label htmlFor='course' className='label'>Mata kuliah</label>
        <select id='course' value={course.id} onChange={(e) => onSelect(e.target.value)} className='input'>
          {items.map((i) => (
            <option key={i.course.id} value={i.course.id}>
              {i.course.course_code} — {i.course.course_name}
            </option>
          ))}
        </select>
      </div>

      <section className='card' aria-labelledby='tuton-h'>
        <h2 id='tuton-h' className='mb-3 text-sm font-semibold text-slate-600 dark:text-slate-400'>Proyeksi nilai Tuton</h2>
        <dl className='grid grid-cols-3 gap-2 text-center'>
          <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Kehadiran (20%)</dt>
            <dd className='text-lg font-bold'>{b.attendance.toFixed(1)}</dd>
          </div>
          <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Diskusi (30%)</dt>
            <dd className='text-lg font-bold'>{b.discussion.toFixed(1)}</dd>
          </div>
          <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Tugas (50%)</dt>
            <dd className='text-lg font-bold'>{b.assignment.toFixed(1)}</dd>
          </div>
        </dl>
        <p className='mt-3 text-center'>
          <span className='text-sm text-slate-600 dark:text-slate-400'>Nilai Tuton </span>
          <span className='text-3xl font-extrabold text-navy dark:text-blue-300'>{b.total.toFixed(1)}</span>
        </p>
      </section>

      <div role='note' className='flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'>
        <AlertTriangle size={20} className='mt-0.5 shrink-0' aria-hidden />
        <p>
          Nilai Tuton hanya berkontribusi <strong>{Math.round(weight * 100)}%</strong>
          {course.has_practicum ? ' (mata kuliah berpraktik)' : ''} terhadap nilai akhir jika UAS minimal{' '}
          <strong>{MIN_UAS_PERCENT}% benar</strong>, yaitu <strong>{minSafe} dari {totalQ} soal</strong>. Di bawah itu, nilai
          akhir hanya dari UAS. Jika nilai UAS lebih tinggi dari nilai Tuton, nilai UAS yang dipakai.
        </p>
      </div>

      {strictMajor && missingAssignments > 0 && (
        <div role='alert' className='flex gap-3 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'>
          <AlertTriangle size={20} className='mt-0.5 shrink-0' aria-hidden />
          <p>
            Materi UT menyebut untuk Prodi Sistem Informasi dan Agribisnis, tidak mengunggah salah satu Tugas dapat membuat
            nilai akhir E. Masih ada <strong>{missingAssignments} tugas</strong> yang belum ditandai selesai. Pastikan
            ketentuan ini di Katalog prodi Anda.
          </p>
        </div>
      )}

      <section className='card space-y-4' aria-labelledby='sim-h'>
        <h2 id='sim-h' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>Simulasi hasil UAS</h2>
        <div>
          <label htmlFor='correct' className='label'>Soal UAS dijawab benar (dari {totalQ})</label>
          <div className='flex items-center gap-3'>
            <input
              type='range'
              min={0}
              max={totalQ}
              value={safeCorrect}
              onChange={(e) => setCorrect(Number(e.target.value))}
              aria-label='Geser jumlah soal benar'
              className='h-11 flex-1 accent-navy'
            />
            <input
              id='correct'
              type='number'
              inputMode='numeric'
              min={0}
              max={totalQ}
              value={safeCorrect}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setCorrect(Math.min(totalQ, Math.max(0, Math.floor(Number(e.target.value) || 0))))}
              className='input w-20 text-center'
            />
          </div>
        </div>

        <dl className='grid grid-cols-3 gap-2 text-center'>
          <div>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Nilai UAS</dt>
            <dd className='text-xl font-bold'>{sim.uasPercent.toFixed(1)}</dd>
          </div>
          <div>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Nilai akhir</dt>
            <dd className='text-xl font-bold text-navy dark:text-blue-300'>{sim.final.toFixed(1)}</dd>
          </div>
          <div>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Huruf (perkiraan)</dt>
            <dd className='text-xl font-extrabold text-status'>{sim.letter}</dd>
          </div>
        </dl>

        <p className={`rounded-lg px-3 py-2 text-sm ${sim.tutonCounted ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-300'}`}>
          {sim.tutonCounted
            ? 'Syarat UAS 30% terpenuhi: nilai Tuton ikut dihitung.'
            : `Belum memenuhi syarat: butuh minimal ${minSafe} soal benar agar nilai Tuton dihitung.`}
        </p>
      </section>

      <section className='card' aria-labelledby='req-h'>
        <h2 id='req-h' className='mb-3 text-sm font-semibold text-slate-600 dark:text-slate-400'>
          Soal benar minimal untuk lulus aman
        </h2>
        <ul className='divide-y divide-slate-200 dark:divide-slate-800'>
          {TARGETS.map((t) => {
            const need = requiredCorrect(t, b.total, weight, totalQ);
            const isTarget = course.target_grade === t;
            return (
              <li key={t} className='flex items-center justify-between gap-3 py-2.5'>
                <span className='flex items-center gap-2 text-sm font-semibold'>
                  Nilai {t} <span className='font-normal text-slate-500'>(≥ {GRADE_THRESHOLDS[t]})</span>
                  {isTarget && (
                    <span className='rounded-full bg-navy px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-blue-600'>Target</span>
                  )}
                </span>
                <span className='text-right text-sm'>
                  {need === null ? (
                    <span className='font-semibold text-red-700 dark:text-red-400'>Tidak tercapai</span>
                  ) : (
                    <>
                      <strong className='text-base'>{need}</strong> dari {totalQ} soal
                      <span className='block text-xs text-slate-500'>{((need / totalQ) * 100).toFixed(0)}% benar</span>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <p className='mt-3 flex gap-2 text-xs text-slate-600 dark:text-slate-400'>
          <Info size={14} className='mt-0.5 shrink-0' aria-hidden />
          Ambang huruf A/B/C di atas adalah perkiraan, bukan angka resmi UT. Cek Katalog UT prodi Anda dan sesuaikan di
          lib/grading.ts jika berbeda.
        </p>
      </section>
    </div>
  );
}
