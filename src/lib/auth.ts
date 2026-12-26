import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { getIronSession, type SessionOptions } from 'iron-session';
import { cookies } from 'next/headers';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { prisma } from '@/lib/prisma';
import {
  canApproveContent,
  canManageAchievementPosts,
  canManageEditorialAndOrgs,
  canManageGlobalAdmin,
  canModerateAllContent,
  canModerateScopedItem,
  getDefaultDashboardPath,
  isArticleAdmin,
  isEventAdmin,
  isOsisUnit,
  isScopedPembina,
  isSuperAdmin,
  normalizeRole,
  resolvePostUnit,
  type UserRole,
} from '@/lib/roles';
import { matchesAnyUnit } from '@/lib/simak';

export {
  canApproveContent,
  canManageAchievementPosts,
  canManageEditorialAndOrgs,
  canManageGlobalAdmin,
  canModerateAllContent,
  canModerateScopedItem,
  getDefaultDashboardPath,
  isArticleAdmin,
  isEventAdmin,
  isOsisUnit,
  isScopedPembina,
  isSuperAdmin,
  normalizeRole,
  resolvePostUnit,
  type UserRole,
};

export const SESSION_COOKIE_NAME = 'dosman_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 hari
const SESSION_IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000; // 2 jam tidak aktif otomatis keluar
const LAST_SEEN_TOUCH_MS = 5 * 60 * 1000; // perbarui aktivitas tiap 5 menit
const DEV_FALLBACK_SECRET = 'dosman-dev-only-session-secret-do-not-use-in-production-32bytes';

let warnedDevSecret = false;

export interface SessionPayload {
  userId: number;
  username: string;
  name: string;
  role: string;
  unit?: string;
  externalRole?: string;
  externalSource?: string;
  managedEventId?: number | null;
  managedEventSlug?: string;
  exp: number;
  sessionId?: string;
}

interface IronSessionCookieData {
  sid?: string;
  st?: string;
  uid?: number;
}

function getSessionSecret(): string {
  const configured = String(process.env.SESSION_SECRET || '').trim();
  if (configured.length >= 32) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'SESSION_SECRET wajib diatur minimal 32 karakter di lingkungan produksi.'
    );
  }
  if (!warnedDevSecret) {
    warnedDevSecret = true;
    console.warn(
      '[auth] SESSION_SECRET belum diatur/kurang dari 32 karakter; memakai secret khusus development lokal.'
    );
  }
  return DEV_FALLBACK_SECRET;
}

function isCookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  return process.env.NODE_ENV === 'production';
}

