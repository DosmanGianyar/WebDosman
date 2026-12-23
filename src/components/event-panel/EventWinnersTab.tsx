'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  Award,
  Save,
  Plus,
  X,
  Loader2,
  RefreshCw,
  Users,
  User,
  Eye,
  CheckCircle2,
  Search,
  Lock,
  Unlock,
  Shield,
} from 'lucide-react';
import { swalConfirm, swalError, swalToast, swalWarning } from '@/lib/swal';
import type { EventDetailDTO } from '@/components/event-panel/types';

interface WinnerBranchRow {
  id: number;
  code: string;
  name: string;
  level: string;
  participantType: string;
  isActive: boolean;
  winnersLocked: boolean;
  winnersLockedAt: string | null;
  winnersLockedBy: string;
}

interface WinnerCandidateRow {
  id: number;
  branchId: number;
  registrationNo: string;
  nisn: string;
  fullName: string;
  teamName: string;
  schoolName: string;
  gradeLevel: string;
  photoUrl: string;
  status: string;
  awardLabel: string;
  certificateIssued: boolean;
  certificateNumber: string;
  members: Array<{ id: number; nisn: string; fullName: string }>;
}

interface WinnerSlot {
  slotKey: string;
  awardLabel: string;
  registrationId: number | '';
  isCore: boolean;
}

const DEFAULT_CORE_RANKS = ['Juara I', 'Juara II', 'Juara III'];
const EXTRA_RANK_SUGGESTIONS = ['Harapan I', 'Harapan II', 'Harapan III', 'Finalis', 'Best Speaker'];

function getRankBadgeStyle(label: string) {
  const low = label.toLowerCase();
  if (low === 'juara i' || low === 'juara 1') {
    return 'bg-amber-100 text-amber-900 border-amber-300';
  }
  if (low === 'juara ii' || low === 'juara 2') {
    return 'bg-slate-200 text-slate-800 border-slate-300';
  }
  if (low === 'juara iii' || low === 'juara 3') {
    return 'bg-orange-100 text-orange-900 border-orange-300';
  }
  return 'bg-sky-50 text-sky-900 border-sky-200';
}

function buildInitialSlots(candidates: WinnerCandidateRow[]): WinnerSlot[] {
  const winners = candidates.filter(
    (c) => c.awardLabel && c.awardLabel.trim().toLowerCase() !== 'peserta'
  );
  const usedIds = new Set<number>();

  const coreSlots: WinnerSlot[] = DEFAULT_CORE_RANKS.map((rank) => {
    const found = winners.find(
      (w) => !usedIds.has(w.id) && w.awardLabel.trim().toLowerCase() === rank.toLowerCase()
    );
    if (found) usedIds.add(found.id);
    return {
      slotKey: `core_${rank}`,
      awardLabel: rank,
      registrationId: found ? found.id : '',
      isCore: true,
    };
  });

  const extraSlots: WinnerSlot[] = winners
    .filter((w) => !usedIds.has(w.id))
    .map((w, idx) => ({
      slotKey: `extra_${w.id}_${idx}`,
      awardLabel: w.awardLabel,
      registrationId: w.id,
      isCore: false,
    }));

  return [...coreSlots, ...extraSlots];
}

