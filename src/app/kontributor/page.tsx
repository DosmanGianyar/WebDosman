import React from 'react';
import { redirect } from 'next/navigation';
import {
  canApproveContent,
  getAdminSession,
  getDefaultDashboardPath,
  isEventAdmin,
  normalizeRole,
} from '@/lib/auth';
import { getGalleries, getPosts, getSiteSettings } from '@/lib/data';
import AdminDashboardClient from '@/components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function KontributorPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/login');
  }

  const role = normalizeRole(session.role);
  if (isEventAdmin(role)) {
    redirect(getDefaultDashboardPath(session));
  }
  if (canApproveContent(role)) {
    redirect('/admin');
  }

  const [posts, galleries, settings] = await Promise.all([
    getPosts({ limit: 200, includeDrafts: true }),
    getGalleries({ includeUnpublished: true }),
    getSiteSettings(),
  ]);

  return (
    <AdminDashboardClient
      adminName={session.name || session.username}
      adminUsername={session.username}
      adminRole={role}
      adminUnit={session.unit || ''}
      adminExternalSource={session.externalSource || ''}
      adminUserId={session.userId}
      initialPosts={posts}
      initialGalleries={galleries}
      initialSettings={settings}
      initialSubscribers={[]}
      initialUsers={[]}
    />
  );
}
