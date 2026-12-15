/**
 * Cookie sesi Supabase berumur panjang (~400 hari, batas maksimum browser) agar aplikasi
 * auto-login setiap dibuka. Cookie yang dihapus (maxAge 0, saat signOut) dibiarkan apa adanya.
 */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 400;

export function longLived(options?: Record<string, unknown>): Record<string, any> {
  if (options?.maxAge === 0) return options;
  return {
    path: '/',
    sameSite: 'lax',
    ...options,
    maxAge: Math.max(Number(options?.maxAge ?? 0), SESSION_MAX_AGE),
  };
}
