'use client';

import React, { useState } from 'react';
import { RefreshCw, CheckCircle2, AlertCircle, Clock, X } from 'lucide-react';

export interface SimakSyncCompletePayload {
  osisSerialized?: string;
  mpkSerialized?: string;
  accountsResult?: {
    created: number;
    updated: number;
    deactivated: number;
    extras: number;
    syncedAt: string;
  };
}

interface SimakSyncCenterButtonProps {
  onComplete: (payload: SimakSyncCompletePayload) => Promise<void> | void;
}

type ModuleStatus = 'idle' | 'running' | 'success' | 'error';

interface SyncModuleConfig {
  id: 'accounts' | 'staff' | 'extracurriculars' | 'osis' | 'mpk';
  label: string;
  description: string;
  endpoint: string;
  body?: Record<string, unknown>;
  summarize: (data: Record<string, unknown>) => string;
}

// Daftar modul sinkronisasi SIMAK terpadu — modul baru di masa depan cukup ditambahkan di array ini
const SIMAK_SYNC_MODULES: SyncModuleConfig[] = [
  {
    id: 'accounts',
    label: 'Akun Pengelola, Pembina & Ketua',
    description: 'Menyinkronkan akun login pengelola konten ekstra, OSIS, dan pembina',
    endpoint: '/api/sync/simak',
    summarize: (d) =>
      `${Number(d.extras || 0)} unit • ${Number(d.created || 0)} baru • ${Number(d.updated || 0)} diperbarui • ${Number(d.deactivated || 0)} nonaktif`,
  },
  {
    id: 'staff',
    label: 'Profil Guru & Pegawai',
    description: 'Menyinkronkan nama, mapel/bidang, urutan tahun lahir NIP, & status pensiun (foto manual aman)',
    endpoint: '/api/sync/simak-staff',
    summarize: (d) =>
      `${Number(d.totalSimak || 0)} data • ${Number(d.created || 0)} baru • ${Number(d.updated || 0)} diperbarui • ${Number(d.retired || 0)} pensiun`,
  },
  {
    id: 'extracurriculars',
    label: 'Ekstrakurikuler & Logo',
    description: 'Menyinkronkan daftar ekstrakurikuler aktif, logo, pembina, & ketua ekstra',
    endpoint: '/api/sync/simak-extracurriculars',
    summarize: (d) =>
      `${Number(d.totalSimak || 0)} ekstra • ${Number(d.created || 0)} baru • ${Number(d.updated || 0)} diperbarui • ${Number(d.logosUpdated || 0)} logo baru`,
  },
  {
    id: 'osis',
    label: 'Pengurus & Bagan OSIS',
    description: 'Menyinkronkan pembina, BPH, & seksi bidang OSIS (foto manual aman)',
    endpoint: '/api/sync/simak-student-org',
    body: { orgType: 'osis' },
    summarize: (d) => {
      const st = (d.stats || {}) as Record<string, unknown>;
      return `${Number(st.advisors || 0)} pembina • ${Number(st.executives || 0)} BPH • ${Number(st.divisions || 0)} sekbid (${Number(st.totalMembers || 0)} siswa)`;
    },
  },
  {
    id: 'mpk',
    label: 'Pengurus & Bagan MPK',
    description: 'Menyinkronkan pembina, BPH, & komisi MPK (foto manual aman)',
    endpoint: '/api/sync/simak-student-org',
    body: { orgType: 'mpk' },
    summarize: (d) => {
      const st = (d.stats || {}) as Record<string, unknown>;
      return `${Number(st.advisors || 0)} pembina • ${Number(st.executives || 0)} BPH • ${Number(st.divisions || 0)} komisi (${Number(st.totalMembers || 0)} siswa)`;
    },
  },
];

interface ModuleState {
  status: ModuleStatus;
  detail: string;
}

