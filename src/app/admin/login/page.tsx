import { redirect } from 'next/navigation';
import LoginFormClient from '@/components/LoginFormClient';
import { getAdminSession, getDefaultDashboardPath } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect(getDefaultDashboardPath(session));
  }

  return <LoginFormClient />;
}