function getIronSessionOptions(): SessionOptions {
  return {
    cookieName: SESSION_COOKIE_NAME,
    password: getSessionSecret(),
    ttl: SESSION_MAX_AGE_SECONDS,
    cookieOptions: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isCookieSecure(),
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
  };
}

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function safeHashEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createUserSession(
  user: {
    id: number;
    username: string;
    name: string;
    role: string;
    unit?: string;
  },
  meta?: { ipAddress?: string; userAgent?: string }
): Promise<{ sessionId: string; expiresAt: Date }> {
  const sessionId = crypto.randomBytes(16).toString('hex');
  const sessionToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(sessionToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);
  const ipAddress = String(meta?.ipAddress || '').slice(0, 64);
  const userAgent = String(meta?.userAgent || '').slice(0, 255);

  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    const nowMs = now.getTime();
    store.sessions = store.sessions.filter(
      (s) => Date.parse(s.expiresAt) > nowMs && !s.revokedAt
    );
    store.sessions.unshift({
      id: sessionId,
      userId: user.id,
      tokenHash,
      userAgent,
      ipAddress,
      expiresAt: expiresAt.toISOString(),
      lastSeenAt: now.toISOString(),
      revokedAt: null,
      createdAt: now.toISOString(),
    });
    writeLocalStore(store);
  } else {
    await prisma.userSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        tokenHash,
        userAgent,
        ipAddress,
        expiresAt,
        lastSeenAt: now,
      },
    });
    // Bersihkan sesi kadaluarsa secara non-blocking
    prisma.userSession
      .deleteMany({
        where: {
          expiresAt: { lt: now },
        },
      })
      .catch(() => {});
  }

  const cookieStore = await cookies();
  const iron = await getIronSession<IronSessionCookieData>(cookieStore, getIronSessionOptions());
  iron.sid = sessionId;
  iron.st = sessionToken;
  iron.uid = user.id;
  await iron.save();

  return { sessionId, expiresAt };
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawCookie) return null;

    const iron = await getIronSession<IronSessionCookieData>(cookieStore, getIronSessionOptions());
    if (!iron.sid || !iron.st || !iron.uid) {
      return null;
    }

    const expectedHash = hashSessionToken(iron.st);
    const now = new Date();

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const record = store.sessions.find((s) => s.id === iron.sid);
      if (!record || record.userId !== iron.uid || record.revokedAt) {
        return null;
      }
      const expMs = Date.parse(record.expiresAt);
      if (Number.isNaN(expMs) || expMs <= now.getTime()) {
        return null;
      }
      const lastSeenMs = Date.parse(record.lastSeenAt || record.createdAt);
      if (!Number.isNaN(lastSeenMs) && now.getTime() - lastSeenMs > SESSION_IDLE_TIMEOUT_MS) {
        record.revokedAt = now.toISOString();
        writeLocalStore(store);
        return null;
      }
      if (!safeHashEqual(expectedHash, record.tokenHash)) {
        return null;
      }
      const user = store.users.find((u) => u.id === record.userId);
      if (!user || user.isActive === false) {
        return null;
      }
      if (Number.isNaN(lastSeenMs) || now.getTime() - lastSeenMs > LAST_SEEN_TOUCH_MS) {
        record.lastSeenAt = now.toISOString();
        writeLocalStore(store);
      }

      return {
        userId: user.id,
        username: user.username,
        name: user.name,
        role: normalizeRole(user.role),
        unit: user.unit || '',
        externalRole: user.externalRole || '',
        externalSource: user.externalSource || '',
        managedEventId: user.managedEventId ?? null,
        managedEventSlug: user.managedEventSlug || '',
        exp: Math.floor(expMs / 1000),
        sessionId: record.id,
      };
    }

    const record = await prisma.userSession.findUnique({
      where: { id: iron.sid },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            role: true,
            unit: true,
            externalRole: true,
            externalSource: true,
            isActive: true,
            managedEventId: true,
            managedEvent: {
              select: {
                id: true,
                slug: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (
      !record ||
      record.userId !== iron.uid ||
      record.revokedAt !== null ||
      record.expiresAt.getTime() <= now.getTime() ||
      !record.user ||
      record.user.isActive === false
    ) {
      return null;
    }

    if (!safeHashEqual(expectedHash, record.tokenHash)) {
      return null;
    }

    if (now.getTime() - record.lastSeenAt.getTime() > SESSION_IDLE_TIMEOUT_MS) {
      prisma.userSession
        .update({
          where: { id: record.id },
          data: { revokedAt: now },
        })
        .catch(() => {});
      return null;
    }

    if (now.getTime() - record.lastSeenAt.getTime() > LAST_SEEN_TOUCH_MS) {
      prisma.userSession
        .update({
          where: { id: record.id },
          data: { lastSeenAt: now },
        })
        .catch(() => {});
    }

    return {
      userId: record.user.id,
      username: record.user.username,
      name: record.user.name,
      role: normalizeRole(record.user.role),
      unit: record.user.unit || '',
      externalRole: record.user.externalRole || '',
      externalSource: record.user.externalSource || '',
      managedEventId: record.user.managedEventId ?? null,
      managedEventSlug: record.user.managedEvent?.slug || '',
      exp: Math.floor(record.expiresAt.getTime() / 1000),
      sessionId: record.id,
    };
  } catch {
    return null;
  }
}

/**
 * Guard untuk seluruh API CMS Web (/admin & /kontributor).
 * Secara eksplisit menolak role `admin_kegiatan` agar pengelola perlombaan
 * 100% terisolasi dan tidak dapat mengakses endpoint CMS Web.
 */
export async function requireAdmin(): Promise<SessionPayload | null> {
  const session = await getAdminSession();
  if (!session) return null;
  if (isEventAdmin(session.role)) return null;
  return session;
}

/**
 * Guard khusus untuk Panel Admin Kegiatan (/panel-kegiatan/[slug] & /api/event-panel/[slug]/*).
 * Mengizinkan:
 * - `admin_kegiatan` HANYA untuk kegiatan yang terikat pada `managedEventId` miliknya (dan kegiatan aktif).
 * - `superadmin` Web sebagai mode pengawas/darurat lintas kegiatan.
 */
export async function requireEventAdmin(slugOrEventId: string | number): Promise<{
  session: SessionPayload;
  event: {
    id: number;
    slug: string;
    name: string;
    isActive: boolean;
  };
  isSupervisorMode: boolean;
} | null> {
  const session = await getAdminSession();
  if (!session) return null;

  const role = normalizeRole(session.role);
  if (role !== 'admin_kegiatan' && role !== 'superadmin') {
    return null;
  }

  if (isLocalFallbackMode()) {
    return null;
  }

  const event =
    typeof slugOrEventId === 'number'
      ? await prisma.competitionEvent.findUnique({
          where: { id: slugOrEventId },
          select: { id: true, slug: true, name: true, isActive: true },
        })
      : await prisma.competitionEvent.findUnique({
          where: { slug: String(slugOrEventId || '').trim().toLowerCase() },
          select: { id: true, slug: true, name: true, isActive: true },
        });

  if (!event) return null;

  if (role === 'superadmin') {
    return { session, event, isSupervisorMode: true };
  }

  if (!event.isActive) return null;
  if (!session.managedEventId || session.managedEventId !== event.id) {
    return null;
  }

  return { session, event, isSupervisorMode: false };
}

export async function revokeAllUserSessions(
  userId: number,
  exceptSessionId?: string
): Promise<number> {
  const now = new Date();
  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    let count = 0;
    const nowIso = now.toISOString();
    for (const session of store.sessions) {
      if (
        session.userId === userId &&
        !session.revokedAt &&
        (!exceptSessionId || session.id !== exceptSessionId)
      ) {
        session.revokedAt = nowIso;
        count++;
      }
    }
    if (count > 0) {
      writeLocalStore(store);
    }
    return count;
  }

  const res = await prisma.userSession.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
    },
    data: { revokedAt: now },
  });
  return res.count;
}

