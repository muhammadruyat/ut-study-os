'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useAutosave } from '@/lib/use-autosave';
import { defaultTargetDate } from '@/lib/pacer';
import { formatDateId } from '@/lib/date';
import SaveToast from '@/components/save-toast';

export default function SemesterSettings({
  semesterId,
  label,
  uasStart: initial,
}: {
  semesterId: string;
  label: string;
  uasStart: string | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const { status, schedule } = useAutosave(400);
  const [uasStart, setUasStart] = useState(initial ?? '');
  const target = defaultTargetDate(uasStart || null);

  return (
    <section className='card space-y-3' aria-labelledby='sem-heading'>
      <h2 id='sem-heading' className='text-sm font-semibold text-slate-600 dark:text-slate-400'>
        Pengaturan semester aktif
      </h2>
      <p className='text-sm'>{label}</p>
      <div>
        <label htmlFor='uas-start' className='label'>Tanggal mulai UAS</label>
        <input
          id='uas-start'
          type='date'
          value={uasStart}
          onChange={(e) => {
            setUasStart(e.target.value);
            schedule('uas', () =>
              supabase
                .from('semesters')
                .update({ uas_start_date: e.target.value || null })
                .eq('id', semesterId)
            );
          }}
          className='input'
        />
        <p className='mt-1 text-xs text-slate-600 dark:text-slate-400'>
          {target
            ? `Target selesai baca otomatis (H-14): ${formatDateId(target)}`
            : 'Isi tanggal ini agar hitung mundur dan target baca harian aktif.'}
        </p>
      </div>
      <SaveToast status={status} />
    </section>
  );
}
