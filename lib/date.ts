const DAY_MS = 86_400_000;

/** Selisih hari (dibulatkan ke atas) dari sekarang ke tanggal 'YYYY-MM-DD' zona WIB. Negatif jika sudah lewat. */
export function daysUntil(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00+07:00`).getTime();
  if (Number.isNaN(target)) return null;
  return Math.ceil((target - Date.now()) / DAY_MS);
}

export function formatDateId(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return new Date(`${dateStr}T00:00:00+07:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
}

/** Tanggal hari ini di WIB dalam format 'YYYY-MM-DD'. */
export function todayWib(): string {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/** Tambah (atau kurangi) hari pada tanggal 'YYYY-MM-DD'. */
export function addDays(dateStr: string, n: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function formatDayLong(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00+07:00`).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
}

/** 'HH:MM' atau 'HH:MM:SS' menjadi menit sejak tengah malam. */
export function toMinutes(t: string): number {
  const [h, m] = t.split(':');
  return Number(h) * 60 + Number(m);
}

export function fromMinutes(total: number): string {
  const capped = Math.min(23 * 60 + 59, Math.max(0, total));
  const h = Math.floor(capped / 60);
  const m = capped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function trimTime(t: string): string {
  return t.slice(0, 5);
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} mnt`;
  return m === 0 ? `${h} jam` : `${h} jam ${m} mnt`;
}
