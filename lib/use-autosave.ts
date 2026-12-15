'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

type Job = () => PromiseLike<{ error: unknown }>;

/**
 * Auto-save dengan debounce per kunci. Simpanan yang tertunda otomatis
 * dijalankan saat komponen ditutup supaya tidak ada perubahan yang hilang.
 */
export function useAutosave(delay = 600) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const pending = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; run: Job }>());
  const inflight = useRef(0);

  const execute = useCallback(async (key: string) => {
    const entry = pending.current.get(key);
    if (!entry) return;
    pending.current.delete(key);
    inflight.current += 1;
    let failed = false;
    try {
      const { error } = await entry.run();
      failed = Boolean(error);
    } catch {
      failed = true;
    }
    inflight.current -= 1;
    if (failed) setStatus('error');
    else if (inflight.current === 0 && pending.current.size === 0) setStatus('saved');
  }, []);

  const schedule = useCallback(
    (key: string, run: Job) => {
      const prev = pending.current.get(key);
      if (prev) clearTimeout(prev.timer);
      setStatus('saving');
      const timer = setTimeout(() => void execute(key), delay);
      pending.current.set(key, { timer, run });
    },
    [delay, execute]
  );

  useEffect(() => {
    const map = pending.current;
    return () => {
      map.forEach((entry, key) => {
        clearTimeout(entry.timer);
        void execute(key);
      });
    };
  }, [execute]);

  useEffect(() => {
    if (status !== 'saved') return;
    const t = setTimeout(() => setStatus('idle'), 2000);
    return () => clearTimeout(t);
  }, [status]);

  return { status, schedule };
}
