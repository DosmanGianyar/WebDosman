'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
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
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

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
    setSaving(true);
    try {
      await onSave(data);
    } finally {
      setSaving(false);
    }
  };

  const addVicePrincipal = () => {
    setData((prev) => ({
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
    setData((prev) => ({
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

      {/* Judul & Tahun Pelajaran */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Judul Bagan</label>
          <input
            type="text"
            value={data.title}
            onChange={(e) => setData((p) => ({ ...p, title: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Subjudul / Instansi</label>
          <input
            type="text"
            value={data.subtitle}
            onChange={(e) => setData((p) => ({ ...p, subtitle: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tahun Pelajaran</label>
          <input
            type="text"
            value={data.academicYear}
            onChange={(e) => setData((p) => ({ ...p, academicYear: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Level 1: Kepala Sekolah */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-base text-[#16163f]">1. Pimpinan Utama (Kepala Sekolah)</h3>
        <MemberEditorCard
          member={data.principal}
          badge="Level 1 • Kepala Sekolah"
          onChange={(next) => setData((p) => ({ ...p, principal: next }))}
          onUpload={handleUpload}
          uploadingKey={uploadingKey}
        />
      </div>

      {/* Level 2: Wakil Kepala Sekolah */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-base text-[#16163f]">
            2. Wakil Kepala Sekolah ({data.vicePrincipals.length})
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
          {data.vicePrincipals.map((vp, idx) => (
            <MemberEditorCard
              key={vp.id}
              member={vp}
              badge={`Wakasek #${idx + 1}`}
              onChange={(next) =>
                setData((p) => ({
                  ...p,
                  vicePrincipals: p.vicePrincipals.map((item, i) => (i === idx ? next : item)),
                }))
              }
              onRemove={
                data.vicePrincipals.length > 1
                  ? () =>
                      setData((p) => ({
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
            3. Koordinator BK, Dewan Guru &amp; Staf TU ({data.supportUnits.length})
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
          {data.supportUnits.map((unit, idx) => (
            <MemberEditorCard
              key={unit.id}
              member={unit}
              badge={`Unit #${idx + 1}`}
              showLinkField
              onChange={(next) =>
                setData((p) => ({
                  ...p,
                  supportUnits: p.supportUnits.map((item, i) => (i === idx ? next : item)),
                }))
              }
              onRemove={
                data.supportUnits.length > 1
                  ? () =>
                      setData((p) => ({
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
          member={data.studentsUnit}
          badge="Level 4 • Peserta Didik"
          onChange={(next) => setData((p) => ({ ...p, studentsUnit: next }))}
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
