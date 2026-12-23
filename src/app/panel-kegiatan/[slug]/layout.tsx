import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Panel Pengelola Kegiatan — SMA Negeri 1 Gianyar (DOSMAN)',
  robots: { index: false, follow: false },
};

export default function EventPanelLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
