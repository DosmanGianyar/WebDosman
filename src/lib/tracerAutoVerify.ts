import { prisma } from './prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from './localStore';
import { detectDuplicateGroups } from './tracerDuplicates';

export const TRACER_AUTO_VERIFY_SETTING_KEY = 'tracerAutoVerifyConfig';
export const TRACER_AUTO_VERIFY_INTERVAL_MINUTES = 5;
export const TRACER_AUTO_VERIFY_INTERVAL_MS = TRACER_AUTO_VERIFY_INTERVAL_MINUTES * 60 * 1000;

export interface TracerAutoVerifyConfig {
  enabled: boolean;
  intervalMinutes: number;
  updatedAt: string | null;
  updatedBy: string;
  lastRunAt: string | null;
  lastVerifiedCount: number;
  totalAutoVerified: number;
  lastError: string;
}

export interface TracerAutoVerifyStatus {
  config: TracerAutoVerifyConfig;
  schedulerActive: boolean;
  nextRunAt: string | null;
}

interface SchedulerRuntimeState {
  timer: ReturnType<typeof setInterval> | null;
  nextRunAt: string | null;
  running: boolean;
}

const DEFAULT_CONFIG: TracerAutoVerifyConfig = {
  enabled: false,
  intervalMinutes: TRACER_AUTO_VERIFY_INTERVAL_MINUTES,
  updatedAt: null,
  updatedBy: '',
  lastRunAt: null,
  lastVerifiedCount: 0,
  totalAutoVerified: 0,
  lastError: '',
};

const globalForScheduler = globalThis as typeof globalThis & {
  __dosmanTracerAutoVerifyState?: SchedulerRuntimeState;
};

function getSchedulerState(): SchedulerRuntimeState {
  if (!globalForScheduler.__dosmanTracerAutoVerifyState) {
    globalForScheduler.__dosmanTracerAutoVerifyState = {
      timer: null,
      nextRunAt: null,
      running: false,
    };
  }
  return globalForScheduler.__dosmanTracerAutoVerifyState;
}

function normalizeConfig(raw: unknown): TracerAutoVerifyConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  return {
    enabled: obj.enabled === true,
    intervalMinutes: TRACER_AUTO_VERIFY_INTERVAL_MINUTES,
    updatedAt: typeof obj.updatedAt === 'string' && obj.updatedAt ? obj.updatedAt : null,
    updatedBy: typeof obj.updatedBy === 'string' ? obj.updatedBy : '',
    lastRunAt: typeof obj.lastRunAt === 'string' && obj.lastRunAt ? obj.lastRunAt : null,
    lastVerifiedCount:
      typeof obj.lastVerifiedCount === 'number' && Number.isFinite(obj.lastVerifiedCount)
        ? Math.max(0, Math.floor(obj.lastVerifiedCount))
        : 0,
    totalAutoVerified:
      typeof obj.totalAutoVerified === 'number' && Number.isFinite(obj.totalAutoVerified)
        ? Math.max(0, Math.floor(obj.totalAutoVerified))
        : 0,
    lastError: typeof obj.lastError === 'string' ? obj.lastError : '',
  };
}

