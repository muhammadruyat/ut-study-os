/**
 * Pengunci aplikasi single-owner (opsional).
 *
 * Jika env `OWNER_EMAIL` diisi (Cloudflare Workers > Variables), hanya email tersebut
 * yang boleh masuk. Jika kosong, semua akun yang valid diizinkan (perilaku default).
 * Jangan menulis email asli di repositori ini: repositori ini publik.
 */
export function isOwnerEmail(email?: string | null): boolean {
  const owner = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!owner) return true;
  return (email ?? '').trim().toLowerCase() === owner;
}
