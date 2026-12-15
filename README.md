# UT Study & Entrepreneur OS

Aplikasi web untuk mahasiswa baru Universitas Terbuka: matriks Tuton 8 sesi, simulator nilai & syarat UAS, BMP reading pacer, peta 144 SKS, time-blocking, dan tuition cashflow.

**Stack:** Next.js (App Router), TypeScript, Tailwind CSS, Lucide, Supabase (Auth + Postgres + RLS), Cloudflare Pages.

## Pengembangan lokal

```bash
npm install
cp .env.example .env.local   # isi anon key Supabase
npm run dev
```

## Build untuk Cloudflare Pages

```bash
npm run pages:build
```

Pengaturan Pages: build command `npx @cloudflare/next-on-pages`, output `.vercel/output/static`, compatibility flag `nodejs_compat`.

Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Jangan pernah memakai service role key di sisi client.
