import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Portal Kontributor Siswa — SMA Negeri 1 Gianyar (DOSMAN)',
  robots: { index: false, follow: false },
};

export default function KontributorLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
