'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GraduationCap, Loader2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { AUTH_CALLBACK_URL } from '@/lib/site';

type Mode = 'login' | 'register';

const CONFIG_ERROR = 'Konfigurasi aplikasi gagal dimuat. Muat ulang halaman lalu coba lagi.';

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const isRegister = mode === 'register';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('error');
    if (code === 'not_owner') {
      setError('Aplikasi ini hanya untuk pemilik. Email Anda tidak diizinkan.');
    } else if (code === 'oauth') {
      setError('Login Google gagal atau kedaluwarsa. Silakan coba lagi.');
    }
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const fullName = String(form.get('full_name') ?? '').trim();

    let supabase;
    try {
      supabase = await createClient();
    } catch {
      setLoading(false);
      return setError(CONFIG_ERROR);
    }

    if (isRegister) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: AUTH_CALLBACK_URL,
        },
      });
      setLoading(false);
      if (error) return setError(error.message);
      if (!data.session) {
        return setInfo('Pendaftaran berhasil. Cek email Anda untuk konfirmasi, lalu masuk.');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError('Email atau kata sandi salah.');
    }

    // Middleware menolak email non-owner (jika OWNER_EMAIL diisi) saat navigasi ini.
    router.replace('/dashboard');
    router.refresh();
  }

  async function onGoogle() {
    setError(null);
    let supabase;
    try {
      supabase = await createClient();
    } catch {
      return setError(CONFIG_ERROR);
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: AUTH_CALLBACK_URL },
    });
    if (error) setError(error.message);
  }

  return (
    <main className='flex min-h-dvh items-center justify-center px-4 py-8'>
      <div className='w-full max-w-sm'>
        <div className='mb-6 flex flex-col items-center text-center'>
          <span className='mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-white'>
            <GraduationCap size={26} aria-hidden />
          </span>
          <h1 className='text-xl font-bold'>UT Study &amp; Entrepreneur OS</h1>
          <p className='mt-1 text-sm text-slate-600 dark:text-slate-400'>
            {isRegister ? 'Buat akun untuk mulai melacak semester Anda.' : 'Masuk untuk melanjutkan.'}
          </p>
        </div>

        <form onSubmit={onSubmit} className='card space-y-4'>
          {isRegister && (
            <div>
              <label htmlFor='full_name' className='label'>Nama lengkap</label>
              <input id='full_name' name='full_name' type='text' required autoComplete='name' className='input' />
            </div>
          )}
          <div>
            <label htmlFor='email' className='label'>Email</label>
            <input id='email' name='email' type='email' required autoComplete='email' className='input' />
          </div>
          <div>
            <label htmlFor='password' className='label'>Kata sandi</label>
            <input
              id='password'
              name='password'
              type='password'
              required
              minLength={8}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              className='input'
            />
            {isRegister && <p className='mt-1 text-xs text-slate-500'>Minimal 8 karakter.</p>}
          </div>

          {error && (
            <p role='alert' className='rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300'>
              {error}
            </p>
          )}
          {info && (
            <p role='status' className='rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'>
              {info}
            </p>
          )}

          <button type='submit' disabled={loading} className='btn-primary'>
            {loading && <Loader2 size={16} className='animate-spin' aria-hidden />}
            {isRegister ? 'Daftar' : 'Masuk'}
          </button>

          <div className='flex items-center gap-3 text-xs text-slate-500'>
            <span className='h-px flex-1 bg-slate-200 dark:bg-slate-800' />
            atau
            <span className='h-px flex-1 bg-slate-200 dark:bg-slate-800' />
          </div>

          <button type='button' onClick={onGoogle} className='btn-secondary'>
            Lanjutkan dengan Google
          </button>
        </form>

        <p className='mt-4 text-center text-sm text-slate-600 dark:text-slate-400'>
          {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
          <Link
            href={isRegister ? '/login' : '/register'}
            className='font-semibold text-navy underline-offset-2 hover:underline dark:text-blue-300'
          >
            {isRegister ? 'Masuk' : 'Daftar'}
          </Link>
        </p>
      </div>
    </main>
  );
}
