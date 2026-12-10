interface Bucket {
  timestamps: number[];
}

const WINDOW_MS = 15 * 60 * 1000; // 15 menit
const MAX_IP_USER_ATTEMPTS = 5;
const MAX_USER_ATTEMPTS = 10;
const MAX_IP_ATTEMPTS = 20;
const MAX_ENTRIES = 5000;

const failureStore = new Map<string, Bucket>();

function pruneBucket(key: string, now: number): number[] {
  const bucket = failureStore.get(key);
  if (!bucket) return [];
  const active = bucket.timestamps.filter((t) => now - t < WINDOW_MS);
  if (active.length === 0) {
    failureStore.delete(key);
    return [];
  }
  bucket.timestamps = active;
  return active;
}

function cleanupIfLarge(now: number): void {
  if (failureStore.size <= MAX_ENTRIES) return;
  for (const key of failureStore.keys()) {
    pruneBucket(key, now);
  }
}

function normalizeKeyPart(val: string): string {
  return val.trim().toLowerCase().slice(0, 120) || '_empty_';
}

function getKeys(ip: string, username: string) {
  const safeIp = normalizeKeyPart(ip);
  const safeUser = normalizeKeyPart(username);
  return {
    ipKey: `ip:${safeIp}`,
    userKey: `user:${safeUser}`,
    pairKey: `pair:${safeIp}|${safeUser}`,
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

function getRemainingSeconds(timestamps: number[], limit: number, now: number): number {
  if (timestamps.length < limit) return 0;
  const oldest = timestamps[timestamps.length - limit];
  const retryMs = WINDOW_MS - (now - oldest);
  return retryMs > 0 ? Math.max(1, Math.ceil(retryMs / 1000)) : 0;
}

export function checkLoginRateLimit(
  ip: string,
  username: string
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const { ipKey, userKey, pairKey } = getKeys(ip, username);

  const pairWait = getRemainingSeconds(pruneBucket(pairKey, now), MAX_IP_USER_ATTEMPTS, now);
  const userWait = getRemainingSeconds(pruneBucket(userKey, now), MAX_USER_ATTEMPTS, now);
  const ipWait = getRemainingSeconds(pruneBucket(ipKey, now), MAX_IP_ATTEMPTS, now);

  const retryAfterSeconds = Math.max(pairWait, userWait, ipWait);
  return {
    allowed: retryAfterSeconds === 0,
    retryAfterSeconds,
  };
}

export function recordLoginFailure(ip: string, username: string): void {
  const now = Date.now();
  cleanupIfLarge(now);
  const { ipKey, userKey, pairKey } = getKeys(ip, username);

  for (const key of [ipKey, userKey, pairKey]) {
    const active = pruneBucket(key, now);
    active.push(now);
    failureStore.set(key, { timestamps: active });
  }
}

export function clearLoginFailures(ip: string, username: string): void {
  const { userKey, pairKey } = getKeys(ip, username);
  failureStore.delete(pairKey);
  failureStore.delete(userKey);
}
