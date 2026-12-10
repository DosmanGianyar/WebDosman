import { redirect } from 'next/navigation';
import LoginFormClient from '@/components/LoginFormClient';
import { canApproveContent, getAdminSession, normalizeRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    const role = normalizeRole(session.role);
    redirect(canApproveContent(role) ? '/admin' : '/kontributor');
  }

  return <LoginFormClient />;
}
