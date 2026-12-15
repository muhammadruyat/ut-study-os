'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Loader2, Plus, Trash2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useAutosave } from '@/lib/use-autosave';
import { addDays, formatDayLong, formatMinutes, fromMinutes, toMinutes, trimTime } from '@/lib/date';
import SaveToast from '@/components/save-toast';
import type { BlockCategory, DailyBlock } from '@/lib/types';

const CATEGORIES: Record<BlockCategory, { label: string; bar: string; chip: string }> = {
  business_work: {
    label: 'Fokus Bisnis / Kerja',
    bar: 'bg-navy dark:bg-blue-500',
    chip: 'bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200',
  },
  ut_study: {
    label: 'Study Sprint Kuliah',
    bar: 'bg-status',
    chip: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
  },
  personal: {
    label: 'Istirahat / Evaluasi',
    bar: 'bg-emerald-600',
    chip: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200',
  },
};

const COLS = 'id, block_date, start_time, end_time, category, task_title, is_done';

const byStart = (a: DailyBlock, b: DailyBlock) => a.start_time.localeCompare(b.start_time);

export default function TimeBlocker({
  userId,
  date,
  today,
  initial,
}: {
  userId: string;
  date: string;
  today: string;
  initial: DailyBlock[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { status, schedule } = useAutosave(300);
  const [blocks, setBlocks] = useState<DailyBlock[]>(initial);
  const [category, setCategory] = useState<BlockCategory>('business_work');
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('09:00');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const duration = toMinutes(end) - toMinutes(start);
  const sprintHint = category === 'ut_study' && duration > 0 && (duration < 45 || duration > 90);

  const totals = useMemo(() => {
    const t: Record<BlockCategory, { planned: number; done: number }> = {
      business_work: { planned: 0, done: 0 },
      ut_study: { planned: 0, done: 0 },
      personal: { planned: 0, done: 0 },
    };
    blocks.forEach((b) => {
      const m = Math.max(0, toMinutes(b.end_time) - toMinutes(b.start_time));
      t[b.category].planned += m;
      if (b.is_done) t[b.category].done += m;
    });
    return t;
  }, [blocks]);
  const planned = totals.business_work.planned + totals.ut_study.planned + totals.personal.planned;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const s = toMinutes(start);
    const en = toMinutes(end);
    if (!title.trim()) return setError('Isi nama kegiatan.');
    if (!(en > s)) return setError('Jam selesai harus setelah jam mulai.');
    const clash = blocks.find((b) => s < toMinutes(b.end_time) && en > toMinutes(b.start_time));
    if (clash) {
      return setError(
        `Bentrok dengan "${clash.task_title}" (${trimTime(clash.start_time)} sampai ${trimTime(clash.end_time)}).`
      );
    }
    setSaving(true);
    const { data, error: err } = await supabase
      .from('daily_blocks')
      .insert({
        user_id: userId,
        block_date: date,
        start_time: start,
        end_time: end,
        category,
        task_title: title.trim(),
      })
      .select(COLS)
      .single();
    setSaving(false);
    if (err || !data) {
      setError('Gagal menyimpan: ' + (err?.message ?? 'tidak diketahui'));
      return;
    }
    setBlocks((prev) => [...prev, data as DailyBlock].sort(byStart));
    setTitle('');
    setStart(end);
    setEnd(fromMinutes(en + 60));
  }

  function toggle(b: DailyBlock) {
    const done = !b.is_done;
    setBlocks((prev) => prev.map((x) => (x.id === b.id ? { ...x, is_done: done } : x)));
    schedule(b.id, () => supabase.from('daily_blocks').update({ is_done: done }).eq('id', b.id));
  }

  async function remove(b: DailyBlock) {
    setError(null);
    const { error: err } = await supabase.from('daily_blocks').delete().eq('id', b.id);
    if (err) return setError('Gagal menghapus: ' + err.message);
    setBlocks((prev) => prev.filter((x) => x.id !== b.id));
  }

  return (
    <div className='space-y-4'>
      <div className='card flex items-center justify-between gap-2'>
        <Link
          href={`/waktu-dana?tanggal=${addDays(date, -1)}`}
          aria-label='Hari sebelumnya'
          className='btn-secondary !w-11 !px-0'
        >
          <ChevronLeft size={18} aria-hidden />
        </Link>
        <div className='min-w-0 flex-1 text-center'>
          <p className='text-sm font-bold'>{formatDayLong(date)}</p>
          {date !== today && (
            <Link href='/waktu-dana' className='text-xs font-semibold text-navy dark:text-blue-300'>
              Kembali ke hari ini
            </Link>
          )}
        </div>
        <Link
          href={`/waktu-dana?tanggal=${addDays(date, 1)}`}
          aria-label='Hari berikutnya'
          className='btn-secondary !w-11 !px-0'
        >
          <ChevronRight size={18} aria-hidden />
        </Link>
      </div>

      <div>
        <label htmlFor='pick-date' className='label'>Pilih tanggal</label>
        <input
          id='pick-date'
          type='date'
          value={date}
          onChange={(e) => e.target.value && router.push(`/waktu-dana?tanggal=${e.target.value}`)}
          className='input sm:max-w-xs'
        />
      </div>

      <section className='card space-y-3' aria-labelledby='sum-heading'>
        <h2 id='sum-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>
          Komposisi hari ini
        </h2>
        {planned === 0 ? (
          <p className='text-sm text-slate-600 dark:text-slate-400'>Belum ada blok waktu pada tanggal ini.</p>
        ) : (
          <div className='flex h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800' aria-hidden>
            {(Object.keys(CATEGORIES) as BlockCategory[]).map((k) => (
              <div key={k} className={CATEGORIES[k].bar} style={{ width: `${(totals[k].planned / planned) * 100}%` }} />
            ))}
          </div>
        )}
        <ul className='space-y-1 text-sm'>
          {(Object.keys(CATEGORIES) as BlockCategory[]).map((k) => (
            <li key={k} className='flex items-center justify-between gap-2'>
              <span className='flex items-center gap-2'>
                <span className={`h-3 w-3 shrink-0 rounded-full ${CATEGORIES[k].bar}`} aria-hidden />
                {CATEGORIES[k].label}
              </span>
              <span className='text-slate-600 dark:text-slate-400'>
                {formatMinutes(totals[k].done)} / {formatMinutes(totals[k].planned)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={add} className='card space-y-3' aria-labelledby='add-heading'>
        <h2 id='add-heading' className='text-base font-bold'>Tambah blok waktu</h2>
        <div>
          <label htmlFor='blk-cat' className='label'>Jenis</label>
          <select
            id='blk-cat'
            value={category}
            onChange={(e) => setCategory(e.target.value as BlockCategory)}
            className='input'
          >
            {(Object.keys(CATEGORIES) as BlockCategory[]).map((k) => (
              <option key={k} value={k}>{CATEGORIES[k].label}</option>
            ))}
          </select>
        </div>
        <div className='grid grid-cols-2 gap-3'>
          <div>
            <label htmlFor='blk-start' className='label'>Mulai</label>
            <input id='blk-start' type='time' required value={start} onChange={(e) => setStart(e.target.value)} className='input' />
          </div>
          <div>
            <label htmlFor='blk-end' className='label'>Selesai</label>
            <input id='blk-end' type='time' required value={end} onChange={(e) => setEnd(e.target.value)} className='input' />
          </div>
        </div>
        <div>
          <label htmlFor='blk-title' className='label'>Kegiatan</label>
          <input
            id='blk-title'
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={category === 'ut_study' ? 'Baca Modul 3 atau diskusi Sesi 2' : 'Nama kegiatan'}
            className='input'
          />
        </div>
        {sprintHint && (
          <p className='text-xs text-status'>
            Study sprint ideal 45 sampai 90 menit. Blok ini {formatMinutes(duration)}.
          </p>
        )}
        {error && (
          <p role='alert' className='rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300'>
            {error}
          </p>
        )}
        <button type='submit' disabled={saving} className='btn-primary'>
          {saving ? <Loader2 size={16} className='animate-spin' aria-hidden /> : <Plus size={16} aria-hidden />}
          Tambah blok
        </button>
      </form>

      {blocks.length > 0 && (
        <ul className='space-y-2' aria-label='Daftar blok waktu'>
          {blocks.map((b) => (
            <li key={b.id} className='card flex items-center gap-3 !p-3'>
              <input
                type='checkbox'
                checked={b.is_done}
                onChange={() => toggle(b)}
                aria-label={`Selesai: ${b.task_title}`}
                className='h-6 w-6 shrink-0 rounded accent-navy'
              />
              <div className='min-w-0 flex-1'>
                <p className={`break-words text-sm font-semibold ${b.is_done ? 'text-slate-500 line-through' : ''}`}>
                  {b.task_title}
                </p>
                <p className='mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400'>
                  <span>{trimTime(b.start_time)} sampai {trimTime(b.end_time)}</span>
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${CATEGORIES[b.category].chip}`}>
                    {CATEGORIES[b.category].label}
                  </span>
                </p>
              </div>
              <button
                type='button'
                onClick={() => void remove(b)}
                aria-label={`Hapus ${b.task_title}`}
                className='btn-secondary !w-11 shrink-0 !px-0 text-red-700 dark:text-red-400'
              >
                <Trash2 size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <SaveToast status={status} />
    </div>
  );
}
