import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/cinzel';
import './globals.css';
import { DEFAULT_POST_COVER_IMAGE } from '@/lib/postDefaults';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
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
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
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
        url: DEFAULT_POST_COVER_IMAGE,
        alt: 'SMA Negeri 1 Gianyar (DOSMAN)',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti',
    description:
      'Website Resmi SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti.',
    images: [DEFAULT_POST_COVER_IMAGE],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const schoolJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HighSchool',
    name: 'SMA Negeri 1 Gianyar (DOSMAN)',
    alternateName: 'DOSMAN',
    url: SITE_URL,
    logo: `${SITE_URL}/icon-192x192.png`,
    image: `${SITE_URL}${DEFAULT_POST_COVER_IMAGE}`,
    description:
      'Website Resmi SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti. Sekolah menengah atas negeri unggulan di Kabupaten Gianyar, Bali.',
    telephone: '(0361) 943034',
    email: 'sman1.gianyar1963@gmail.com',
    foundingDate: '1963',
    hasMap: 'https://maps.app.goo.gl/DHAGwqpHPJN4GWdC8?g_st=ac',
    sameAs: [
      'https://www.instagram.com/humasdosman/',
      'https://www.facebook.com/share/19mrqaVgRg/',
      'https://www.tiktok.com/@humas_dosman?_r=1&_t=ZS-9BlbVgmuHB6',
      'https://youtube.com/@dosmangianyar632?si=FccUrdsukYznjG4d',
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Jl. Ratna, Tegal Tugu',
      addressLocality: 'Gianyar',
      addressRegion: 'Bali',
      postalCode: '80515',
      addressCountry: 'ID',
    },
  };

  return (
    <html lang="id" className="scroll-smooth">
      <body className="min-h-screen bg-white font-sans antialiased text-slate-800 selection:bg-[#058fd3]/20 selection:text-[#16163f]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schoolJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