export async function getTracerAutoVerifyConfig(): Promise<TracerAutoVerifyConfig> {
  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    const rawJson = store.settings?.[TRACER_AUTO_VERIFY_SETTING_KEY];
    if (!rawJson) return { ...DEFAULT_CONFIG };
    try {
      return normalizeConfig(JSON.parse(rawJson));
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  try {
    const row = await prisma.siteSetting.findUnique({
      where: { key: TRACER_AUTO_VERIFY_SETTING_KEY },
    });
    if (!row?.value) return { ...DEFAULT_CONFIG };
    return normalizeConfig(JSON.parse(row.value));
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export async function saveTracerAutoVerifyConfig(config: TracerAutoVerifyConfig): Promise<void> {
  const serialized = JSON.stringify(config);
  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    store.settings[TRACER_AUTO_VERIFY_SETTING_KEY] = serialized;
    writeLocalStore(store);
    return;
  }

  await prisma.siteSetting.upsert({
    where: { key: TRACER_AUTO_VERIFY_SETTING_KEY },
    update: { value: serialized },
    create: { key: TRACER_AUTO_VERIFY_SETTING_KEY, value: serialized },
  });
}

export function syncTracerAutoVerifyTimer(enabled: boolean): void {
  const state = getSchedulerState();
  if (state.timer) {
    clearInterval(state.timer);
    state.timer = null;
  }

  if (!enabled) {
    state.nextRunAt = null;
    return;
  }

  state.nextRunAt = new Date(Date.now() + TRACER_AUTO_VERIFY_INTERVAL_MS).toISOString();
  const timer = setInterval(() => {
    void runTracerAutoVerifyCycle({ source: 'cron' });
  }, TRACER_AUTO_VERIFY_INTERVAL_MS);
  timer.unref?.();
  state.timer = timer;
}

export async function runTracerAutoVerifyCycle(options?: {
  source?: 'cron' | 'manual';
}): Promise<{
  skipped: boolean;
  reason?: string;
  verifiedCount: number;
  status: TracerAutoVerifyStatus;
}> {
  const state = getSchedulerState();
  const currentConfig = await getTracerAutoVerifyConfig();

  if (!currentConfig.enabled) {
    syncTracerAutoVerifyTimer(false);
    return {
      skipped: true,
      reason: 'disabled',
      verifiedCount: 0,
      status: {
        config: currentConfig,
        schedulerActive: false,
        nextRunAt: null,
      },
    };
  }

  if (state.running) {
    return {
      skipped: true,
      reason: 'already_running',
      verifiedCount: 0,
      status: {
        config: currentConfig,
        schedulerActive: Boolean(state.timer),
        nextRunAt: state.nextRunAt,
      },
    };
  }

  state.running = true;
  const nowIso = new Date().toISOString();
  let verifiedCount = 0;
  let skippedDuplicateCount = 0;

  try {
    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.alumniTracers || [];
      const dupMap = detectDuplicateGroups(list);
      const updatedList = list.map((item) => {
        if (item.status !== 'pending') return item;
        if (dupMap.has(item.id)) {
          skippedDuplicateCount += 1;
          return item;
        }
        verifiedCount += 1;
        return {
          ...item,
          status: 'verified',
          reviewedBy: 'Cron Auto-Verif (5 Menit)',
          reviewedAt: nowIso,
          updatedAt: nowIso,
        };
      });
      if (verifiedCount > 0) {
        store.alumniTracers = updatedList;
        writeLocalStore(store);
      }
    } else {
      const activeRows = await prisma.alumniTracer.findMany({
        where: { status: { not: 'rejected' } },
        select: {
          id: true,
          fullName: true,
          graduationYear: true,
          phone: true,
          email: true,
          nisn: true,
          status: true,
        },
      });
      const dupMap = detectDuplicateGroups(activeRows);
      const pendingRows = activeRows.filter((r) => r.status === 'pending');
      const safePendingIds = pendingRows
        .filter((r) => !dupMap.has(r.id))
        .map((r) => r.id);
      skippedDuplicateCount = pendingRows.length - safePendingIds.length;

      if (safePendingIds.length > 0) {
        const result = await prisma.alumniTracer.updateMany({
          where: { id: { in: safePendingIds }, status: 'pending' },
          data: {
            status: 'verified',
            reviewedBy: 'Cron Auto-Verif (5 Menit)',
            reviewedAt: new Date(nowIso),
          },
        });
        verifiedCount = result.count;
      }
    }

    if (skippedDuplicateCount > 0) {
      console.log(
        `[TracerAutoVerify] Skipped ${skippedDuplicateCount} pending record(s) due to potential duplicate detection.`
      );
    }

    const nextConfig: TracerAutoVerifyConfig = {
      ...currentConfig,
      lastRunAt: nowIso,
      lastVerifiedCount: verifiedCount,
      totalAutoVerified: currentConfig.totalAutoVerified + verifiedCount,
      lastError: '',
    };
    await saveTracerAutoVerifyConfig(nextConfig);

    if (state.timer) {
      state.nextRunAt = new Date(Date.now() + TRACER_AUTO_VERIFY_INTERVAL_MS).toISOString();
    }

    if (options?.source === 'cron' && verifiedCount > 0) {
      console.log(
        `[TracerAutoVerify] Verified ${verifiedCount} pending tracer study submission(s) at ${nowIso}`
      );
    }

    return {
      skipped: false,
      verifiedCount,
      status: {
        config: nextConfig,
        schedulerActive: Boolean(state.timer),
        nextRunAt: state.nextRunAt,
      },
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Gagal menjalankan cron verifikasi.';
    console.error('[TracerAutoVerify] Cycle error:', err);
    const failedConfig: TracerAutoVerifyConfig = {
      ...currentConfig,
      lastRunAt: nowIso,
      lastError: errMsg,
    };
    try {
      await saveTracerAutoVerifyConfig(failedConfig);
    } catch {
      // ignore nested save error
    }
    if (state.timer) {
      state.nextRunAt = new Date(Date.now() + TRACER_AUTO_VERIFY_INTERVAL_MS).toISOString();
    }
    return {
      skipped: false,
      verifiedCount: 0,
      status: {
        config: failedConfig,
        schedulerActive: Boolean(state.timer),
        nextRunAt: state.nextRunAt,
      },
    };
  } finally {
    state.running = false;
  }
}

export async function setTracerAutoVerifyEnabled(
  enabled: boolean,
  actor: string
): Promise<TracerAutoVerifyStatus> {
  const current = await getTracerAutoVerifyConfig();
  const nextConfig: TracerAutoVerifyConfig = {
    ...current,
    enabled,
    intervalMinutes: TRACER_AUTO_VERIFY_INTERVAL_MINUTES,
    updatedAt: new Date().toISOString(),
    updatedBy: actor,
    lastError: '',
  };
  await saveTracerAutoVerifyConfig(nextConfig);
  syncTracerAutoVerifyTimer(enabled);
  const state = getSchedulerState();
  return {
    config: nextConfig,
    schedulerActive: Boolean(state.timer),
    nextRunAt: state.nextRunAt,
  };
}

export async function getTracerAutoVerifyStatus(): Promise<TracerAutoVerifyStatus> {
  const config = await getTracerAutoVerifyConfig();
  const state = getSchedulerState();
  if (config.enabled && !state.timer) {
    syncTracerAutoVerifyTimer(true);
  } else if (!config.enabled && state.timer) {
    syncTracerAutoVerifyTimer(false);
  }
  return {
    config,
    schedulerActive: Boolean(state.timer),
    nextRunAt: state.nextRunAt,
  };
}

export async function initTracerAutoVerifyScheduler(): Promise<void> {
  try {
    const status = await getTracerAutoVerifyStatus();
    if (status.config.enabled) {
      console.log(
        `[TracerAutoVerify] Scheduler active (every ${TRACER_AUTO_VERIFY_INTERVAL_MINUTES} minutes)`
      );
    }
  } catch (err) {
    console.error('[TracerAutoVerify] Init failed:', err);
  }
}
