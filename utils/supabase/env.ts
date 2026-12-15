// Kunci dibaca dinamis agar Next.js tidak menyisipkan nilainya saat build (build-time kosong).
export function getSupabaseEnv() {
  const urlKey = 'NEXT_PUBLIC_SUPABASE_URL';
  const anonKeyKey = 'NEXT_PUBLIC_SUPABASE_ANON_KEY';
  return { url: process.env[urlKey], anonKey: process.env[anonKeyKey] };
}
