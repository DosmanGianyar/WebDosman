import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { getGalleries, getPosts, getSiteSettings } from '@/lib/data';
import { prisma } from '@/lib/prisma';
import AdminDashboardClient from '@/components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  const [posts, galleries, settings, subscribersRaw] = await Promise.all([
    getPosts({ limit: 200, includeDrafts: true }),
    getGalleries(),
    getSiteSettings(),
    prisma.subscriber
      .findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
      .catch(() => []),
  ]);

  const subscribers = subscribersRaw.map((s) => ({
    id: s.id,
    email: s.email,
    name: s.name,
    message: s.message,
    createdAt: s.createdAt.toISOString(),
  }));

  return (
    <AdminDashboardClient
      adminName={session.name || session.username}
      initialPosts={posts}
      initialGalleries={galleries}
      initialSettings={settings}
      initialSubscribers={subscribers}
    />
  );
}
