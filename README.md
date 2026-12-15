# UT Study & Entrepreneur OS

Aplikasi web untuk mahasiswa baru Universitas Terbuka: matriks Tuton 8 sesi, simulator nilai & syarat UAS, BMP reading pacer, peta 144 SKS, time-blocking, dan tuition cashflow.

**Stack:** Next.js 15 (App Router, Node.js runtime), TypeScript, Tailwind CSS, Lucide, Supabase (Auth + Postgres + RLS), Cloudflare Workers melalui `@opennextjs/cloudflare`.

## Pengembangan lokal

```bash
npm install
cp .env.example .env.local   # isi URL dan anon key Supabase
npm run dev
```

## Preview di runtime Workers (lokal)

```bash
npm run preview
```

Perintah ini menjalankan `opennextjs-cloudflare build` lalu `opennextjs-cloudflare preview`. Variabel lokal dibaca dari `.env.local`.

## Deployment ke Cloudflare Workers (Connect to Git)

1. Buka Cloudflare Dashboard, lalu **Workers & Pages** > **Create application** > **Import a repository** (Connect to Git), dan pilih repositori ini.
2. Pastikan nama Worker sama dengan `name` di `wrangler.toml` (`ut-study-os`).
3. Isi pengaturan build:
   - **Build command:** `npx @opennextjs/cloudflare build`
   - **Deploy command:** `npx opennextjs-cloudflare deploy`
4. Isi variabel berikut di **dua tempat**, yaitu **Build variables** (Settings > Build > Build variables and secrets) dan **Runtime variables** (Settings > Variables and Secrets) milik Workers:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> **Pengingat:** nilai `NEXT_PUBLIC_*` disisipkan ke kode saat build, sedangkan sisi server membacanya saat runtime. Jika salah satu tempat kosong, login atau akses data Supabase akan gagal. Jangan menulis nilai asli di `wrangler.toml` maupun di repositori ini.

Konfigurasi Workers ada di `wrangler.toml` (`main = ".open-next/worker.js"`, binding `ASSETS`, flag `nodejs_compat`) dan konfigurasi OpenNext di `open-next.config.ts`. Aplikasi berjalan di Node.js runtime penuh, jadi `export const runtime = 'edge'` tidak dipakai lagi.

Jangan pernah memakai service role key di sisi client.
