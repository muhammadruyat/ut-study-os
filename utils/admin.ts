import { createClient } from '@/utils/supabase/server';
import { isOwnerEmail } from '@/utils/owner';

/**
 * Konteks Owner/Admin untuk Server Component, Server Action, dan Route Handler.
 * Admin = email lolos OWNER_EMAIL (jika diisi) DAN profiles.role = 'admin'.
 */
export async function getAdminContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isOwnerEmail(user.email)) {
    return { supabase, user: null, isAdmin: false, role: null as string | null };
  }

  let { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile) {
    // Akun lama tanpa baris profil: buat dengan nilai default (role = 'admin').
    await supabase.from('profiles').upsert({ id: user.id }, { onConflict: 'id', ignoreDuplicates: true });
    ({ data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle());
  }

  const role = (profile?.role as string | null) ?? null;
  return { supabase, user, isAdmin: role === 'admin', role };
}

export const EXPORT_TABLES = [
  'profiles',
  'semesters',
  'courses',
  'tuton_sessions',
  'module_notes',
  'admin_checklists',
  'daily_blocks',
  'tuition_cashflows',
  'focus_logs',
] as const;

export type ExportTable = (typeof EXPORT_TABLES)[number];
