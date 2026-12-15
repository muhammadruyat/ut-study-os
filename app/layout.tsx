import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'UT Study & Entrepreneur OS',
  description:
    'Tracker Tuton, target baca BMP, simulasi nilai, dan manajemen waktu untuk mahasiswa Universitas Terbuka.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='id'>
      <body>{children}</body>
    </html>
  );
}
