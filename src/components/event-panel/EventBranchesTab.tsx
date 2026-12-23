'use client';

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Users,
  User,
  Save,
  X,
  Loader2,
  Sparkles,
  Power,
} from 'lucide-react';
import { swalConfirm, swalError, swalToast } from '@/lib/swal';
import type { BranchDTO } from '@/components/event-panel/types';

const MACDOS_QUICK_BRANCHES = [
  { code: 'MAT', name: 'Olimpiade Matematika', level: 'SMP/MTs', participantType: 'individu' as const },
  { code: 'IPA', name: 'Olimpiade IPA', level: 'SMP/MTs', participantType: 'individu' as const },
  { code: 'IPS', name: 'Olimpiade IPS', level: 'SMP/MTs', participantType: 'individu' as const },
  { code: 'INF', name: 'Olimpiade Informatika', level: 'SMP/MTs', participantType: 'individu' as const },
  { code: 'SPC', name: 'Speech Contest', level: 'SMP/MTs', participantType: 'individu' as const },
  { code: 'STR', name: 'Story Telling', level: 'SMP/MTs', participantType: 'individu' as const },
  { code: 'DBT', name: 'Lomba Debat Bahasa Indonesia', level: 'SMP/MTs', participantType: 'tim' as const, teamMinSize: 3, teamMaxSize: 3 },
  { code: 'LKTI', name: 'Lomba Karya Tulis Ilmiah (LKTI)', level: 'SMP/MTs', participantType: 'tim' as const, teamMinSize: 2, teamMaxSize: 3 },
];