export async function destroyCurrentSession(options?: {
  allDevices?: boolean;
}): Promise<void> {
  try {
    const cookieStore = await cookies();
    const iron = await getIronSession<IronSessionCookieData>(cookieStore, getIronSessionOptions());
    const sid = iron.sid;
    const uid = iron.uid;

    if (options?.allDevices && uid) {
      await revokeAllUserSessions(uid);
    } else if (sid) {
      if (isLocalFallbackMode()) {
        const store = readLocalStore();
        const target = store.sessions.find((s) => s.id === sid);
        if (target && !target.revokedAt) {
          target.revokedAt = new Date().toISOString();
          writeLocalStore(store);
        }
      } else {
        await prisma.userSession
          .updateMany({
            where: { id: sid, revokedAt: null },
            data: { revokedAt: new Date() },
          })
          .catch(() => {});
      }
    }

    iron.destroy();
  } catch {
    // Jika cookie lama tidak valid, tetap hapus cookie secara manual
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
  }
}

export function canManageUnit(
  role?: string | null,
  adminUnit?: string | null,
  contentUnit?: string | null,
  externalRole?: string | null
): boolean {
  if (canManageGlobalAdmin(role, adminUnit, externalRole)) return true;
  return matchesAnyUnit(adminUnit, contentUnit);
}

export function canModerateItem(
  session: Pick<SessionPayload, 'userId' | 'role' | 'unit' | 'externalRole'>,
  item: {
    authorId?: number | null;
    unit?: string | null;
    authorName?: string | null;
    album?: string | null;
  }
): boolean {
  return canModerateScopedItem(session, item);
}
