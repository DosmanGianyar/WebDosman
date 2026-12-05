import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jakarta',
});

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
    <html lang="id" className={`scroll-smooth ${jakarta.variable}`}>
      <body className="min-h-screen bg-white font-sans antialiased text-slate-800 selection:bg-[#058fd3]/20 selection:text-[#16163f]">
        {children}
      </body>
    </html>
  );
}
