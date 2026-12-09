import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'dosman_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type UserRole = 'superadmin' | 'admin_guru' | 'kontributor_siswa';

export interface SessionPayload {
  userId: number;
  username: string;
  name: string;
  role: string;
  unit?: string;
  exp: number;
}

export function normalizeRole(role?: string | null): UserRole {
  if (role === 'superadmin') return 'superadmin';
  if (role === 'kontributor_siswa') return 'kontributor_siswa';
  return 'admin_guru';
}

export function canApproveContent(role?: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'superadmin' || r === 'admin_guru';
}

export function isSuperAdmin(role?: string | null): boolean {
  return normalizeRole(role) === 'superadmin';
}

function getSecret(): string {
  return process.env.SESSION_SECRET || 'dosman-dev-fallback-secret-change-in-prod';
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function createSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAdmin(): Promise<SessionPayload | null> {
  const session = await getAdminSession();
  if (!session) return null;
  return session;
}

export function canManageUnit(role?: string | null, adminUnit?: string | null, contentUnit?: string | null): boolean {
  if (canApproveContent(role)) return true;
  const normalizedAdminUnit = String(adminUnit || '').trim().toLowerCase();
  const normalizedContentUnit = String(contentUnit || '').trim().toLowerCase();
  return Boolean(normalizedAdminUnit) && Boolean(normalizedContentUnit)
    && normalizedAdminUnit === normalizedContentUnit;
}
