'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { swalConfirm } from '@/lib/swal';
import {
  Archive,
  ExternalLink,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  activateArchivedSchoolOrgPeriod,
  startNewSchoolOrgPeriod,
  suggestNextAcademicYear,
  type OrgMember,
  type OrgStructureData,
} from '@/lib/orgStructure';

interface OrgStructureAdminTabProps {
  initialData: OrgStructureData;
  uploadFile: (file: File) => Promise<string | null>;
  onSave: (data: OrgStructureData) => Promise<boolean>;
}

function isGroupPhotoMember(member: OrgMember): boolean {
  const lower = `${member.id} ${member.roleTitle}`.toLowerCase();
  return (
    lower.includes('guru') ||
    lower.includes('staf') ||
    lower.includes('tu') ||
    lower.includes('peserta') ||
    lower.includes('siswa')
  );
}

function MemberEditorCard({
  member,
  badge,
  onChange,
  onRemove,
  onUpload,
  uploadingKey,
  showLinkField = false,
}: {
  member: OrgMember;
  badge: string;
  onChange: (next: OrgMember) => void;
  onRemove?: () => void;
  onUpload: (key: string, file: File, cb: (url: string) => void) => void;
  uploadingKey: string | null;
  showLinkField?: boolean;
}) {
  const isUploading = uploadingKey === member.id;
  const inputCls =
    'w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-[#058fd3]';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#015F91] bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full">
          {badge}
        </span>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus</span>
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        {/* Foto + Upload */}
        <div className="sm:w-32 shrink-0 space-y-2 flex flex-col items-center">
          {isGroupPhotoMember(member) ? (
            <div className="w-28 h-20 rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
              <img
                src={member.photoUrl || '/images/logo-dosman.webp?v=2'}
                alt={member.name || member.roleTitle}
                className={`w-full h-full ${
                  member.id === 'peserta-didik' ? 'object-contain p-1' : 'object-cover'
                }`}
              />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full p-0.5 bg-gradient-to-br from-[#058fd3] via-[#d3b574] to-[#015F91] shadow-sm">
              <div className="w-full h-full rounded-full overflow-hidden bg-slate-100 ring-2 ring-white">
                <img
                  src={member.photoUrl || '/images/logo-dosman.webp?v=2'}
                  alt={member.name || member.roleTitle}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
          )}
          <label className="cursor-pointer w-full inline-flex items-center justify-center gap-1 bg-white hover:bg-sky-50 text-[#015F91] px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 transition-colors">
            {isUploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{isUploading ? 'Upload...' : 'Ganti Foto'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) {
                  onUpload(member.id, f, (url) => onChange({ ...member, photoUrl: url }));
                }
              }}
            />
          </label>
        </div>

        {/* Input Detail */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Jabatan / Peran
            </label>
            <input
              type="text"
              value={member.roleTitle}
              onChange={(e) => onChange({ ...member, roleTitle: e.target.value })}
              className={inputCls}
              placeholder="Contoh: Waka Kurikulum"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={member.name}
              onChange={(e) => onChange({ ...member, name: e.target.value })}
              className={inputCls}
              placeholder="Nama & gelar..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              NIP / Keterangan Singkat
            </label>
            <input
              type="text"
              value={member.nip}
              onChange={(e) => onChange({ ...member, nip: e.target.value })}
              className={inputCls}
              placeholder="NIP. 19..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              URL Foto (otomatis terisi saat upload)
            </label>
            <input
              type="text"
              value={member.photoUrl}
              onChange={(e) => onChange({ ...member, photoUrl: e.target.value })}
              className={`${inputCls} text-xs`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Detail Tugas / Deskripsi
            </label>
            <input
              type="text"
              value={member.detail}
              onChange={(e) => onChange({ ...member, detail: e.target.value })}
              className={inputCls}
              placeholder="Deskripsi singkat peran..."
            />
          </div>
          {showLinkField && (
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Tautan Halaman Opsional (mis. /halaman/profil-guru)
              </label>
              <input
                type="text"
                value={member.link || ''}
                onChange={(e) => onChange({ ...member, link: e.target.value })}
                className={`${inputCls} text-xs`}
                placeholder="/halaman/profil-guru"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OrgStructureAdminTab({
  initialData,
  uploadFile,
  onSave,
}: OrgStructureAdminTabProps) {
  const [data, setData] = useState<OrgStructureData>(initialData);
  const [editingArchiveId, setEditingArchiveId] = useState<string | null>(null);
  const [showNewPeriodPanel, setShowNewPeriodPanel] = useState(false);
  const [newYearInput, setNewYearInput] = useState(() =>
    suggestNextAcademicYear(initialData.academicYear)
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const archives = data.archives || [];
  const editingArchive = editingArchiveId
    ? archives.find((a) => a.id === editingArchiveId) || null
    : null;

  const workingData: OrgStructureData = editingArchive
    ? {
        ...data,
        title: editingArchive.title,
        subtitle: editingArchive.subtitle,
        academicYear: editingArchive.academicYear,
        principal: editingArchive.principal,
        vicePrincipals: editingArchive.vicePrincipals,
        supportUnits: editingArchive.supportUnits,
        studentsUnit: editingArchive.studentsUnit,
      }
    : data;

  const updateWorkingData = (updater: (cur: OrgStructureData) => OrgStructureData) => {
    setData((prev) => {
      if (!editingArchiveId) return updater(prev);
      const prevArchives = prev.archives || [];
      const target = prevArchives.find((a) => a.id === editingArchiveId);
      if (!target) return updater(prev);
      const asOrg: OrgStructureData = {
        ...prev,
        title: target.title,
        subtitle: target.subtitle,
        academicYear: target.academicYear,
        principal: target.principal,
        vicePrincipals: target.vicePrincipals,
        supportUnits: target.supportUnits,
        studentsUnit: target.studentsUnit,
      };
      const updated = updater(asOrg);
      return {
        ...prev,
        archives: prevArchives.map((a) =>
          a.id === editingArchiveId
            ? {
                ...a,
                academicYear: updated.academicYear,
                title: updated.title,
                subtitle: updated.subtitle,
                principal: updated.principal,
                vicePrincipals: updated.vicePrincipals,
                supportUnits: updated.supportUnits,
                studentsUnit: updated.studentsUnit,
              }
            : a
        ),
      };
    });
  };

  const handleUpload = async (key: string, file: File, cb: (url: string) => void) => {
    setUploadingKey(key);
    try {
      const url = await uploadFile(file);
      if (url) cb(url);
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!String(workingData.academicYear || '').trim()) {
      setErrorMsg('Tahun pelajaran / masa bakti wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      await onSave(data);
    } finally {
      setSaving(false);
    }
  };

  const handleStartNewYear = async () => {
    setErrorMsg('');
    const rawNew = newYearInput.trim();
    if (!rawNew) {
      setErrorMsg('Masukkan tahun pelajaran baru terlebih dahulu.');
      return;
    }
    if (rawNew.toLowerCase() === data.academicYear.trim().toLowerCase()) {
      setErrorMsg('Tahun pelajaran baru harus berbeda dari tahun pelajaran aktif saat ini.');
      return;
    }
    const nextOrg = startNewSchoolOrgPeriod(data, rawNew);
    setSaving(true);
    try {
      const ok = await onSave(nextOrg);
      if (ok) {
        setData(nextOrg);
        setEditingArchiveId(null);
        setShowNewPeriodPanel(false);
        setNewYearInput(suggestNextAcademicYear(nextOrg.academicYear));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleActivateArchive = async (archiveId: string, label: string) => {
    const confirmed = await swalConfirm({
      title: 'Aktifkan Struktur Arsip?',
      text: `Jadikan "${label}" sebagai struktur organisasi aktif? Periode aktif saat ini ("${data.academicYear}") akan tetap tersimpan di arsip.`,
      confirmText: 'Ya, Aktifkan',
      icon: 'question',
      variant: 'primary',
    });
    if (!confirmed) {
      return;
    }
    const nextOrg = activateArchivedSchoolOrgPeriod(data, archiveId);
    setSaving(true);
    try {
      const ok = await onSave(nextOrg);
      if (ok) {
        setData(nextOrg);
        setEditingArchiveId(null);
        setNewYearInput(suggestNextAcademicYear(nextOrg.academicYear));
      }
    } finally {
      setSaving(false);
    }
  };

  const addVicePrincipal = () => {
    updateWorkingData((prev) => ({
      ...prev,
      vicePrincipals: [
        ...prev.vicePrincipals,
        {
          id: `waka-${Date.now()}`,
          roleTitle: 'Wakil Kepala Sekolah',
          name: 'Nama Pejabat Baru',
          nip: 'NIP. -',
          photoUrl: '/images/logo-dosman.webp?v=2',
          detail: 'Tugas dan tanggung jawab wakil kepala sekolah.',
        },
      ],
    }));
  };

  const addSupportUnit = () => {
    updateWorkingData((prev) => ({
      ...prev,
      supportUnits: [
        ...prev.supportUnits,
        {
          id: `unit-${Date.now()}`,
          roleTitle: 'Unit / Koordinator Baru',
          name: 'Nama Penanggung Jawab',
          nip: '',
          photoUrl: '/images/logo-dosman.webp?v=2',
          detail: 'Deskripsi unit pendukung sekolah.',
          link: '',
        },
      ],
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header & Aksi */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-lg text-[#16163f]">
            Kelola Struktur Organisasi Sekolah
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ganti nama, NIP, jabatan, foto, dan detail setiap posisi tanpa perlu mengedit gambar poster secara manual.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/halaman/struktur-organisasi"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Lihat Bagan Publik</span>
          </Link>
          <button
            type="submit"
            disabled={saving || Boolean(uploadingKey)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Menyimpan...' : 'Simpan Struktur'}</span>
          </button>
        </div>
      </div>

      {/* Panel Masa Bakti / Tahun Pelajaran & Arsip */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#058fd3]" />
              <h3 className="text-sm font-bold text-[#16163f]">
                Masa Bakti / Tahun Pelajaran &amp; Arsip Struktur Sekolah
              </h3>
              <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                {archives.length} arsip tersimpan
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Struktur lama tetap tersimpan saat pergantian tahun pelajaran; halaman publik default menampilkan tahun pelajaran terakhir.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNewYearInput(suggestNextAcademicYear(data.academicYear));
              setShowNewPeriodPanel((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 px-3.5 py-2 text-xs font-bold text-amber-900 transition-colors"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Mulai Masa Bakti Baru (Arsipkan Lama)</span>
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700">
            {errorMsg}
          </div>
        )}

        {showNewPeriodPanel && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
            <div className="text-xs font-bold text-amber-950">
              Arsipkan &ldquo;{data.academicYear}&rdquo; dan Buka Tahun Pelajaran Baru
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Label Tahun Pelajaran Baru
                </label>
                <input
                  type="text"
                  value={newYearInput}
                  onChange={(e) => setNewYearInput(e.target.value)}
                  placeholder="Contoh: Tahun Pelajaran 2026/2027"
                  className="w-full border border-amber-300 rounded-lg px-3 py-2 text-xs font-semibold bg-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleStartNewYear}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{saving ? 'Menyimpan...' : 'Arsipkan & Mulai Periode Baru'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewPeriodPanel(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {archives.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditingArchiveId(null)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition-colors ${
                !editingArchiveId
                  ? 'bg-[#16163f] text-white border-[#16163f]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#058fd3]'
              }`}
            >
              Aktif: {data.academicYear}
            </button>
            {archives.map((arch) => {
              const isSelected = editingArchiveId === arch.id;
              return (
                <div
                  key={arch.id}
                  className={`inline-flex items-center rounded-lg border overflow-hidden ${
                    isSelected ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setEditingArchiveId(arch.id)}
                    className={`px-3 py-1.5 text-xs font-semibold ${
                      isSelected ? 'text-amber-950 font-bold' : 'text-slate-700 hover:text-[#058fd3]'
                    }`}
                  >
                    Arsip: {arch.academicYear}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleActivateArchive(arch.id, arch.academicYear)}
                    className="px-2.5 py-1.5 text-[11px] font-bold text-[#015F91] hover:bg-sky-100 border-l border-slate-200 disabled:opacity-50"
                  >
                    Jadikan Aktif
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {editingArchive && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <Archive className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Sedang mengedit arsip <strong>{editingArchive.academicYear}</strong> — tidak mengubah struktur aktif (<strong>{data.academicYear}</strong>).
              </span>
            </span>
            <button
              type="button"
              onClick={() => setEditingArchiveId(null)}
              className="inline-flex items-center gap-1 rounded-md bg-white border border-amber-300 px-3 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Kembali ke Struktur Aktif</span>
            </button>
          </div>
        )}
      </div>

      {/* Judul & Tahun Pelajaran */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Judul Bagan</label>
          <input
            type="text"
            value={workingData.title}
            onChange={(e) => updateWorkingData((p) => ({ ...p, title: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Subjudul / Instansi</label>
          <input
            type="text"
            value={workingData.subtitle}
            onChange={(e) => updateWorkingData((p) => ({ ...p, subtitle: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tahun Pelajaran</label>
          <input
            type="text"
            value={workingData.academicYear}
            onChange={(e) => updateWorkingData((p) => ({ ...p, academicYear: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Level 1: Kepala Sekolah */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-base text-[#16163f]">1. Pimpinan Utama (Kepala Sekolah)</h3>
        <MemberEditorCard
          member={workingData.principal}
          badge="Level 1 • Kepala Sekolah"
          onChange={(next) => updateWorkingData((p) => ({ ...p, principal: next }))}
          onUpload={handleUpload}
          uploadingKey={uploadingKey}
        />
      </div>

      {/* Level 2: Wakil Kepala Sekolah */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-base text-[#16163f]">
            2. Wakil Kepala Sekolah ({workingData.vicePrincipals.length})
          </h3>
          <button
            type="button"
            onClick={addVicePrincipal}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#015F91] border border-sky-200 text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Wakasek</span>
          </button>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {workingData.vicePrincipals.map((vp, idx) => (
            <MemberEditorCard
              key={vp.id}
              member={vp}
              badge={`Wakasek #${idx + 1}`}
              onChange={(next) =>
                updateWorkingData((p) => ({
                  ...p,
                  vicePrincipals: p.vicePrincipals.map((item, i) => (i === idx ? next : item)),
                }))
              }
              onRemove={
                workingData.vicePrincipals.length > 1
                  ? () =>
                      updateWorkingData((p) => ({
                        ...p,
                        vicePrincipals: p.vicePrincipals.filter((_, i) => i !== idx),
                      }))
                  : undefined
              }
              onUpload={handleUpload}
              uploadingKey={uploadingKey}
            />
          ))}
        </div>
      </div>

      {/* Level 3: Unit Pendukung */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-base text-[#16163f]">
            3. Koordinator BK, Dewan Guru &amp; Staf TU ({workingData.supportUnits.length})
          </h3>
          <button
            type="button"
            onClick={addSupportUnit}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#015F91] border border-sky-200 text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Unit</span>
          </button>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {workingData.supportUnits.map((unit, idx) => (
            <MemberEditorCard
              key={unit.id}
              member={unit}
              badge={`Unit #${idx + 1}`}
              showLinkField
              onChange={(next) =>
                updateWorkingData((p) => ({
                  ...p,
                  supportUnits: p.supportUnits.map((item, i) => (i === idx ? next : item)),
                }))
              }
              onRemove={
                workingData.supportUnits.length > 1
                  ? () =>
                      updateWorkingData((p) => ({
                        ...p,
                        supportUnits: p.supportUnits.filter((_, i) => i !== idx),
                      }))
                  : undefined
              }
              onUpload={handleUpload}
              uploadingKey={uploadingKey}
            />
          ))}
        </div>
      </div>

      {/* Level 4: Peserta Didik */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-base text-[#16163f]">4. Peserta Didik</h3>
        <MemberEditorCard
          member={workingData.studentsUnit}
          badge="Level 4 • Peserta Didik"
          onChange={(next) => updateWorkingData((p) => ({ ...p, studentsUnit: next }))}
          onUpload={handleUpload}
          uploadingKey={uploadingKey}
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || Boolean(uploadingKey)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#058fd3] hover:bg-[#16163f] text-white text-sm font-bold shadow transition-colors disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Menyimpan Struktur Organisasi...' : 'Simpan Semua Perubahan Struktur'}</span>
        </button>
      </div>
    </form>
  );
}
