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
