'use client';

import React, { useState } from 'react';
import { RefreshCw, CheckCircle2, AlertCircle, Clock, X, Play, MinusCircle, ShieldCheck } from 'lucide-react';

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

type ModuleStatus = 'idle' | 'queued' | 'running' | 'success' | 'error' | 'skipped';

interface SyncModuleConfig {
  id: 'accounts' | 'staff' | 'extracurriculars' | 'achievements' | 'osis' | 'mpk';
  label: string;
  description: string;
  safetyNote: string;
  endpoint: string;
  body?: Record<string, unknown>;
  summarize: (data: Record<string, unknown>) => string;
}

// Daftar modul sinkronisasi SIMAK terpadu — modul baru di masa depan cukup ditambahkan di array ini
const SIMAK_SYNC_MODULES: SyncModuleConfig[] = [
  {
    id: 'accounts',
    label: 'Akun Pengelola, Pembina & Ketua',
    description: 'Menyinkronkan akun login pengelola konten ekstra, OSIS, MPK, dan pembina',
    safetyNote:
      'Akun manual web & Super Admin aman. Akun asal SIMAK yang nonaktif di SIMAK akan dinonaktifkan otomatis.',
    endpoint: '/api/sync/simak',
    summarize: (d) =>
      `${Number(d.extras || 0)} unit • ${Number(d.created || 0)} baru • ${Number(d.updated || 0)} diperbarui • ${Number(d.deactivated || 0)} nonaktif`,
  },
  {
    id: 'staff',
    label: 'Profil Guru & Pegawai',
    description: 'Menyinkronkan nama, mapel/bidang, urutan tahun lahir NIP, & status pensiun (foto manual aman)',
    safetyNote:
      'Foto manual & jabatan struktural lebih tinggi aman. Guru asal SIMAK yang tidak ada di SIMAK dipindah ke status pensiun (tidak dihapus).',
    endpoint: '/api/sync/simak-staff',
    summarize: (d) =>
      `${Number(d.totalSimak || 0)} data • ${Number(d.created || 0)} baru • ${Number(d.updated || 0)} diperbarui • ${Number(d.retired || 0)} pensiun`,
  },
  {
    id: 'extracurriculars',
    label: 'Ekstrakurikuler & Logo',
    description: 'Menyinkronkan daftar ekstrakurikuler aktif, logo, pembina, & ketua ekstra',
    safetyNote:
      'Bagan kepengurusan ekstra tidak disentuh. Nama/pembina/ketua & logo baru dari SIMAK akan diperbarui.',
    endpoint: '/api/sync/simak-extracurriculars',
    summarize: (d) =>
      `${Number(d.totalSimak || 0)} ekstra • ${Number(d.created || 0)} baru • ${Number(d.updated || 0)} diperbarui • ${Number(d.logosUpdated || 0)} logo baru`,
  },
  {
    id: 'achievements',
    label: 'Prestasi Siswa (Foto Dokumentasi)',
    description:
      'Menyinkronkan capaian prestasi terverifikasi & foto dari SIMAK • Otomatis tiap jam via Cron (jika tidak ada data baru dilewati) + bisa manual di sini',
    safetyNote:
      'Foto cover pilihan admin & artikel manual aman. Teks artikel prestasi hasil sinkron SIMAK akan disegarkan mengikuti SIMAK.',
    endpoint: '/api/sync/simak-achievements',
    summarize: (d) =>
      `${Number(d.totalSimak || 0)} prestasi • ${Number(d.created || 0)} baru • ${Number(d.updated || 0)} diperbarui • ${Number(d.skipped || 0)} dilewati • ${Number(d.photosUpdated || 0)} foto`,
  },
  {
    id: 'osis',
    label: 'Pengurus & Bagan OSIS',
    description: 'Menyinkronkan pembina, BPH, & seksi bidang OSIS (foto manual aman)',
    safetyNote:
      'Foto manual pengurus aman & masa bakti lama otomatis diarsipkan. Susunan nama/sekbid masa bakti aktif mengikuti SIMAK.',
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
    safetyNote:
      'Foto manual pengurus aman & masa bakti lama otomatis diarsipkan. Susunan nama/komisi masa bakti aktif mengikuti SIMAK.',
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
  const [hasRun, setHasRun] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [states, setStates] = useState<Record<string, ModuleState>>({});

  function openModal() {
    setHasRun(false);
    setStates({});
    setSelectedIds(new Set());
    setModalOpen(true);
  }

  function toggleModule(id: string) {
    if (running) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    if (running) return;
    setSelectedIds(new Set(SIMAK_SYNC_MODULES.map((m) => m.id)));
  }

  function clearAll() {
    if (running) return;
    setSelectedIds(new Set());
  }

  async function runSelectedSyncs() {
    if (running || selectedIds.size === 0) return;
    setRunning(true);
    setHasRun(true);

    const initial: Record<string, ModuleState> = {};
    for (const mod of SIMAK_SYNC_MODULES) {
      if (selectedIds.has(mod.id)) {
        initial[mod.id] = { status: 'queued', detail: 'Menunggu giliran...' };
      } else {
        initial[mod.id] = { status: 'skipped', detail: 'Tidak dipilih (dilewati)' };
      }
    }
    setStates(initial);

    const payload: SimakSyncCompletePayload = {};

    for (const mod of SIMAK_SYNC_MODULES) {
      if (!selectedIds.has(mod.id)) continue;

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
        onClick={openModal}
        disabled={running}
        title="Pilih dan sinkronkan data dari SIMAK"
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold text-white transition-colors disabled:opacity-60 shrink-0 whitespace-nowrap"
      >
        <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${running ? 'animate-spin' : ''}`} />
        <span>{running ? 'Menyinkronkan...' : 'Sinkron SIMAK'}</span>
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !running && setModalOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#16163f] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <RefreshCw className={`w-4 h-4 text-emerald-400 ${running ? 'animate-spin' : ''}`} />
                <div>
                  <h3 className="text-sm font-bold">Sinkronisasi Terpadu SIMAK</h3>
                  <p className="text-[11px] text-slate-300">
                    Pilih data yang ingin ditarik dari SIMAK sebelum memulai sinkronisasi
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

            {/* Selection toolbar */}
            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">
                Terpilih: <strong className="text-slate-900">{selectedIds.size}</strong> dari{' '}
                {SIMAK_SYNC_MODULES.length} modul
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={selectAll}
                  disabled={running}
                  className="font-semibold text-brand-blue-dark hover:underline disabled:opacity-50"
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  disabled={running}
                  className="font-semibold text-slate-500 hover:text-slate-800 hover:underline disabled:opacity-50"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            <div className="p-5 space-y-2.5 max-h-[65vh] overflow-y-auto">
              {!hasRun && selectedIds.size === 0 && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 flex items-start gap-2 text-[11.5px] text-sky-900">
                  <ShieldCheck className="w-4 h-4 text-[#058fd3] shrink-0 mt-0.5" />
                  <span>
                    Demi keamanan data, semua modul tidak dicentang secara default. Pilih hanya modul yang ingin disinkronkan.
                  </span>
                </div>
              )}

              {SIMAK_SYNC_MODULES.map((mod) => {
                const checked = selectedIds.has(mod.id);
                const st = states[mod.id];
                const status = st?.status || 'idle';

                return (
                  <label
                    key={mod.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 transition-colors ${
                      running ? 'cursor-default' : 'cursor-pointer'
                    } ${
                      status === 'success'
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : status === 'error'
                          ? 'border-rose-200 bg-rose-50/60'
                          : status === 'running'
                            ? 'border-sky-200 bg-sky-50/60'
                            : checked
                              ? 'border-brand-blue/30 bg-sky-50/30 hover:bg-sky-50/60'
                              : 'border-slate-200 bg-slate-50/40 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={running}
                      onChange={() => toggleModule(mod.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                    />

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{mod.label}</span>
                        {status === 'running' && (
                          <RefreshCw className="w-4 h-4 text-sky-600 animate-spin shrink-0" />
                        )}
                        {status === 'success' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {status === 'error' && (
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                        {status === 'queued' && (
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        {status === 'skipped' && (
                          <MinusCircle className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </div>
                      <div
                        className={`text-[11px] leading-snug ${
                          status === 'error'
                            ? 'text-rose-700 font-medium'
                            : status === 'success'
                              ? 'text-emerald-800 font-medium'
                              : 'text-slate-500'
                        }`}
                      >
                        {st?.detail || mod.description}
                      </div>
                      {(status === 'idle' || status === 'queued') && (
                        <div className="text-[10.5px] leading-snug text-amber-800/90 bg-amber-50/70 border border-amber-200/70 rounded-lg px-2 py-1 mt-1">
                          {mod.safetyNote}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                {running
                  ? 'Mohon tunggu hingga modul terpilih selesai...'
                  : hasRun
                    ? 'Sinkronisasi selesai. Semua tab terkait sudah diperbarui.'
                    : 'Centang modul yang ingin disinkronkan lalu klik Mulai.'}
              </span>
              <div className="flex items-center gap-2">
                {!running && (
                  <>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {hasRun ? 'Tutup' : 'Batal'}
                    </button>
                    <button
                      type="button"
                      onClick={runSelectedSyncs}
                      disabled={selectedIds.size === 0}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {hasRun
                          ? `Sinkronkan Lagi (${selectedIds.size})`
                          : `Mulai Sinkronisasi (${selectedIds.size})`}
                      </span>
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
