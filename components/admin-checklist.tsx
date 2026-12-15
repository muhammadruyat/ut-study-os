'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useAutosave } from '@/lib/use-autosave';
import SaveToast from '@/components/save-toast';
import type { AdminStep } from '@/lib/types';

export default function AdminChecklist({ initial }: { initial: AdminStep[] }) {
  const supabase = useMemo(() => createClient(), []);
  const { status, schedule } = useAutosave(300);
  const [steps, setSteps] = useState<AdminStep[]>(initial);

  const done = steps.filter((s) => s.is_completed).length;
  const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;

  function toggle(step: AdminStep) {
    const completed = !step.is_completed;
    const completedAt = completed ? new Date().toISOString() : null;
    setSteps((prev) =>
      prev.map((s) => (s.id === step.id ? { ...s, is_completed: completed, completed_at: completedAt } : s))
    );
    schedule(step.id, () =>
      supabase
        .from('admin_checklists')
        .update({ is_completed: completed, completed_at: completedAt })
        .eq('id', step.id)
    );
  }

  return (
    <section className='card space-y-3' aria-labelledby='admin-heading'>
      <div className='flex items-center justify-between'>
        <h2 id='admin-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>
          Checklist administrasi semester
        </h2>
        <span className='text-sm font-bold text-status'>{done}/{steps.length}</span>
      </div>
      <div
        className='h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800'
        role='progressbar'
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label='Progres administrasi semester'
      >
        <div className='h-full rounded-full bg-navy dark:bg-blue-500' style={{ width: `${percent}%` }} />
      </div>
      <ul className='space-y-1'>
        {steps.map((s) => (
          <li key={s.id}>
            <button
              type='button'
              onClick={() => toggle(s)}
              aria-pressed={s.is_completed}
              className='flex min-h-12 w-full items-start gap-3 rounded-lg p-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800'
            >
              {s.is_completed ? (
                <CheckCircle2 size={22} className='mt-0.5 shrink-0 text-emerald-600' aria-hidden />
              ) : (
                <Circle size={22} className='mt-0.5 shrink-0 text-slate-400' aria-hidden />
              )}
              <span className={s.is_completed ? 'text-slate-500 line-through' : ''}>
                <span className='font-semibold'>{s.step_order}.</span> {s.title}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <SaveToast status={status} />
    </section>
  );
}
