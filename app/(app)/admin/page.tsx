import { redirect } from 'next/navigation';
import { Download, ShieldCheck } from 'lucide-react';
import { EXPORT_TABLES, getAdminContext } from '@/utils/admin';
import { updateSemester, setActiveSemester } from './actions';

export const metadata = { title: 'Admin | UT Study OS' };
export const dynamic = 'force-dynamic';

const MESSAGES: Record<string, { text: string; ok: boolean }> = {
  saved: { text: 'Perubahan semester disimpan.', ok: true },
  activated: { text: 'Semester aktif diganti.', ok: true },
  invalid: { text: 'Input tidak valid. Periksa kembali isian.', ok: false },
  error: { text: 'Gagal menyimpan. Coba lagi.', ok: false },
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>;
}) {
  const { supabase, user, isAdmin, role } = await getAdminContext();
  if (!user) redirect('/login');
  if (!isAdmin) redirect('/dashboard');

  const { msg } = await searchParams;
  const flash = msg ? MESSAGES[msg] : undefined;

  const [semesters, ...counts] = await Promise.all([
    supabase
      .from('semesters')
      .select('id, semester_number, academic_year, uas_start_date, tuition_target_amount, is_active')
      .order('semester_number', { ascending: false }),
    ...EXPORT_TABLES.map((t) => supabase.from(t).select('id', { count: 'exact', head: true })),
  ]);

  const ownerLocked = Boolean(process.env.OWNER_EMAIL?.trim());

  return (
    <div className='space-y-6'>
      <header className='flex items-center gap-3'>
        <ShieldCheck size={22} aria-hidden />
        <div>
          <h1 className='text-xl font-bold'>Owner &amp; System Control</h1>
          <p className='text-sm text-slate-600 dark:text-slate-400'>
            {user.email} · role <span className='font-semibold'>{role}</span> ·{' '}
            {ownerLocked ? 'terkunci OWNER_EMAIL' : 'OWNER_EMAIL belum diisi'}
          </p>
        </div>
      </header>

      {flash && (
        <p
          role='status'
          className={`rounded-lg border px-3 py-2 text-sm ${
            flash.ok
              ? 'border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-300'
              : 'border-red-200 text-red-700 dark:border-red-900 dark:text-red-300'
          }`}
        >
          {flash.text}
        </p>
      )}

      <section className='card space-y-4'>
        <div>
          <h2 className='text-base font-semibold'>Backup &amp; Export</h2>
          <p className='text-sm text-slate-600 dark:text-slate-400'>
            Unduh seluruh data kuliah Anda dalam satu klik.
          </p>
        </div>
        <div className='grid gap-2 sm:grid-cols-2'>
          <a href='/api/admin/export?format=json' download className='btn-primary'>
            <Download size={16} aria-hidden /> Backup JSON (semua data)
          </a>
          <a href='/api/admin/export?format=csv' download className='btn-secondary'>
            <Download size={16} aria-hidden /> Export CSV (semua tabel)
          </a>
        </div>
        <ul className='divide-y divide-slate-200/80 text-sm dark:divide-slate-800/80'>
          {EXPORT_TABLES.map((t, i) => (
            <li key={t} className='flex min-h-11 items-center justify-between gap-3'>
              <span className='font-mono text-xs'>{t}</span>
              <span className='flex items-center gap-3'>
                <span className='tabular-nums text-slate-600 dark:text-slate-400'>{counts[i]?.count ?? 0} baris</span>
                <a
                  href={`/api/admin/export?format=csv&table=${t}`}
                  download
                  className='flex min-h-11 items-center px-1 font-semibold text-blue-600 hover:underline dark:text-blue-400'
                >
                  CSV
                </a>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className='space-y-3'>
        <h2 className='text-base font-semibold'>Manajemen Semester</h2>
        {(semesters.data ?? []).length === 0 && (
          <p className='text-sm text-slate-600 dark:text-slate-400'>Belum ada semester.</p>
        )}
        {(semesters.data ?? []).map((s) => (
          <div key={s.id} className='card space-y-3'>
            <div className='flex items-center justify-between gap-3'>
              <p className='text-sm font-semibold tabular-nums'>Semester {s.semester_number}</p>
              {s.is_active ? (
                <span className='rounded-md border border-blue-600/40 px-2 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400'>
                  Aktif
                </span>
              ) : (
                <form action={setActiveSemester}>
                  <input type='hidden' name='id' value={s.id} />
                  <button type='submit' className='btn-secondary min-h-11'>Jadikan aktif</button>
                </form>
              )}
            </div>
            <form action={updateSemester} className='grid gap-3 sm:grid-cols-3'>
              <input type='hidden' name='id' value={s.id} />
              <div>
                <label htmlFor={`ay-${s.id}`} className='label'>Tahun akademik</label>
                <input id={`ay-${s.id}`} name='academic_year' defaultValue={s.academic_year} required className='input' />
              </div>
              <div>
                <label htmlFor={`uas-${s.id}`} className='label'>Mulai UAS</label>
                <input id={`uas-${s.id}`} name='uas_start_date' type='date' defaultValue={s.uas_start_date ?? ''} className='input tabular-nums' />
              </div>
              <div>
                <label htmlFor={`tt-${s.id}`} className='label'>Target biaya (Rp)</label>
                <input
                  id={`tt-${s.id}`}
                  name='tuition_target_amount'
                  type='number'
                  min={0}
                  step={1000}
                  inputMode='numeric'
                  defaultValue={Number(s.tuition_target_amount ?? 0)}
                  className='input tabular-nums'
                />
              </div>
              <div className='sm:col-span-3'>
                <button type='submit' className='btn-primary'>Simpan</button>
              </div>
            </form>
          </div>
        ))}
      </section>
    </div>
  );
}
