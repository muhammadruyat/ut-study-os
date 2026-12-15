'use client';

import { useMemo, useState } from 'react';
import { Check, RotateCcw, Shuffle } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useAutosave } from '@/lib/use-autosave';
import SaveToast from '@/components/save-toast';
import type { ModuleNote } from '@/lib/types';

type Mode = 'catatan' | 'kartu';

function shuffled<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function FlashDeck({ notes }: { notes: ModuleNote[] }) {
  const base = useMemo(
    () => notes.filter((n) => n.flashcard_question?.trim() && n.flashcard_answer?.trim()),
    [notes]
  );
  const [order, setOrder] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());

  const deck = useMemo(
    () =>
      order
        ? order.map((id) => base.find((n) => n.id === id)).filter((n): n is ModuleNote => Boolean(n))
        : base,
    [order, base]
  );

  function restart(ids: string[] | null) {
    setOrder(ids);
    setIndex(0);
    setFlipped(false);
    setKnown(new Set());
  }

  if (base.length === 0) {
    return (
      <div className='card text-center'>
        <p className='font-semibold'>Belum ada flashcard.</p>
        <p className='mt-1 text-sm text-slate-600 dark:text-slate-400'>
          Isi pertanyaan dan jawaban kartu pada tab Catatan, lalu kembali ke sini untuk berlatih.
        </p>
      </div>
    );
  }

  const card = deck[index];

  if (!card) {
    const unknownIds = deck.filter((n) => !known.has(n.id)).map((n) => n.id);
    return (
      <div className='card space-y-4 text-center'>
        <p className='text-lg font-bold'>Sesi selesai</p>
        <p className='text-sm text-slate-600 dark:text-slate-400'>
          Kamu ingat {known.size} dari {deck.length} kartu.
        </p>
        <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
          {unknownIds.length > 0 && (
            <button type='button' onClick={() => restart(unknownIds)} className='btn-primary'>
              <RotateCcw size={16} aria-hidden /> Ulangi yang belum ingat ({unknownIds.length})
            </button>
          )}
          <button type='button' onClick={() => restart(null)} className='btn-secondary'>
            Ulangi semua kartu
          </button>
        </div>
      </div>
    );
  }

  function answer(ok: boolean) {
    setKnown((prev) => {
      const next = new Set(prev);
      if (ok) next.add(card.id);
      else next.delete(card.id);
      return next;
    });
    setFlipped(false);
    setIndex((i) => i + 1);
  }

  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between text-sm text-slate-600 dark:text-slate-400'>
        <span>Kartu {index + 1} dari {deck.length}</span>
        <button
          type='button'
          onClick={() => restart(shuffled(base.map((n) => n.id)))}
          className='inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-navy dark:text-blue-300'
        >
          <Shuffle size={16} aria-hidden /> Acak
        </button>
      </div>

      <button
        type='button'
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? 'Tampilkan pertanyaan' : 'Tampilkan jawaban'}
        className={`card flex min-h-56 w-full flex-col items-center justify-center gap-3 text-center transition ${
          flipped ? 'border-status' : ''
        }`}
      >
        <span className='text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400'>
          Modul {card.module_number} · {flipped ? 'Jawaban' : 'Pertanyaan'}
        </span>
        <span className='whitespace-pre-wrap break-words text-lg font-semibold'>
          {flipped ? card.flashcard_answer : card.flashcard_question}
        </span>
        <span className='text-xs text-slate-500'>Ketuk kartu untuk membalik</span>
      </button>

      {flipped && (
        <div className='grid grid-cols-2 gap-3'>
          <button type='button' onClick={() => answer(false)} className='btn-secondary'>Belum ingat</button>
          <button type='button' onClick={() => answer(true)} className='btn-primary'>
            <Check size={16} aria-hidden /> Ingat
          </button>
        </div>
      )}
    </div>
  );
}