function formatLockedAt(iso: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function EventWinnersTab({
  event,
  isSupervisorMode: initialSupervisorMode,
  onOpenWinnerTemplate,
}: {
  event: EventDetailDTO;
  isSupervisorMode: boolean;
  onOpenWinnerTemplate: () => void;
}) {
  const [isSupervisorMode, setIsSupervisorMode] = useState(initialSupervisorMode);
  const [branches, setBranches] = useState<WinnerBranchRow[]>([]);
  const [registrations, setRegistrations] = useState<WinnerCandidateRow[]>([]);
  const [slotsByBranch, setSlotsByBranch] = useState<Record<number, WinnerSlot[]>>({});
  const [dirtyBranches, setDirtyBranches] = useState<Record<number, boolean>>({});
  const [savingBranchId, setSavingBranchId] = useState<number | null>(null);
  const [togglingLockBranchId, setTogglingLockBranchId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [searchBranch, setSearchBranch] = useState('');

  const loadWinnersData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/winners`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data juara');
      if (typeof data.isSupervisorMode === 'boolean') {
        setIsSupervisorMode(data.isSupervisorMode);
      }
      const brs: WinnerBranchRow[] = data.branches || [];
      const regs: WinnerCandidateRow[] = data.registrations || [];
      setBranches(brs);
      setRegistrations(regs);

      const nextSlots: Record<number, WinnerSlot[]> = {};
      for (const b of brs) {
        nextSlots[b.id] = buildInitialSlots(regs.filter((r) => r.branchId === b.id));
      }
      setSlotsByBranch(nextSlots);
      setDirtyBranches({});
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal memuat data juara');
    } finally {
      setLoading(false);
    }
  }, [event.slug]);

  useEffect(() => {
    loadWinnersData();
  }, [loadWinnersData]);

  const regsByBranch = useMemo(() => {
    const map = new Map<number, WinnerCandidateRow[]>();
    for (const r of registrations) {
      const list = map.get(r.branchId) || [];
      list.push(r);
      map.set(r.branchId, list);
    }
    return map;
  }, [registrations]);

  const availableLevels = useMemo(
    () => Array.from(new Set(branches.map((b) => b.level.trim()).filter(Boolean))),
    [branches]
  );

  const visibleBranches = useMemo(() => {
    const q = searchBranch.trim().toLowerCase();
    return branches.filter((b) => {
      if (levelFilter !== 'ALL' && b.level.trim() !== levelFilter) return false;
      if (q && !b.name.toLowerCase().includes(q) && !b.code.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [branches, levelFilter, searchBranch]);

  const savedWinnersList = useMemo(() => {
    const branchMap = new Map(branches.map((b) => [b.id, b]));
    return registrations
      .filter((r) => r.awardLabel && r.awardLabel.trim().toLowerCase() !== 'peserta')
      .map((r) => ({ reg: r, branch: branchMap.get(r.branchId) }))
      .sort((a, b) => {
        const bName = (a.branch?.name || '').localeCompare(b.branch?.name || '');
        if (bName !== 0) return bName;
        return a.reg.awardLabel.localeCompare(b.reg.awardLabel);
      });
  }, [branches, registrations]);

  const branchesWithWinnersCount = useMemo(() => {
    const set = new Set(savedWinnersList.map((x) => x.reg.branchId));
    return set.size;
  }, [savedWinnersList]);

  const updateSlot = (
    branchId: number,
    slotKey: string,
    patch: Partial<Pick<WinnerSlot, 'awardLabel' | 'registrationId'>>
  ) => {
    setSlotsByBranch((prev) => ({
      ...prev,
      [branchId]: (prev[branchId] || []).map((s) =>
        s.slotKey === slotKey ? { ...s, ...patch } : s
      ),
    }));
    setDirtyBranches((prev) => ({ ...prev, [branchId]: true }));
  };

  const addExtraSlot = (branchId: number) => {
    const current = slotsByBranch[branchId] || [];
    const existingLabels = new Set(current.map((s) => s.awardLabel.toLowerCase()));
    const nextSuggested =
      EXTRA_RANK_SUGGESTIONS.find((r) => !existingLabels.has(r.toLowerCase())) ||
      `Juara Tambahan ${current.length + 1}`;
    setSlotsByBranch((prev) => ({
      ...prev,
      [branchId]: [
        ...(prev[branchId] || []),
        {
          slotKey: `extra_new_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          awardLabel: nextSuggested,
          registrationId: '',
          isCore: false,
        },
      ],
    }));
    setDirtyBranches((prev) => ({ ...prev, [branchId]: true }));
  };

  const removeExtraSlot = (branchId: number, slotKey: string) => {
    setSlotsByBranch((prev) => ({
      ...prev,
      [branchId]: (prev[branchId] || []).filter((s) => s.slotKey !== slotKey),
    }));
    setDirtyBranches((prev) => ({ ...prev, [branchId]: true }));
  };

  const handleSaveBranchWinners = async (branch: WinnerBranchRow) => {
    const slots = slotsByBranch[branch.id] || [];
    const payloadWinners = slots
      .filter((s) => typeof s.registrationId === 'number' && s.awardLabel.trim())
      .map((s) => ({
        registrationId: s.registrationId as number,
        awardLabel: s.awardLabel.trim(),
      }));

    // Cek duplikat peserta di cabang yang sama
    const idSet = new Set<number>();
    for (const w of payloadWinners) {
      if (idSet.has(w.registrationId)) {
        swalWarning(
          'Peserta yang sama tidak boleh dipilih pada dua peringkat juara sekaligus.',
          'Peserta Duplikat'
        );
        return;
      }
      idSet.add(w.registrationId);
    }

    if (branch.winnersLocked && !isSupervisorMode) {
      swalWarning(
        'Perolehan juara pada cabang ini sudah dikunci. Hanya Super Admin Web yang dapat membuka kunci atau mengubah data juara.',
        'Perolehan Juara Terkunci'
      );
      return;
    }

    if (payloadWinners.length > 0) {
      const ok = await swalConfirm({
        title: branch.winnersLocked
          ? `Simpan perubahan juara "${branch.name}"?`
          : `Tetapkan & Kunci Perolehan Juara "${branch.name}"?`,
        text: branch.winnersLocked
          ? `${payloadWinners.length} pemenang akan diperbarui oleh Super Admin Web dan cabang tetap dalam status terkunci bagi Admin Kegiatan.`
          : `Setelah disimpan (${payloadWinners.length} pemenang), perolehan juara cabang ini akan OTOMATIS DIKUNCI sehingga tidak dapat diedit lagi oleh Admin Kegiatan. Hanya Super Admin Web yang dapat membuka kunci atau mengubahnya.`,
        icon: 'warning',
        variant: 'warning',
        confirmText: branch.winnersLocked ? 'Ya, Simpan Perubahan' : 'Ya, Tetapkan & Kunci',
        cancelText: 'Periksa Kembali',
      });
      if (!ok) return;
    } else if (branch.winnersLocked && isSupervisorMode) {
      const ok = await swalConfirm({
        title: `Kosongkan daftar juara "${branch.name}"?`,
        text: 'Seluruh pemenang di cabang ini akan dikembalikan ke status Peserta dan kunci juara akan dibuka.',
        icon: 'warning',
        variant: 'danger',
        confirmText: 'Ya, Kosongkan',
      });
      if (!ok) return;
    }

    setSavingBranchId(branch.id);
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/winners`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId: branch.id,
          winners: payloadWinners,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan daftar juara');
      swalToast(
        payloadWinners.length > 0
          ? `Juara "${branch.name}" (${payloadWinners.length} pemenang) tersimpan & dikunci!`
          : `Daftar juara "${branch.name}" diperbarui`
      );
      await loadWinnersData();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menyimpan daftar juara');
    } finally {
      setSavingBranchId(null);
    }
  };

  const handleToggleLock = async (branch: WinnerBranchRow, nextLocked: boolean) => {
    if (!isSupervisorMode) return;
    const ok = await swalConfirm({
      title: nextLocked
        ? `Kunci ulang perolehan juara "${branch.name}"?`
        : `Buka kunci perolehan juara "${branch.name}"?`,
      text: nextLocked
        ? 'Admin Kegiatan tidak akan dapat mengubah daftar juara pada cabang ini.'
        : 'Admin Kegiatan akan dapat mengedit kembali daftar juara pada cabang ini hingga disimpan & dikunci ulang.',
      icon: 'warning',
      variant: nextLocked ? 'primary' : 'warning',
      confirmText: nextLocked ? 'Ya, Kunci' : 'Ya, Buka Kunci',
    });
    if (!ok) return;

    setTogglingLockBranchId(branch.id);
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/winners`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branchId: branch.id, locked: nextLocked }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah status kunci juara');
      swalToast(
        nextLocked
          ? `Perolehan juara "${branch.name}" dikunci kembali`
          : `Kunci juara "${branch.name}" dibuka oleh Super Admin`
      );
      await loadWinnersData();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal mengubah status kunci juara');
    } finally {
      setTogglingLockBranchId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Ringkasan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-semibold">Total Cabang Lomba</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{branches.length}</div>
        </div>
        <div className="rounded-2xl bg-white border border-amber-200 p-4">
          <div className="text-xs text-amber-800 font-semibold">Cabang Sudah Ada Juara</div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">
            {branchesWithWinnersCount} / {branches.length}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-emerald-200 p-4">
          <div className="text-xs text-emerald-700 font-semibold">Total Pemenang Ditetapkan</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">
            {savedWinnersList.length}
          </div>
        </div>
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col justify-between gap-2">
          <div className="text-xs font-bold text-amber-950">Desain Piagam Juara</div>
          <button
            type="button"
            onClick={onOpenWinnerTemplate}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-sm"
          >
            <Award className="w-3.5 h-3.5" /> Atur Template Juara
          </button>
        </div>
      </div>

      {/* Filter Cabang */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchBranch}
              onChange={(e) => setSearchBranch(e.target.value)}
              placeholder="Cari cabang lomba (mis. Matematika, LCT)..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm"
            />
          </div>
          {availableLevels.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLevelFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  levelFilter === 'ALL'
                    ? 'bg-brand-night text-white border-brand-night'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Semua
              </button>
              {availableLevels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    levelFilter === lvl
                      ? 'bg-brand-blue text-white border-brand-blue'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-brand-blue'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={loadWinnersData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold hover:bg-slate-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Segarkan Data
        </button>
      </div>

      {/* Daftar Kartu Penetapan Juara Per Cabang Lomba */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-brand-blue" />
          Memuat daftar cabang lomba &amp; peserta...
        </div>
      ) : visibleBranches.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          Belum ada cabang lomba yang sesuai filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleBranches.map((branch) => {
            const candidates = regsByBranch.get(branch.id) || [];
            const slots = slotsByBranch[branch.id] || [];
            const selectedIds = new Set(
              slots.map((s) => s.registrationId).filter((id): id is number => typeof id === 'number')
            );
            const savedWinners = candidates.filter(
              (c) => c.awardLabel && c.awardLabel.trim().toLowerCase() !== 'peserta'
            );
            const savedCount = savedWinners.length;
            const isLocked = Boolean(branch.winnersLocked);
            const isLockedReadOnly = isLocked && !isSupervisorMode;
            const isDirty = Boolean(dirtyBranches[branch.id]);
            const isSaving = savingBranchId === branch.id;
            const isTogglingLock = togglingLockBranchId === branch.id;

            return (
              <div
                key={branch.id}
                className={`rounded-2xl bg-white border shadow-sm overflow-hidden flex flex-col ${
                  isLocked ? 'border-amber-300' : 'border-slate-200'
                }`}
              >
                {/* Header Cabang */}
                <div className="px-5 py-3.5 bg-gradient-to-r from-slate-50 to-white border-b border-slate-200 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-brand-night text-brand-gold-light">
                        {branch.code}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700">
                        {branch.level}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-sky-50 text-sky-800">
                        {branch.participantType === 'tim' ? (
                          <Users className="w-3 h-3" />
                        ) : (
                          <User className="w-3 h-3" />
                        )}
                        {candidates.length} {branch.participantType === 'tim' ? 'Tim' : 'Peserta'}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 mt-1.5">
                      {branch.name}
                    </h3>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {savedCount > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {savedCount} Juara
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">
                        Belum Diisi
                      </span>
                    )}
                    {isLocked && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                        <Lock className="w-3 h-3" /> Terkunci
                      </span>
                    )}
                  </div>
                </div>

                {/* Banner Super Admin untuk cabang terkunci */}
                {isLocked && isSupervisorMode && (
                  <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Shield className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      Terkunci bagi Admin Kegiatan
                      {branch.winnersLockedBy ? ` • oleh ${branch.winnersLockedBy}` : ''}
                      {branch.winnersLockedAt ? ` (${formatLockedAt(branch.winnersLockedAt)})` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={isTogglingLock}
                      onClick={() => handleToggleLock(branch, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold disabled:opacity-60"
                    >
                      {isTogglingLock ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Unlock className="w-3 h-3" />
                      )}
                      Buka Kunci
                    </button>
                  </div>
                )}

                {/* Slot Pilihan Juara / Tampilan Terkunci */}
                <div className="p-5 space-y-3 flex-1">
                  {candidates.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                      Belum ada peserta terdaftar pada cabang <strong>{branch.name}</strong>.
                    </div>
                  ) : isLockedReadOnly ? (
                    <div className="space-y-2.5">
                      {savedWinners.length === 0 ? (
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center text-xs text-slate-500">
                          Cabang ini dikunci tanpa pemenang.
                        </div>
                      ) : (
                        savedWinners.map((w) => (
                          <div
                            key={w.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border shrink-0 min-w-[88px] justify-center ${getRankBadgeStyle(
                                  w.awardLabel
                                )}`}
                              >
                                <Trophy className="w-3 h-3" />
                                {w.awardLabel}
                              </span>
                              {w.photoUrl ? (
                                <img
                                  src={w.photoUrl}
                                  alt={w.fullName}
                                  className="w-8 h-10 object-cover rounded border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-10 rounded bg-slate-100 border border-slate-200 flex items-center justify-center text-[9px] font-bold text-slate-400 shrink-0">
                                  FOTO
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">
                                  {w.teamName ? `${w.teamName} (${w.fullName})` : w.fullName}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  NISN {w.nisn} • {w.schoolName || '-'}
                                  {w.members.length > 0 && ` (+${w.members.length} anggota)`}
                                </div>
                              </div>
                            </div>
                            <a
                              href={`/api/event-panel/${event.slug}/registrations/${w.id}/certificate`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5" /> Piagam PDF
                            </a>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <>
                      {slots.map((slot) => {
                        const chosen =
                          typeof slot.registrationId === 'number'
                            ? candidates.find((c) => c.id === slot.registrationId) || null
                            : null;
                        return (
                          <div
                            key={slot.slotKey}
                            className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              {slot.isCore ? (
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold border shrink-0 min-w-[92px] justify-center ${getRankBadgeStyle(
                                    slot.awardLabel
                                  )}`}
                                >
                                  <Trophy className="w-3.5 h-3.5" />
                                  {slot.awardLabel}
                                </span>
                              ) : (
                                <input
                                  type="text"
                                  value={slot.awardLabel}
                                  onChange={(e) =>
                                    updateSlot(branch.id, slot.slotKey, {
                                      awardLabel: e.target.value,
                                    })
                                  }
                                  placeholder="Predikat (mis. Harapan I)"
                                  className="w-32 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold"
                                />
                              )}

                              <select
                                value={slot.registrationId}
                                onChange={(e) =>
                                  updateSlot(branch.id, slot.slotKey, {
                                    registrationId: e.target.value ? Number(e.target.value) : '',
                                  })
                                }
                                className="flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                              >
                                <option value="">-- Pilih Nama {branch.participantType === 'tim' ? 'Tim / Ketua' : 'Peserta'} --</option>
                                {candidates.map((c) => {
                                  const takenElsewhere =
                                    selectedIds.has(c.id) && slot.registrationId !== c.id;
                                  const labelText = c.teamName
                                    ? `${c.teamName} — ${c.fullName} (${c.schoolName || '-'})`
                                    : `${c.fullName} — ${c.schoolName || '-'} (${c.nisn})`;
                                  return (
                                    <option
                                      key={c.id}
                                      value={c.id}
                                      disabled={takenElsewhere}
                                    >
                                      {labelText}
                                      {takenElsewhere ? ' [Sudah dipilih]' : ''}
                                    </option>
                                  );
                                })}
                              </select>

                              {!slot.isCore && (
                                <button
                                  type="button"
                                  onClick={() => removeExtraSlot(branch.id, slot.slotKey)}
                                  title="Hapus baris peringkat ini"
                                  className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {chosen && (
                              <div className="flex items-center justify-between gap-2 bg-white rounded-lg border border-slate-200 px-3 py-2 text-xs">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {chosen.photoUrl ? (
                                    <img
                                      src={chosen.photoUrl}
                                      alt={chosen.fullName}
                                      className="w-8 h-10 object-cover rounded border border-slate-200 shrink-0"
                                    />
                                  ) : (
                                    <div className="w-8 h-10 rounded bg-slate-100 border border-slate-200 flex items-center justify-center text-[9px] font-bold text-slate-400 shrink-0">
                                      FOTO
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-900 truncate">
                                      {chosen.teamName ? `${chosen.teamName} (${chosen.fullName})` : chosen.fullName}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      NISN {chosen.nisn} • {chosen.schoolName || '-'}
                                      {chosen.members.length > 0 && ` (+${chosen.members.length} anggota)`}
                                    </div>
                                  </div>
                                </div>

                                {!isDirty &&
                                  chosen.awardLabel.trim().toLowerCase() !== 'peserta' && (
                                    <a
                                      href={`/api/event-panel/${event.slug}/registrations/${chosen.id}/certificate`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold shrink-0"
                                    >
                                      <Eye className="w-3.5 h-3.5" /> Piagam PDF
                                    </a>
                                  )}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => addExtraSlot(branch.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 hover:border-brand-blue text-xs font-bold text-brand-blue hover:bg-sky-50"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah Peringkat (Harapan / Khusus)
                      </button>
                    </>
                  )}
                </div>

                {/* Footer Simpan / Info Terkunci */}
                {candidates.length > 0 && (
                  isLockedReadOnly ? (
                    <div className="px-5 py-3 bg-amber-50/90 border-t border-amber-200 flex items-center gap-2 text-[11px] text-amber-950">
                      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>
                        Perolehan juara dikunci
                        {branch.winnersLockedBy ? ` oleh ${branch.winnersLockedBy}` : ''}
                        {branch.winnersLockedAt ? ` (${formatLockedAt(branch.winnersLockedAt)})` : ''}.{' '}
                        <strong>Hanya Super Admin Web</strong> yang dapat membuka kunci atau mengubah data juara.
                      </span>
                    </div>
                  ) : (
                    <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        {isDirty
                          ? 'Ada perubahan belum disimpan.'
                          : isLocked
                            ? 'Super Admin dapat mengedit & menyimpan ulang.'
                            : 'Menyimpan juara akan otomatis mengunci perolehan juara cabang ini.'}
                      </span>
                      <div className="flex items-center gap-2">
                        {!isLocked && isSupervisorMode && savedCount > 0 && (
                          <button
                            type="button"
                            disabled={isTogglingLock}
                            onClick={() => handleToggleLock(branch, true)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold disabled:opacity-60"
                          >
                            <Lock className="w-3.5 h-3.5" /> Kunci
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleSaveBranchWinners(branch)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold shadow-sm disabled:opacity-60 ${
                            isDirty
                              ? 'bg-brand-blue hover:bg-brand-blue-dark text-white'
                              : 'bg-brand-night hover:bg-brand-blue-dark text-white'
                          }`}
                        >
                          {isSaving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isLocked ? (
                            <Save className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          {isLocked ? `Simpan Perubahan ${branch.code}` : `Simpan & Kunci Juara ${branch.code}`}
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Rekap Daftar Seluruh Juara */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-600" /> Rekap Daftar Seluruh Juara ({event.name})
          </h3>
          <span className="text-xs font-bold text-slate-600">
            {savedWinnersList.length} pemenang tercatat
          </span>
        </div>

        {savedWinnersList.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
            Belum ada pemenang yang ditetapkan. Pilih nama peserta pada kartu cabang lomba di atas
            lalu klik <strong>Simpan Juara</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Cabang Lomba</th>
                  <th className="px-4 py-3">Peringkat</th>
                  <th className="px-4 py-3">Nama Pemenang / Tim</th>
                  <th className="px-4 py-3">Asal Sekolah</th>
                  <th className="px-4 py-3 text-right">Piagam Juara</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {savedWinnersList.map(({ reg, branch }) => (
                  <tr key={reg.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{branch?.name || '-'}</div>
                      <div className="text-xs text-slate-500">
                        {branch?.code} • {branch?.level}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold border ${getRankBadgeStyle(
                          reg.awardLabel
                        )}`}
                      >
                        <Trophy className="w-3 h-3" /> {reg.awardLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{reg.fullName}</div>
                      <div className="text-xs font-mono text-brand-blue">NISN: {reg.nisn}</div>
                      {reg.teamName && (
                        <div className="text-[11px] text-indigo-700 font-semibold">
                          Tim: {reg.teamName} (+{reg.members.length} anggota)
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{reg.schoolName || '-'}</td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={`/api/event-panel/${event.slug}/registrations/${reg.id}/certificate`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-sm"
                      >
                        <Award className="w-3.5 h-3.5" /> Unduh Piagam PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
