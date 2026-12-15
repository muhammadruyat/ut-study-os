import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import type { SaveStatus } from '@/lib/use-autosave';

export default function SaveToast({ status }: { status: SaveStatus }) {
  return (
    <div aria-live='polite' className='pointer-events-none fixed bottom-20 right-4 z-50 md:bottom-4'>
      {status === 'saving' && (
        <span className='inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1.5 text-xs font-medium text-white shadow-lg'>
          <Loader2 size={14} className='animate-spin' aria-hidden /> Menyimpan…
        </span>
      )}
      {status === 'saved' && (
        <span className='inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white shadow-lg'>
          <CheckCircle2 size={14} aria-hidden /> Tersimpan
        </span>
      )}
      {status === 'error' && (
        <span className='inline-flex items-center gap-1.5 rounded-full bg-red-700 px-3 py-1.5 text-xs font-medium text-white shadow-lg'>
          <AlertTriangle size={14} aria-hidden /> Gagal menyimpan, coba lagi
        </span>
      )}
    </div>
  );
}