export default function ModuleVault({ initial }: { initial: ModuleNote[] }) {
  const supabase = useMemo(() => createClient(), []);
  const { status, schedule } = useAutosave();
  const [notes, setNotes] = useState<ModuleNote[]>(initial);
  const [mode, setMode] = useState<Mode>('catatan');

  function patch(id: string, p: Partial<ModuleNote>) {
    const cur = notes.find((n) => n.id === id);
    if (!cur) return;
    const next: ModuleNote = { ...cur, ...p };
    setNotes((prev) => prev.map((n) => (n.id === id ? next : n)));
    schedule(id, () =>
      supabase
        .from('module_notes')
        .update({
          module_title: next.module_title,
          is_read: next.is_read,
          summary_notes: next.summary_notes,
          flashcard_question: next.flashcard_question,
          flashcard_answer: next.flashcard_answer,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
    );
  }

  const readCount = notes.filter((n) => n.is_read).length;
  const cardCount = notes.filter((n) => n.flashcard_question?.trim() && n.flashcard_answer?.trim()).length;

  return (
    <div className='space-y-4'>
      <div className='grid grid-cols-2 gap-2' role='group' aria-label='Mode tampilan'>
        {(['catatan', 'kartu'] as const).map((m) => (
          <button
            key={m}
            type='button'
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold transition ${
              mode === m
                ? 'bg-navy text-white dark:bg-blue-600'
                : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {m === 'catatan' ? `Catatan (${readCount}/9 dibaca)` : `Flashcard (${cardCount})`}
          </button>
        ))}
      </div>

      {mode === 'kartu' ? (
        <FlashDeck notes={notes} />
      ) : (
        <ul className='space-y-3'>
          {notes.map((n) => (
            <li key={n.id} className='card !p-0'>
              <details>
                <summary className='flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 p-4'>
                  <span className='min-w-0 break-words font-semibold'>
                    Modul {n.module_number}
                    {n.module_title && n.module_title !== `Modul ${n.module_number}` ? ` · ${n.module_title}` : ''}
                  </span>
                  {n.is_read && (
                    <span className='shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'>
                      Dibaca
                    </span>
                  )}
                </summary>
                <div className='space-y-4 border-t border-slate-200 p-4 dark:border-slate-800'>
                  <div>
                    <label htmlFor={`t-${n.id}`} className='label'>Judul modul</label>
                    <input
                      id={`t-${n.id}`}
                      value={n.module_title ?? ''}
                      onChange={(e) => patch(n.id, { module_title: e.target.value })}
                      className='input'
                    />
                  </div>
                  <label className='flex min-h-11 cursor-pointer items-center gap-3 text-sm'>
                    <input
                      type='checkbox'
                      checked={n.is_read}
                      onChange={(e) => patch(n.id, { is_read: e.target.checked })}
                      className='h-5 w-5 rounded accent-navy'
                    />
                    <span>Sudah selesai dibaca</span>
                  </label>
                  <div>
                    <label htmlFor={`s-${n.id}`} className='label'>Poin inti, rumus, dan definisi</label>
                    <textarea
                      id={`s-${n.id}`}
                      rows={6}
                      value={n.summary_notes ?? ''}
                      onChange={(e) => patch(n.id, { summary_notes: e.target.value })}
                      className='input min-h-32'
                    />
                  </div>
                  <div className='space-y-3 rounded-lg bg-slate-100 p-3 dark:bg-slate-800'>
                    <p className='text-sm font-semibold'>Flashcard modul ini</p>
                    <div>
                      <label htmlFor={`q-${n.id}`} className='label'>Pertanyaan</label>
                      <textarea
                        id={`q-${n.id}`}
                        rows={2}
                        value={n.flashcard_question ?? ''}
                        onChange={(e) => patch(n.id, { flashcard_question: e.target.value })}
                        className='input'
                      />
                    </div>
                    <div>
                      <label htmlFor={`a-${n.id}`} className='label'>Jawaban</label>
                      <textarea
                        id={`a-${n.id}`}
                        rows={2}
                        value={n.flashcard_answer ?? ''}
                        onChange={(e) => patch(n.id, { flashcard_answer: e.target.value })}
                        className='input'
                      />
                    </div>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      <SaveToast status={status} />
    </div>
  );
}
