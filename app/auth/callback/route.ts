import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { isOwnerEmail } from '@/utils/owner';

// Origin dinamis: di belakang proxy Cloudflare pakai header forwarded, sehingga
// redirect selalu mengarah ke domain yang dibuka pengguna (mis. https://nadasaurus.my.id).
function resolveOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host;
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '');
  return `${proto}://${host}`;
}

export async function GET(request: Request) {
  const origin = resolveOrigin(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) return NextResponse.redirect(`${origin}/login?error=oauth`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/login?error=oauth`);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Kunci single-owner: tolak email selain OWNER_EMAIL (jika diisi).
  if (!isOwnerEmail(user?.email)) {
    await supabase.auth.signOut({ scope: 'local' });
    return NextResponse.redirect(`${origin}/login?error=not_owner`);
  }

  return NextResponse.redirect(`${origin}/dashboard`);
}
