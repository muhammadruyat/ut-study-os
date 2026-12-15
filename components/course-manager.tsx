'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { BookPlus, Loader2, Pencil, Trash2 } from 'lucide-react';
import { deleteCourse, saveCourse, type CourseFormState } from '@/app/(app)/tuton/matkul/actions';
import type { Course } from '@/lib/types';

const INITIAL: CourseFormState = { error: null, ok: false };

function CourseForm({ course, onDone }: { course: Course | null; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveCourse, INITIAL);

  useEffect(() => {
    if (state.ok) onDone();
  }, [state.ok, onDone]);

  return (
    <form action={action} className='card space-y-4'>
      <h2 className='text-base font-bold'>{course ? 'Ubah mata kuliah' : 'Tambah mata kuliah'}</h2>
      {course && <input type='hidden' name='id' value={course.id} />}

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <div>
          <label htmlFor='course_code' className='label'>Kode</label>
          <input id='course_code' name='course_code' required defaultValue={course?.course_code} placeholder='MSIM4101' className='input uppercase' />
        </div>
        <div className='sm:col-span-2'>
          <label htmlFor='course_name' className='label'>Nama mata kuliah</label>
          <input id='course_name' name='course_name' required defaultValue={course?.course_name} className='input' />
        </div>
      </div>

      <div className='grid grid-cols-2 gap-4 sm:grid-cols-4'>
        <div>
          <label htmlFor='sks' className='label'>SKS</label>
          <input id='sks' name='sks' type='number' inputMode='numeric' min={1} max={6} required defaultValue={course?.sks ?? 3} className='input' />
        </div>
        <div>
          <label htmlFor='total_uas_questions' className='label'>Soal UAS</label>
          <input id='total_uas_questions' name='total_uas_questions' type='number' inputMode='numeric' min={1} max={200} required defaultValue={course?.total_uas_questions ?? 45} className='input' />
        </div>
        <div>
          <label htmlFor='total_bmp_pages' className='label'>Halaman BMP</label>
          <input id='total_bmp_pages' name='total_bmp_pages' type='number' inputMode='numeric' min={1} required defaultValue={course?.total_bmp_pages ?? 350} className='input' />
        </div>
        <div>
          <label htmlFor='target_grade' className='label'>Target nilai</label>
          <select id='target_grade' name='target_grade' defaultValue={course?.target_grade ?? 'A'} className='input'>
            <option value='A'>A</option>
            <option value='B'>B</option>
            <option value='C'>C</option>
          </select>
        </div>
      </div>

      <label className='flex min-h-11 cursor-pointer items-center gap-3 text-sm'>
        <input type='checkbox' name='has_practicum' defaultChecked={course?.has_practicum} className='h-5 w-5 rounded accent-navy' />
        <span>Mata kuliah berpraktik (bobot Tuton 40%, bukan 30%)</span>
      </label>

      {state.error && (
        <p role='alert' className='rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300'>
          {state.error}
        </p>
      )}

      <div className='grid grid-cols-2 gap-3'>
        <button type='button' onClick={onDone} className='btn-secondary'>Batal</button>
        <button type='submit' disabled={pending} className='btn-primary'>
          {pending && <Loader2 size={16} className='animate-spin' aria-hidden />}
          Simpan
        </button>
      </div>
    </form>
  );
}

export default function CourseManager({ courses }: { courses: Course[] }) {
  const [editing, setEditing] = useState<Course | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  function remove(c: Course) {
    const ok = window.confirm(
      `Hapus ${c.course_name}? Seluruh data Tuton dan catatan modul mata kuliah ini ikut terhapus.`
    );
    if (!ok) return;
    setError(null);
    startDelete(async () => {
      const res = await deleteCourse(c.id);
      if (res.error) setError(res.error);
    });
  }

  return (
    <div className='space-y-4'>
      {editing ? (
        <CourseForm
          key={editing === 'new' ? 'new' : editing.id}
          course={editing === 'new' ? null : editing}
          onDone={() => setEditing(null)}
        />
      ) : (
        <button type='button' onClick={() => setEditing('new')} className='btn-primary sm:max-w-xs'>
          <BookPlus size={18} aria-hidden /> Tambah mata kuliah
        </button>
      )}

      {error && (
        <p role='alert' className='rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300'>
          {error}
        </p>
      )}

      {courses.length === 0 ? (
        <p className='text-sm text-slate-600 dark:text-slate-400'>Belum ada mata kuliah di semester ini.</p>
      ) : (
        <ul className='grid grid-cols-1 gap-3 md:grid-cols-2'>
          {courses.map((c) => (
            <li key={c.id} className='card'>
              <div className='flex items-start justify-between gap-3'>
                <div className='min-w-0'>
                  <p className='break-words font-semibold'>{c.course_name}</p>
                  <p className='text-xs text-slate-600 dark:text-slate-400'>{c.course_code}</p>
                </div>
                {c.has_practicum && (
                  <span className='shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'>
                    Praktik
                  </span>
                )}
              </div>
              <dl className='mt-3 grid grid-cols-4 gap-2 text-center text-xs'>
                <div><dt className='text-slate-500'>SKS</dt><dd className='font-bold'>{c.sks}</dd></div>
                <div><dt className='text-slate-500'>Soal</dt><dd className='font-bold'>{c.total_uas_questions}</dd></div>
                <div><dt className='text-slate-500'>Hal.</dt><dd className='font-bold'>{c.total_bmp_pages}</dd></div>
                <div><dt className='text-slate-500'>Target</dt><dd className='font-bold'>{c.target_grade}</dd></div>
              </dl>
              <div className='mt-3 grid grid-cols-2 gap-2'>
                <button type='button' onClick={() => setEditing(c)} className='btn-secondary'>
                  <Pencil size={16} aria-hidden /> Ubah
                </button>
                <button
                  type='button'
                  onClick={() => remove(c)}
                  disabled={deleting}
                  className='btn-secondary text-red-700 dark:text-red-400'
                >
                  <Trash2 size={16} aria-hidden /> Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
