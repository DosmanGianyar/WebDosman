import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Login Portal — SMA Negeri 1 Gianyar (DOSMAN)',
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
