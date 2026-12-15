import { redirect } from 'next/navigation';
import Sidebar from '@/components/sidebar';
import BottomNav from '@/components/bottom-nav';
import MobileHeader from '@/components/mobile-header';
import { createClient } from '@/utils/supabase/server';

export const runtime = 'edge';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: semester } = await supabase
    .from('semesters')
    .select('semester_number, academic_year')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!semester) redirect('/onboarding');

  const semesterLabel = `Semester ${semester.semester_number} · ${semester.academic_year}`;

  return (
    <div className='min-h-dvh md:flex'>
      <Sidebar semesterLabel={semesterLabel} />
      <div className='min-w-0 flex-1 pb-20 md:pb-0'>
        <MobileHeader semesterLabel={semesterLabel} />
        <main className='mx-auto w-full max-w-6xl p-4 md:p-8'>{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
