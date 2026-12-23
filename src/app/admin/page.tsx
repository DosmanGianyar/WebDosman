import React from 'react';
import { redirect } from 'next/navigation';
import {
  canApproveContent,
  canManageGlobalAdmin,
  getAdminSession,
  getDefaultDashboardPath,
  isEventAdmin,
  isScopedPembina,
  normalizeRole,
} from '@/lib/auth';
import { getGalleries, getPosts, getSiteSettings } from '@/lib/data';
import { isLocalFallbackMode, readLocalStore } from '@/lib/localStore';
import { prisma } from '@/lib/prisma';
import { matchesAnyUnit } from '@/lib/simak';
import AdminDashboardClient, { type AdminUserDTO } from '@/components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/login');
  }

  const role = normalizeRole(session.role);
  if (isEventAdmin(role)) {
    redirect(getDefaultDashboardPath(session));
  }
  const canApprove = canApproveContent(role);
  if (!canApprove) {
    redirect('/kontributor');
  }
  const scopedPembina = isScopedPembina(role, session.unit, session.externalRole);
  const globalAdmin = canManageGlobalAdmin(role, session.unit, session.externalRole);
  const localMode = isLocalFallbackMode();

  const [posts, galleries, settings, subscribersRaw, usersRaw] = await Promise.all([
    getPosts({ limit: 200, includeDrafts: true }),
    getGalleries({ includeUnpublished: true }),
    getSiteSettings(),
    globalAdmin
      ? localMode
        ? Promise.resolve(
            readLocalStore().subscribers.map((s) => ({
              id: s.id,
              email: s.email,
              name: s.name,
              message: s.message,
              createdAt: s.createdAt,
            }))
          )
        : prisma.subscriber
            .findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
            .then((rows) =>
              rows.map((s) => ({
                id: s.id,
                email: s.email,
                name: s.name,
                message: s.message,
                createdAt: s.createdAt.toISOString(),
              }))
            )
            .catch(() => [])
      : Promise.resolve([]),
    canApprove
      ? localMode
        ? Promise.resolve(
            readLocalStore().users
              .filter((u) =>
                scopedPembina
                  ? normalizeRole(u.role) === 'kontributor_siswa' &&
                    matchesAnyUnit(session.unit, u.unit)
                  : true
              )
              .map((u) => ({
                id: u.id,
                username: u.username,
                name: u.name,
                role: normalizeRole(u.role),
                unit: u.unit || '',
                isActive: u.isActive,
                createdAt: u.createdAt,
              }))
          )
        : prisma.adminUser
            .findMany({
              where: scopedPembina
                ? { role: 'kontributor_siswa' }
                : { role: { not: 'admin_kegiatan' } },
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                username: true,
                name: true,
                role: true,
                unit: true,
                isActive: true,
                createdAt: true,
              },
            })
            .then((rows) =>
              rows
                .filter((u) => (scopedPembina ? matchesAnyUnit(session.unit, u.unit) : true))
                .map((u) => ({
                  id: u.id,
                  username: u.username,
                  name: u.name,
                  role: normalizeRole(u.role),
                  unit: u.unit || '',
                  isActive: u.isActive,
                  createdAt: u.createdAt.toISOString(),
                }))
            )
            .catch(() => [])
      : Promise.resolve<AdminUserDTO[]>([]),
  ]);

  return (
    <AdminDashboardClient
      adminName={session.name || session.username}
      adminUsername={session.username}
      adminRole={role}
      adminUnit={session.unit || ''}
      adminExternalRole={session.externalRole || ''}
      adminExternalSource={session.externalSource || ''}
      adminUserId={session.userId}
      initialPosts={posts}
      initialGalleries={galleries}
      initialSettings={settings}
      initialSubscribers={subscribersRaw}
      initialUsers={usersRaw}
    />
  );
}