export default function EventBranchesTab({
  slug,
  branches,
  onBranchesChange,
}: {
  slug: string;
  branches: BranchDTO[];
  onBranchesChange: (next: BranchDTO[]) => void;
}) {
  // State form tambah baru
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [level, setLevel] = useState('SMP/MTs');
  const [participantType, setParticipantType] = useState<'individu' | 'tim'>('individu');
  const [teamMinSize, setTeamMinSize] = useState('2');
  const [teamMaxSize, setTeamMaxSize] = useState('3');
  const [quota, setQuota] = useState('');
  const [feeAmount, setFeeAmount] = useState('0');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // State modal edit cabang (langsung muncul di tengah layar)
  const [editingBranch, setEditingBranch] = useState<BranchDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editLevel, setEditLevel] = useState('SMP/MTs');
  const [editType, setEditType] = useState<'individu' | 'tim'>('individu');
  const [editMinSize, setEditMinSize] = useState('2');
  const [editMaxSize, setEditMaxSize] = useState('3');
  const [editQuota, setEditQuota] = useState('');
  const [editFee, setEditFee] = useState('0');
  const [editDesc, setEditDesc] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  const resetAddForm = () => {
    setName('');
    setCode('');
    setLevel('SMP/MTs');
    setParticipantType('individu');
    setTeamMinSize('2');
    setTeamMaxSize('3');
    setQuota('');
    setFeeAmount('0');
    setDescription('');
  };

  const reloadBranches = async () => {
    const res = await fetch(`/api/event-panel/${slug}/branches`, { cache: 'no-store' });
    const data = await res.json();
    if (res.ok && Array.isArray(data.branches)) {
      onBranchesChange(data.branches);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        code,
        level,
        participantType,
        teamMinSize: participantType === 'tim' ? Number(teamMinSize) : 1,
        teamMaxSize: participantType === 'tim' ? Number(teamMaxSize) : 1,
        quota: quota.trim() === '' ? null : Number(quota),
        feeAmount: Number(feeAmount) || 0,
        description,
      };
      const res = await fetch(`/api/event-panel/${slug}/branches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambahkan cabang lomba');
      swalToast('Cabang lomba ditambahkan');
      resetAddForm();
      await reloadBranches();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menambahkan cabang');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (b: BranchDTO) => {
    setEditingBranch(b);
    setEditName(b.name);
    setEditCode(b.code);
    setEditLevel(b.level);
    setEditType(b.participantType);
    setEditMinSize(String(Math.max(2, b.teamMinSize || 2)));
    setEditMaxSize(String(Math.max(2, b.teamMaxSize || 3)));
    setEditQuota(b.quota ? String(b.quota) : '');
    setEditFee(String(b.feeAmount || 0));
    setEditDesc(b.description || '');
    setEditActive(b.isActive);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;
    setSavingEdit(true);
    try {
      const payload = {
        name: editName,
        code: editCode,
        level: editLevel,
        participantType: editType,
        teamMinSize: editType === 'tim' ? Number(editMinSize) : 1,
        teamMaxSize: editType === 'tim' ? Number(editMaxSize) : 1,
        quota: editQuota.trim() === '' ? null : Number(editQuota),
        feeAmount: Number(editFee) || 0,
        description: editDesc,
        isActive: editActive,
      };
      const res = await fetch(`/api/event-panel/${slug}/branches/${editingBranch.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui cabang lomba');
      swalToast(`Cabang "${data.branch.name}" berhasil diperbarui`);
      setEditingBranch(null);
      await reloadBranches();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal memperbarui cabang');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleActive = async (b: BranchDTO) => {
    const ok = await swalConfirm({
      title: b.isActive
        ? `Nonaktifkan cabang "${b.name}"?`
        : `Aktifkan kembali cabang "${b.name}"?`,
      text: b.isActive
        ? 'Cabang yang dinonaktifkan tidak akan muncul pada formulir pendaftaran publik.'
        : 'Cabang akan muncul kembali dan dapat dipilih pada formulir pendaftaran.',
      icon: 'warning',
      variant: b.isActive ? 'warning' : 'success',
      confirmText: b.isActive ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/event-panel/${slug}/branches/${b.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !b.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah status cabang');
      swalToast(b.isActive ? 'Cabang dinonaktifkan' : 'Cabang diaktifkan');
      await reloadBranches();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal mengubah status');
    }
  };

  const handleDelete = async (b: BranchDTO) => {
    const ok = await swalConfirm({
      title: `Hapus cabang "${b.name}"?`,
      variant: 'danger',
      confirmText: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/event-panel/${slug}/branches/${b.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus cabang');
      swalToast('Cabang lomba dihapus');
      await reloadBranches();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menghapus cabang');
    }
  };

  const handleQuickAddPreset = async (preset: (typeof MACDOS_QUICK_BRANCHES)[number]) => {
    if (branches.some((b) => b.code.toUpperCase() === preset.code)) {
      swalToast(`Cabang ${preset.code} sudah ada`);
      return;
    }
    try {
      const res = await fetch(`/api/event-panel/${slug}/branches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: preset.code,
          name: preset.name,
          level: preset.level,
          participantType: preset.participantType,
          teamMinSize: 'teamMinSize' in preset ? preset.teamMinSize : 1,
          teamMaxSize: 'teamMaxSize' in preset ? preset.teamMaxSize : 1,
          feeAmount: 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambah cabang');
      swalToast(`Cabang "${preset.name}" ditambahkan`);
      await reloadBranches();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menambah cabang');
    }
  };

  return (
    <div className="space-y-6">
      {/* Form Tambah Cabang Baru */}
      <form
        onSubmit={handleAddSubmit}
        className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-slate-900">
          Tambah Cabang Lomba / Bidang Mapel
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nama Cabang / Mata Pelajaran *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Olimpiade Matematika / Cerdas Cermat IPA"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Kode Cabang (Unik) *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
              placeholder="MAT / KIM / LCT"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Jenjang</label>
            <input
              type="text"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              placeholder="SMP/MTs atau SMA/MA"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tipe Peserta</label>
            <select
              value={participantType}
              onChange={(e) => setParticipantType(e.target.value as 'individu' | 'tim')}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="individu">Individu (1 NISN)</option>
              <option value="tim">Tim / Beregu (Multi-NISN)</option>
            </select>
          </div>

          {participantType === 'tim' && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Min. Anggota Tim
                </label>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={teamMinSize}
                  onChange={(e) => setTeamMinSize(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Maks. Anggota Tim
                </label>
                <input
                  type="number"
                  min={2}
                  max={15}
                  value={teamMaxSize}
                  onChange={(e) => setTeamMaxSize(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Biaya Pendaftaran (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={feeAmount}
              onChange={(e) => setFeeAmount(e.target.value)}
              placeholder="0 = Gratis"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Kuota (Kosong = Bebas)
            </label>
            <input
              type="number"
              min={1}
              value={quota}
              onChange={(e) => setQuota(e.target.value)}
              placeholder="Tanpa batas"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Keterangan Singkat Cabang (Opsional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: Babak penyisihan CBT + final esai"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-sm font-bold disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Tambah Cabang Lomba
          </button>
        </div>
      </form>

      {/* Preset Cepat Mapel MACDOS */}
      <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 space-y-2">
        <div className="text-xs font-bold text-sky-900 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-brand-blue" /> Tambah Cepat Bidang Mapel Umum (1 Klik):
        </div>
        <div className="flex flex-wrap gap-2">
          {MACDOS_QUICK_BRANCHES.map((p) => {
            const exists = branches.some((b) => b.code.toUpperCase() === p.code);
            return (
              <button
                key={p.code}
                type="button"
                disabled={exists}
                onClick={() => handleQuickAddPreset(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  exists
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    : 'bg-white text-brand-blue border-sky-200 hover:bg-brand-blue hover:text-white'
                }`}
              >
                + {p.name} ({p.code})
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabel Daftar Cabang */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-900">
            Daftar Cabang Lomba ({branches.length})
          </h3>
        </div>
        {branches.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada cabang lomba. Tambahkan minimal 1 cabang mata pelajaran agar peserta bisa
            memilih saat mendaftar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Cabang / Mapel</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">Biaya</th>
                  <th className="px-4 py-3 text-center">Pendaftar / Kuota</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-brand-blue">{b.code}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{b.name}</div>
                      <div className="text-xs text-slate-500">
                        {b.level}
                        {b.description ? ` • ${b.description}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {b.participantType === 'tim' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <Users className="w-3 h-3" /> Tim (
                          {b.teamMinSize === b.teamMaxSize
                            ? `${b.teamMinSize} org`
                            : `${b.teamMinSize}–${b.teamMaxSize} org`}
                          )
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                          <User className="w-3 h-3" /> Individu
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {b.feeAmount > 0 ? (
                        <span className="text-amber-800">
                          Rp {b.feeAmount.toLocaleString('id-ID')}
                        </span>
                      ) : (
                        <span className="text-emerald-700">Gratis</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-bold">
                      {b._count?.registrations ?? 0} / {b.quota ?? '∞'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          b.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {b.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(b)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-brand-blue-dark text-xs font-bold"
                          title="Edit Cabang Lomba"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(b)}
                          className="p-1.5 rounded-lg border border-amber-200 hover:bg-amber-50 text-amber-700"
                          title="Aktif/Nonaktifkan"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(b)}
                          className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pop-up Modal Edit Cabang Lomba */}
      {editingBranch && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-brand-night text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-mono text-brand-gold-light uppercase">
                  Edit Cabang • Kode {editingBranch.code}
                </p>
                <h3 className="text-lg font-bold">{editingBranch.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="p-6 space-y-4 max-h-[82vh] overflow-y-auto"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Cabang / Mata Pelajaran *
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kode Cabang *
                  </label>
                  <input
                    type="text"
                    required
                    value={editCode}
                    onChange={(e) =>
                      setEditCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Jenjang</label>
                  <input
                    type="text"
                    value={editLevel}
                    onChange={(e) => setEditLevel(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Biaya Pendaftaran (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={editFee}
                    onChange={(e) => setEditFee(e.target.value)}
                    placeholder="0 = Gratis"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kuota (Kosong = Bebas)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editQuota}
                    onChange={(e) => setEditQuota(e.target.value)}
                    placeholder="Tanpa batas"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tipe Peserta
                  </label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as 'individu' | 'tim')}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="individu">Individu (1 NISN)</option>
                    <option value="tim">Tim / Beregu (Multi-NISN)</option>
                  </select>
                </div>
                {editType === 'tim' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Min. Anggota Tim
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={10}
                        value={editMinSize}
                        onChange={(e) => setEditMinSize(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Maks. Anggota Tim
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={15}
                        value={editMaxSize}
                        onChange={(e) => setEditMaxSize(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Keterangan Singkat (Opsional)
                </label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Cabang lomba aktif (tampil di formulir pendaftaran publik)
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-sm font-bold disabled:opacity-60"
                >
                  {savingEdit ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
