import { NextResponse } from 'next/server';
import { getSupabaseEnv } from '@/utils/supabase/env';

export const dynamic = 'force-dynamic';

export function GET() {
  const { url, anonKey } = getSupabaseEnv();

  if (!url || !anonKey) {
    return NextResponse.json(
      { error: 'Konfigurasi Supabase belum diatur di Runtime variables.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json({ url, anonKey }, { headers: { 'Cache-Control': 'no-store' } });
}
