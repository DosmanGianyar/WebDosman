import crypto from 'crypto';
import { prisma } from './prisma';
import { isLocalFallbackMode, readLocalStore } from './localStore';
import type { AlumniTracerRecordLike } from './tracerStudy';

const RATE_LIMIT_MAP = new Map<string, number[]>();
const SUBMIT_LOCK_MAP = new Map<string, number>();

export function claimSubmitLock(fingerprint: string, ttlMs = 15_000): boolean {
  const now = Date.now();
  for (const [k, exp] of SUBMIT_LOCK_MAP.entries()) {
    if (exp <= now) SUBMIT_LOCK_MAP.delete(k);
  }
  const existingExp = SUBMIT_LOCK_MAP.get(fingerprint);
  if (existingExp && existingExp > now) {
    return false;
  }
  SUBMIT_LOCK_MAP.set(fingerprint, now + ttlMs);
  return true;
}

export function generateEditToken(): string {
  return `DOSMAN-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

export function hashEditToken(token: string): string {
  const normalized = token.trim().toUpperCase();
  if (!normalized) return '';
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function verifyEditTokenHash(plainToken: string, storedHash: string): boolean {
  if (!plainToken || !storedHash) return false;
  const candidate = Buffer.from(hashEditToken(plainToken), 'utf8');
  const expected = Buffer.from(storedHash, 'utf8');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}

export function checkRateLimit(
  bucketKey: string,
  maxHits: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const recent = (RATE_LIMIT_MAP.get(bucketKey) || []).filter((ts) => ts > cutoff);
  if (recent.length >= maxHits) {
    RATE_LIMIT_MAP.set(bucketKey, recent);
    return { allowed: false, remaining: 0 };
  }
  recent.push(now);
  RATE_LIMIT_MAP.set(bucketKey, recent);
  return { allowed: true, remaining: Math.max(0, maxHits - recent.length) };
}

/** Menghindari Excel CSV formula injection dan menerapkan quoting RFC-4180. */
export function escapeCsvCell(raw: unknown): string {
  let str = String(raw ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function getVerifiedAlumniForPublic(): Promise<AlumniTracerRecordLike[]> {
  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    return (store.alumniTracers || [])
      .filter((row) => row.status === 'verified')
      .sort((a, b) => b.graduationYear - a.graduationYear || b.id - a.id);
  }

  try {
    return await prisma.alumniTracer.findMany({
      where: { status: 'verified' },
      orderBy: [{ graduationYear: 'desc' }, { createdAt: 'desc' }],
    });
  } catch {
    return [];
  }
}

export async function getAllAlumniForAdmin(): Promise<AlumniTracerRecordLike[]> {
  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    return [...(store.alumniTracers || [])].sort((a, b) => b.id - a.id);
  }

  try {
    return await prisma.alumniTracer.findMany({
      orderBy: [{ createdAt: 'desc' }],
    });
  } catch {
    return [];
  }
}
