'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useAutosave } from '@/lib/use-autosave';
import { GRADE_OPTIONS, GRADE_POINTS, summarize } from '@/lib/curriculum';
import SaveToast from '@/components/save-toast';
import type { CourseResult } from '@/lib/types';

const STATUS_LABEL: Record<CourseResult['status'], string> = {
  ongoing: 'Sedang diambil',
  passed: 'Lulus',
  retake: 'Mengulang',
};

export default function CurriculumTracker({
  profileId,
  targetSks: initialSks,
  targetGpa: initialGpa,
  courses: initial,
}: {
  profileId: string;
  targetSks: number;
  targetGpa: number;
  courses: CourseResult[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const { status, schedule } = useAutosave();
  const [courses, setCourses] = useState<CourseResult[]>(initial);
  const [targetSks, setTargetSks] = useState(initialSks);
  const [targetGpa, setTargetGpa] = useState(initialGpa);

  const s = summarize(courses, targetSks);
  const passedPct = Math.min(100, (s.passedSks / Math.max(1, targetSks)) * 100);
  const ongoingPct = Math.min(100 - passedPct, (s.ongoingSks / Math.max(1, targetSks)) * 100);

  function saveProfile(sks: number, gpa: number) {
    schedule('profile', () =>
      supabase.from('profiles').update({ target_total_sks: sks, target_gpa: gpa }).eq('id', profileId)
    );
  }

  function patchCourse(id: string, p: Partial<CourseResult>) {
    const cur = courses.find((c) => c.id === id);
    if (!cur) return;
    const next: CourseResult = { ...cur, ...p };
    setCourses((prev) => prev.map((c) => (c.id === id ? next : c)));
    schedule(id, () =>
      supabase
        .from('courses')
        .update({ status: next.status, final_grade: next.final_grade, grade_point: next.grade_point })
        .eq('id', id)
    );
  }

  function onStatus(c: CourseResult, value: CourseResult['status']) {
    if (value === 'ongoing') patchCourse(c.id, { status: value, final_grade: null, grade_point: null });
    else if (value === 'retake' && !c.final_grade) patchCourse(c.id, { status: value, final_grade: 'E', grade_point: 0 });
    else patchCourse(c.id, { status: value });
  }

  function onGrade(c: CourseResult, grade: string) {
    if (!grade) {
      patchCourse(c.id, { final_grade: null, grade_point: null });
      return;
    }
    patchCourse(c.id, {
      final_grade: grade,
      grade_point: GRADE_POINTS[grade] ?? 0,
      status: grade === 'E' ? 'retake' : 'passed',
    });
  }

  return (
    <div className='space-y-4'>
      <section className='card space-y-4' aria-labelledby='sks-heading'>
        <h2 id='sks-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>
          Progres SKS menuju kelulusan
        </h2>
        <p>
          <span className='text-4xl font-extrabold text-navy dark:text-blue-300'>{s.passedSks}</span>{' '}
          <span className='text-sm text-slate-600 dark:text-slate-400'>dari {targetSks} SKS lulus</span>
        </p>
        <div
          className='flex h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800'
          role='progressbar'
          aria-valuenow={Math.round(passedPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label='Progres SKS lulus'
        >
          <div className='h-full bg-navy dark:bg-blue-500' style={{ width: `${passedPct}%` }} />
          <div className='h-full bg-status' style={{ width: `${ongoingPct}%` }} />
        </div>
        <dl className='grid grid-cols-3 gap-2 text-center'>
          <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Lulus</dt>
            <dd className='text-lg font-bold'>{s.passedSks}</dd>
          </div>
          <div className='rounded-lg bg-amber-100 p-2 dark:bg-amber-900/40'>
            <dt className='text-xs text-amber-900 dark:text-amber-200'>Diambil</dt>
            <dd className='text-lg font-bold text-amber-900 dark:text-amber-200'>{s.ongoingSks}</dd>
          </div>
          <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Sisa</dt>
            <dd className='text-lg font-bold'>{s.remainingSks}</dd>
          </div>
        </dl>
        <p className='text-xs text-slate-600 dark:text-slate-400'>
          Jika semua mata kuliah yang sedang diambil lulus, sisa SKS menjadi {s.remainingAfterOngoing}.
        </p>
      </section>

      <section className='card space-y-3' aria-labelledby='gpa-heading'>
        <h2 id='gpa-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>IPK kumulatif</h2>
        <div className='grid grid-cols-2 gap-3 text-center'>
          <div className='rounded-lg bg-slate-100 p-3 dark:bg-slate-800'>
            <p className='text-xs text-slate-600 dark:text-slate-400'>IPK saat ini</p>
            <p className='text-3xl font-extrabold text-navy dark:text-blue-300'>
              {s.gpa === null ? '-' : s.gpa.toFixed(2)}
            </p>
          </div>
          <div className='rounded-lg bg-amber-100 p-3 dark:bg-amber-900/40'>
            <p className='text-xs text-amber-900 dark:text-amber-200'>Proyeksi bila target tercapai</p>
            <p className='text-3xl font-extrabold text-amber-900 dark:text-amber-200'>
              {s.projectedGpa === null ? '-' : s.projectedGpa.toFixed(2)}
            </p>
          </div>
        </div>
        {s.ungradedPassed > 0 && (
          <p role='alert' className='text-sm text-status'>
            {s.ungradedPassed} mata kuliah berstatus lulus belum diberi nilai huruf, jadi belum masuk hitungan IPK.
          </p>
        )}
        <div className='grid grid-cols-2 gap-3'>
          <div>
            <label htmlFor='target-sks' className='label'>Target total SKS</label>
            <input
              id='target-sks'
              type='number'
              inputMode='numeric'
              min={1}
              max={300}
              value={targetSks}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const v = Math.min(300, Math.max(1, Math.round(Number(e.target.value)) || 1));
                setTargetSks(v);
                saveProfile(v, targetGpa);
              }}
              className='input'
            />
          </div>
          <div>
            <label htmlFor='target-gpa' className='label'>Target IPK</label>
            <input
              id='target-gpa'
              type='number'
              inputMode='decimal'
              step='0.01'
              min={0}
              max={4}
              value={targetGpa}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const v = Math.min(4, Math.max(0, Math.round((Number(e.target.value) || 0) * 100) / 100));
                setTargetGpa(v);
                saveProfile(targetSks, v);
              }}
              className='input'
            />
          </div>
        </div>
      </section>

      <section className='space-y-3' aria-labelledby='result-heading'>
        <h2 id='result-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>
          Hasil mata kuliah
        </h2>
        {courses.length === 0 ? (
          <p className='card text-sm text-slate-600 dark:text-slate-400'>
            Belum ada mata kuliah. Tambahkan lewat menu Tuton, bagian Mata Kuliah.
          </p>
        ) : (
          <ul className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            {courses.map((c) => (
              <li key={c.id} className='card space-y-3'>
                <div>
                  <p className='break-words font-semibold'>{c.course_name}</p>
                  <p className='text-xs text-slate-600 dark:text-slate-400'>
                    {c.course_code} · {c.sks} SKS · {c.semesterLabel}
                  </p>
                </div>
                <div className='grid grid-cols-2 gap-3'>
                  <div>
                    <label htmlFor={`st-${c.id}`} className='label'>Status</label>
                    <select
                      id={`st-${c.id}`}
                      value={c.status}
                      onChange={(e) => onStatus(c, e.target.value as CourseResult['status'])}
                      className='input'
                    >
                      {(Object.keys(STATUS_LABEL) as CourseResult['status'][]).map((k) => (
                        <option key={k} value={k}>{STATUS_LABEL[k]}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`gr-${c.id}`} className='label'>Nilai akhir</label>
                    <select
                      id={`gr-${c.id}`}
                      value={c.final_grade ?? ''}
                      disabled={c.status === 'ongoing'}
                      onChange={(e) => onGrade(c, e.target.value)}
                      className='input'
                    >
                      <option value=''>-</option>
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <SaveToast status={status} />
    </div>
  );
}
