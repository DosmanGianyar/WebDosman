import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/cinzel';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti',
  description:
    'Website Resmi SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti. Learn, Innovate and Build The Future.',
  keywords: [
    'SMAN 1 Gianyar',
    'DOSMAN',
    'SMA Negeri 1 Gianyar',
    'Widya Wahana Bhakti',
    'SIMAK Dosman',
    'SPMB PPDB Dosman',
  ],
  icons: {
    icon: '/uploads/2022/09/cropped-lOGO-dOSMAN-jpg-depositphotos-bgremover-1.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className="min-h-screen bg-white font-sans antialiased text-slate-800 selection:bg-[#058fd3]/20 selection:text-[#16163f]">
        {children}
      </body>
    </html>
  );
}
