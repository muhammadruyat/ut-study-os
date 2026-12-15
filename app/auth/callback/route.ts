import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { isOwnerEmail } from '@/utils/owner';
import { SITE_URL } from '@/lib/site';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) return NextResponse.redirect(`${SITE_URL}/login?error=oauth`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${SITE_URL}/login?error=oauth`);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Kunci single-owner: tolak email selain OWNER_EMAIL (jika diisi).
  if (!isOwnerEmail(user?.email)) {
    await supabase.auth.signOut({ scope: 'local' });
    return NextResponse.redirect(`${SITE_URL}/login?error=not_owner`);
  }

  return NextResponse.redirect(`${SITE_URL}/dashboard`);
}
