import TutonTabs from '@/components/tuton-tabs';

export default function TutonLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className='space-y-4'>
      <TutonTabs />
      {children}
    </div>
  );
}
