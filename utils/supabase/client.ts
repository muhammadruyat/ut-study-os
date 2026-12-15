import { createBrowserClient } from '@supabase/ssr';

type BrowserClient = ReturnType<typeof createBrowserClient>;

let cached: Promise<BrowserClient> | null = null;

export function createClient(): Promise<BrowserClient> {
  cached ??= fetch('/api/config', { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) throw new Error('Gagal memuat konfigurasi Supabase.');
      const { url, anonKey } = await res.json();
      return createBrowserClient(url, anonKey);
    })
    .catch((err) => {
      cached = null;
      throw err;
    });
  return cached;
}
