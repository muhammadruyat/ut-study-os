import SectionTabs from '@/components/section-tabs';

const TABS = [
  { href: '/waktu-dana', label: 'Time-Blocking' },
  { href: '/waktu-dana/dana', label: 'Dana Kuliah' },
];

export default function WaktuDanaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className='space-y-4'>
      <SectionTabs label='Bagian Waktu dan Dana' tabs={TABS} />
      {children}
    </div>
  );
}
