'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { NotebookPen } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useAutosave } from '@/lib/use-autosave';
import { computePace } from '@/lib/pacer';
import { formatDateId } from '@/lib/date';
import SaveToast from '@/components/save-toast';

export type PacerRow = {
  id: string;
  course_code: string;
  course_name: string;
  total_bmp_pages: number;
  pages_read: number;
  target_finish_date: string | null;
  modulesRead: number;
};

function toInt(raw: string, min: number, max: number): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export default function BmpPacerList({
  rows: initial,
  defaultTarget,
}: {
  rows: PacerRow[];
  defaultTarget: string | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const { status, schedule } = useAutosave();
  const [rows, setRows] = useState<PacerRow[]>(initial);

  function patch(id: string, p: Partial<PacerRow>) {
    const cur = rows.find((r) => r.id === id);
    if (!cur) return;
    let next: PacerRow = { ...cur, ...p };
    if (next.pages_read > next.total_bmp_pages) next = { ...next, pages_read: next.total_bmp_pages };
    setRows((prev) => prev.map((r) => (r.id === id ? next : r)));
    schedule(id, () =>
      supabase
        .from('courses')
        .update({
          total_bmp_pages: next.total_bmp_pages,
          pages_read: next.pages_read,
          target_finish_date: next.target_finish_date,
        })
        .eq('id', id)
    );
  }

  if (rows.length === 0) {
    return (
      <div className='card text-center'>
        <p className='font-semibold'>Belum ada mata kuliah di semester ini.</p>
        <p className='mt-1 text-sm text-slate-600 dark:text-slate-400'>
          Tambahkan mata kuliah dulu untuk menghitung target baca harian.
        </p>
        <Link href='/tuton/matkul' className='btn-primary mx-auto mt-4 max-w-xs'>
          Tambah mata kuliah
        </Link>
      </div>
    );
  }

  return (
    <div className='space-y-4'>
      {rows.map((r) => {
        const target = r.target_finish_date ?? defaultTarget;
        const pace = computePace(r.total_bmp_pages, r.pages_read, target);
        return (
          <section key={r.id} className='card space-y-4' aria-labelledby={`p-${r.id}`}>
            <header className='flex items-start justify-between gap-3'>
              <div className='min-w-0'>
                <h2 id={`p-${r.id}`} className='break-words text-base font-bold'>{r.course_name}</h2>
                <p className='text-xs text-slate-600 dark:text-slate-400'>
                  {r.course_code} · Modul dibaca {r.modulesRead}/9
                </p>
              </div>
              <span className='shrink-0 text-lg font-extrabold text-navy dark:text-blue-300'>{pace.percent}%</span>
            </header>

            <div
              className='h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800'
              role='progressbar'
              aria-valuenow={pace.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progres baca ${r.course_name}`}
            >
              <div className='h-full rounded-full bg-navy dark:bg-blue-500' style={{ width: `${pace.percent}%` }} />
            </div>

            <dl className='grid grid-cols-3 gap-2 text-center'>
              <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
                <dt className='text-xs text-slate-600 dark:text-slate-400'>Sisa halaman</dt>
                <dd className='text-lg font-bold'>{pace.remaining}</dd>
              </div>
              <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
                <dt className='text-xs text-slate-600 dark:text-slate-400'>Sisa hari</dt>
                <dd className='text-lg font-bold'>{pace.daysLeft === null ? '-' : Math.max(0, pace.daysLeft)}</dd>
              </div>
              <div className='rounded-lg bg-amber-100 p-2 dark:bg-amber-900/40'>
                <dt className='text-xs text-amber-900 dark:text-amber-200'>Target/hari</dt>
                <dd className='text-lg font-extrabold text-amber-900 dark:text-amber-200'>
                  {pace.perDay === null ? '-' : pace.perDay}
                </dd>
              </div>
            </dl>

            {pace.done && (
              <p className='text-sm font-semibold text-emerald-700 dark:text-emerald-400'>
                Seluruh halaman BMP sudah dibaca. Saatnya mengulang lewat catatan dan flashcard.
              </p>
            )}
            {!pace.done && pace.overdue && (
              <p role='alert' className='text-sm font-semibold text-status'>
                Tanggal target sudah lewat. Sisa {pace.remaining} halaman perlu dikejar atau geser target.
              </p>
            )}
            {!pace.done && pace.perDay === null && (
              <p className='text-sm text-slate-600 dark:text-slate-400'>
                Isi tanggal target, atau isi tanggal mulai UAS di menu Kurikulum agar target H-14 terisi otomatis.
              </p>
            )}

            <div className='grid grid-cols-2 gap-3'>
              <div>
                <label htmlFor={`read-${r.id}`} className='label'>Halaman sudah dibaca</label>
                <input
                  id={`read-${r.id}`}
                  type='number'
                  inputMode='numeric'
                  min={0}
                  max={r.total_bmp_pages}
                  value={r.pages_read}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => patch(r.id, { pages_read: toInt(e.target.value, 0, r.total_bmp_pages) })}
                  className='input'
                />
              </div>
              <div>
                <label htmlFor={`total-${r.id}`} className='label'>Total halaman buku</label>
                <input
                  id={`total-${r.id}`}
                  type='number'
                  inputMode='numeric'
                  min={1}
                  max={5000}
                  value={r.total_bmp_pages}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => patch(r.id, { total_bmp_pages: toInt(e.target.value, 1, 5000) })}
                  className='input'
                />
              </div>
            </div>

            <div className='flex flex-wrap gap-2' role='group' aria-label='Tambah halaman dibaca'>
              {[5, 10, 25].map((n) => (
                <button
                  key={n}
                  type='button'
                  onClick={() => patch(r.id, { pages_read: Math.min(r.total_bmp_pages, r.pages_read + n) })}
                  className='btn-secondary !w-auto min-w-16'
                >
                  +{n} hal.
                </button>
              ))}
            </div>

            <div>
              <label htmlFor={`target-${r.id}`} className='label'>Target selesai baca</label>
              <input
                id={`target-${r.id}`}
                type='date'
                value={target ?? ''}
                onChange={(e) => patch(r.id, { target_finish_date: e.target.value || null })}
                className='input'
              />
              <p className='mt-1 text-xs text-slate-600 dark:text-slate-400'>
                {r.target_finish_date
                  ? `Target manual: ${formatDateId(r.target_finish_date)}`
                  : defaultTarget
                    ? `Otomatis H-14 sebelum UAS: ${formatDateId(defaultTarget)}`
                    : 'Belum ada target.'}
              </p>
            </div>

            <Link href={`/modul/${r.id}`} className='btn-secondary'>
              <NotebookPen size={16} aria-hidden /> Catatan dan flashcard
            </Link>
          </section>
        );
      })}
      <SaveToast status={status} />
    </div>
  );
}
