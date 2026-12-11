import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/cinzel';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
    icon: '/images/logo-dosman.webp?v=3',
    apple: '/images/logo-dosman.webp?v=3',
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'SMA Negeri 1 Gianyar (DOSMAN)',
    title: 'SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti',
    description:
      'Website Resmi SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti. Informasi berita, prestasi siswa, ekstrakurikuler, dan layanan digital sekolah.',
    images: [
      {
        url: '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png',
        alt: 'SMA Negeri 1 Gianyar (DOSMAN)',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti',
    description:
      'Website Resmi SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti.',
    images: ['/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png'],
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