export default function SimakSyncCenterButton({ onComplete }: SimakSyncCenterButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [states, setStates] = useState<Record<string, ModuleState>>({});

  async function runAllSyncs() {
    if (running) return;
    setModalOpen(true);
    setRunning(true);

    const initial: Record<string, ModuleState> = {};
    for (const mod of SIMAK_SYNC_MODULES) {
      initial[mod.id] = { status: 'idle', detail: 'Menunggu giliran...' };
    }
    setStates(initial);

    const payload: SimakSyncCompletePayload = {};

    for (const mod of SIMAK_SYNC_MODULES) {
      setStates((prev) => ({
        ...prev,
        [mod.id]: { status: 'running', detail: 'Sedang menarik data dari SIMAK...' },
      }));

      try {
        const res = await fetch(mod.endpoint, {
          method: 'POST',
          ...(mod.body
            ? {
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(mod.body),
              }
            : {}),
        });
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        if (!res.ok) {
          throw new Error(String(data.error || `Gagal (HTTP ${res.status})`));
        }

        if (mod.id === 'accounts') {
          payload.accountsResult = {
            created: Number(data.created || 0),
            updated: Number(data.updated || 0),
            deactivated: Number(data.deactivated || 0),
            extras: Number(data.extras || 0),
            syncedAt: String(data.syncedAt || new Date().toISOString()),
          };
        } else if (mod.id === 'osis' && typeof data.serialized === 'string') {
          payload.osisSerialized = data.serialized;
        } else if (mod.id === 'mpk' && typeof data.serialized === 'string') {
          payload.mpkSerialized = data.serialized;
        }

        setStates((prev) => ({
          ...prev,
          [mod.id]: { status: 'success', detail: mod.summarize(data) },
        }));
      } catch (err) {
        setStates((prev) => ({
          ...prev,
          [mod.id]: {
            status: 'error',
            detail: err instanceof Error ? err.message : 'Gagal menyinkronkan modul ini',
          },
        }));
      }
    }

    try {
      await onComplete(payload);
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={runAllSyncs}
        disabled={running}
        title="Sinkronkan seluruh data (Akun, Guru & Pegawai, Ekstrakurikuler, OSIS, MPK) dari SIMAK"
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white transition-colors disabled:opacity-60"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
        <span>{running ? 'Menyinkronkan...' : 'Sinkron SIMAK'}</span>
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !running && setModalOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#16163f] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <RefreshCw className={`w-4 h-4 text-emerald-400 ${running ? 'animate-spin' : ''}`} />
                <div>
                  <h3 className="text-sm font-bold">Sinkronisasi Terpadu SIMAK</h3>
                  <p className="text-[11px] text-slate-300">
                    Menarik seluruh data sekolah dari SIMAK dalam satu klik
                  </p>
                </div>
              </div>
              {!running && (
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Tutup"
                  className="rounded-lg p-1 text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="p-5 space-y-2.5 max-h-[70vh] overflow-y-auto">
              {SIMAK_SYNC_MODULES.map((mod) => {
                const st = states[mod.id] || { status: 'idle', detail: 'Menunggu...' };
                return (
                  <div
                    key={mod.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 transition-colors ${
                      st.status === 'success'
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : st.status === 'error'
                          ? 'border-rose-200 bg-rose-50/60'
                          : st.status === 'running'
                            ? 'border-sky-200 bg-sky-50/60'
                            : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {st.status === 'running' && (
                        <RefreshCw className="w-4 h-4 text-sky-600 animate-spin" />
                      )}
                      {st.status === 'success' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      )}
                      {st.status === 'error' && <AlertCircle className="w-4 h-4 text-rose-600" />}
                      {st.status === 'idle' && <Clock className="w-4 h-4 text-slate-400" />}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-xs font-bold text-slate-900">{mod.label}</div>
                      <div
                        className={`text-[11px] leading-snug ${
                          st.status === 'error'
                            ? 'text-rose-700 font-medium'
                            : st.status === 'success'
                              ? 'text-emerald-800 font-medium'
                              : 'text-slate-500'
                        }`}
                      >
                        {st.detail}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                {running
                  ? 'Mohon tunggu hingga seluruh modul selesai...'
                  : 'Sinkronisasi selesai. Semua tab sudah diperbarui.'}
              </span>
              <div className="flex items-center gap-2">
                {!running && (
                  <>
                    <button
                      type="button"
                      onClick={runAllSyncs}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Ulangi
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-xl bg-[#16163f] px-4 py-2 text-xs font-bold text-white hover:bg-[#058fd3]"
                    >
                      Tutup
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
