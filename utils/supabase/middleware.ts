import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isOwnerEmail } from '@/utils/owner';
import { getSupabaseEnv } from './env';
import { longLived } from './session';

const AUTH_PAGES = ['/login', '/register'];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const path = request.nextUrl.pathname;

  if (path === '/api/config') return response;

  const { url: supabaseUrl, anonKey } = getSupabaseEnv();
  if (!supabaseUrl || !anonKey) return response;

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, longLived(options))
        );
      },
    },
  });

  // Redirect harus membawa cookie hasil refresh token, kalau tidak sesi bisa putus.
  const redirectTo = (pathname: string, search = '') => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = search;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  let user;
  try {
    ({
      data: { user },
    } = await supabase.auth.getUser());
  } catch {
    // Supabase tidak terjangkau: jangan jatuhkan semua halaman dengan error 500.
    return response;
  }

  // Kunci single-owner: jika OWNER_EMAIL diisi, tolak sesi milik email lain.
  if (user && !isOwnerEmail(user.email)) {
    await supabase.auth.signOut({ scope: 'local' });
    return redirectTo('/login', '?error=not_owner');
  }

  const isAuthPage = AUTH_PAGES.includes(path);
  const isPublic = isAuthPage || path.startsWith('/auth');

  if (!user && !isPublic) return redirectTo('/login');
  if (user && isAuthPage) return redirectTo('/dashboard');

  return response;
}
