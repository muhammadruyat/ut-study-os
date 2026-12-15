'use client';

import { useMemo, useState } from 'react';
import { Loader2, PiggyBank, Plus, Trash2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useAutosave } from '@/lib/use-autosave';
import { formatRupiah } from '@/lib/format';
import { formatDateId, todayWib } from '@/lib/date';
import SaveToast from '@/components/save-toast';
import type { Cashflow, CashflowType } from '@/lib/types';

const COLS = 'id, transaction_type, category, amount, notes, transaction_date';

const SUGGESTIONS: Record<CashflowType, string[]> = {
  saving_in: ['Tabungan SPP', 'Tabungan Buku Cetak', 'Tabungan Akomodasi Ujian'],
  expense_out: ['Bayar LIP', 'Beli Modul', 'Transport UAS', 'Akomodasi Ujian'],
};

export default function CashflowTracker({
  userId,
  semesterId,
  semesterLabel,
  target: initialTarget,
  initial,
}: {
  userId: string;
  semesterId: string;
  semesterLabel: string;
  target: number;
  initial: Cashflow[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const { status, schedule } = useAutosave();
  const [items, setItems] = useState<Cashflow[]>(initial);
  const [target, setTarget] = useState(initialTarget);
  const [type, setType] = useState<CashflowType>('saving_in');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayWib());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const savedIn = items.filter((i) => i.transaction_type === 'saving_in').reduce((s, i) => s + i.amount, 0);
  const spent = items.filter((i) => i.transaction_type === 'expense_out').reduce((s, i) => s + i.amount, 0);
  const balance = savedIn - spent;
  const percent = target > 0 ? Math.min(100, Math.max(0, Math.round((balance / target) * 100))) : 0;

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    items
      .filter((i) => i.transaction_type === 'expense_out')
      .forEach((i) => map.set(i.category, (map.get(i.category) ?? 0) + i.amount));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const value = Number(amount);
    if (!category.trim()) return setError('Isi kategori.');
    if (!Number.isFinite(value) || value <= 0) return setError('Nominal harus lebih dari 0.');
    setSaving(true);
    const { data, error: err } = await supabase
      .from('tuition_cashflows')
      .insert({
        user_id: userId,
        semester_id: semesterId,
        transaction_type: type,
        category: category.trim(),
        amount: value,
        notes: notes.trim() || null,
        transaction_date: date,
      })
      .select(COLS)
      .single();
    setSaving(false);
    if (err || !data) return setError('Gagal menyimpan: ' + (err?.message ?? 'tidak diketahui'));
    const row: Cashflow = { ...(data as Cashflow), amount: Number(data.amount) };
    setItems((prev) => [row, ...prev].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date)));
    setAmount('');
    setNotes('');
    setCategory('');
  }

  async function remove(item: Cashflow) {
    if (!window.confirm(`Hapus catatan ${item.category} sebesar ${formatRupiah(item.amount)}?`)) return;
    setError(null);
    const { error: err } = await supabase.from('tuition_cashflows').delete().eq('id', item.id);
    if (err) return setError('Gagal menghapus: ' + err.message);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
  }

  return (
    <div className='space-y-4'>
      <section className='card space-y-4' aria-labelledby='fund-heading'>
        <h2 id='fund-heading' className='flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400'>
          <PiggyBank size={16} aria-hidden /> Dana kuliah {semesterLabel}
        </h2>
        <p>
          <span className='text-3xl font-extrabold text-navy dark:text-blue-300'>{formatRupiah(balance)}</span>
          <span className='block text-sm text-slate-600 dark:text-slate-400'>
            saldo dari target {formatRupiah(target)}
          </span>
        </p>
        <div
          className='h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800'
          role='progressbar'
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label='Progres dana kuliah terhadap target'
        >
          <div className='h-full rounded-full bg-navy dark:bg-blue-500' style={{ width: `${percent}%` }} />
        </div>
        <dl className='grid grid-cols-2 gap-2 text-center'>
          <div className='rounded-lg bg-slate-100 p-2 dark:bg-slate-800'>
            <dt className='text-xs text-slate-600 dark:text-slate-400'>Total tabungan</dt>
            <dd className='text-sm font-bold'>{formatRupiah(savedIn)}</dd>
          </div>
          <div className='rounded-lg bg-amber-100 p-2 dark:bg-amber-900/40'>
            <dt className='text-xs text-amber-900 dark:text-amber-200'>Total pengeluaran</dt>
            <dd className='text-sm font-bold text-amber-900 dark:text-amber-200'>{formatRupiah(spent)}</dd>
          </div>
        </dl>
        <div>
          <label htmlFor='fund-target' className='label'>Target dana semester (Rp)</label>
          <input
            id='fund-target'
            type='number'
            inputMode='numeric'
            min={0}
            step={10000}
            value={target}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const v = Math.max(0, Math.round(Number(e.target.value) || 0));
              setTarget(v);
              schedule('target', () =>
                supabase.from('semesters').update({ tuition_target_amount: v }).eq('id', semesterId)
              );
            }}
            className='input'
          />
          <p className='mt-1 text-xs text-slate-600 dark:text-slate-400'>
            Dana ini terpisah dari kas harian dan modal usaha.
          </p>
        </div>
      </section>

      <form onSubmit={add} className='card space-y-3' aria-labelledby='tx-heading'>
        <h2 id='tx-heading' className='text-base font-bold'>Catat transaksi</h2>
        <div className='grid grid-cols-2 gap-2' role='group' aria-label='Jenis transaksi'>
          {(['saving_in', 'expense_out'] as const).map((t) => (
            <button
              key={t}
              type='button'
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className={`inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-semibold transition ${
                type === t
                  ? 'bg-navy text-white dark:bg-blue-600'
                  : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {t === 'saving_in' ? 'Tabungan masuk' : 'Pengeluaran'}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor='tx-cat' className='label'>Kategori</label>
          <input
            id='tx-cat'
            list='tx-suggest'
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className='input'
          />
          <datalist id='tx-suggest'>
            {SUGGESTIONS[type].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className='grid grid-cols-2 gap-3'>
          <div>
            <label htmlFor='tx-amount' className='label'>Nominal (Rp)</label>
            <input
              id='tx-amount'
              type='number'
              inputMode='numeric'
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className='input'
            />
          </div>
          <div>
            <label htmlFor='tx-date' className='label'>Tanggal</label>
            <input id='tx-date' type='date' required value={date} onChange={(e) => setDate(e.target.value)} className='input' />
          </div>
        </div>
        <div>
          <label htmlFor='tx-notes' className='label'>Catatan (opsional)</label>
          <input id='tx-notes' value={notes} onChange={(e) => setNotes(e.target.value)} className='input' />
        </div>
        {error && (
          <p role='alert' className='rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300'>
            {error}
          </p>
        )}
        <button type='submit' disabled={saving} className='btn-primary'>
          {saving ? <Loader2 size={16} className='animate-spin' aria-hidden /> : <Plus size={16} aria-hidden />}
          Simpan transaksi
        </button>
      </form>

      {spentByCategory.length > 0 && (
        <section className='card space-y-2' aria-labelledby='cat-heading'>
          <h2 id='cat-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>
            Pengeluaran per kategori
          </h2>
          <ul className='space-y-1 text-sm'>
            {spentByCategory.map(([cat, total]) => (
              <li key={cat} className='flex justify-between gap-2'>
                <span className='min-w-0 break-words'>{cat}</span>
                <span className='shrink-0 font-semibold'>{formatRupiah(total)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className='space-y-2' aria-labelledby='hist-heading'>
        <h2 id='hist-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>Riwayat</h2>
        {items.length === 0 ? (
          <p className='card text-sm text-slate-600 dark:text-slate-400'>Belum ada transaksi.</p>
        ) : (
          <ul className='space-y-2'>
            {items.map((i) => (
              <li key={i.id} className='card flex items-center gap-3 !p-3'>
                <div className='min-w-0 flex-1'>
                  <p className='break-words text-sm font-semibold'>{i.category}</p>
                  <p className='text-xs text-slate-600 dark:text-slate-400'>
                    {formatDateId(i.transaction_date)}
                    {i.notes ? ` · ${i.notes}` : ''}
                  </p>
                </div>
                <p
                  className={`shrink-0 text-sm font-bold ${
                    i.transaction_type === 'saving_in' ? 'text-emerald-700 dark:text-emerald-400' : 'text-status'
                  }`}
                >
                  {i.transaction_type === 'saving_in' ? '+' : '-'}
                  {formatRupiah(i.amount)}
                </p>
                <button
                  type='button'
                  onClick={() => void remove(i)}
                  aria-label={`Hapus ${i.category}`}
                  className='btn-secondary !w-11 shrink-0 !px-0 text-red-700 dark:text-red-400'
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <SaveToast status={status} />
    </div>
  );
}
