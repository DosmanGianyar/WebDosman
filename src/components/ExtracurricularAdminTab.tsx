'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { swalConfirm } from '@/lib/swal';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Upload,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  X,
  Network,
  ArrowLeft,
} from 'lucide-react';
import { compressImageForUpload } from '@/lib/imageClient';
import StudentOrgAdminTab from '@/components/StudentOrgAdminTab';
import { parseExtraOrg } from '@/lib/studentOrg';
import type { ExtracurricularDTO } from '@/lib/extracurriculars';

interface SyncSummary {
  created: number;
  updated: number;
  deactivated: number;
  logosUpdated: number;
  totalSimak: number;
}

export default function ExtracurricularAdminTab({
  readOnlyCatalog = false,
}: {
  readOnlyCatalog?: boolean;
}) {
  const [items, setItems] = useState<ExtracurricularDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncSummary, setSyncSummary] = useState<SyncSummary | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [editingOrgExtra, setEditingOrgExtra] = useState<ExtracurricularDTO | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPembina, setFormPembina] = useState('');
  const [formKetua, setFormKetua] = useState('');
  const [formLogoUrl, setFormLogoUrl] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);

  async function fetchItems() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/extracurriculars', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat ekstrakurikuler');
      setItems(Array.isArray(data.extracurriculars) ? data.extracurriculars : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchItems();
  }, []);

  async function handleSyncSimak() {
    setSyncing(true);
    setError('');
    setNotice('');
    setSyncSummary(null);
    try {
      const res = await fetch('/api/sync/simak-extracurriculars', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menarik data ekstrakurikuler dari SIMAK');
      setSyncSummary(data as SyncSummary);
      setNotice('Sinkronisasi ekstrakurikuler dari SIMAK berhasil.');
      await fetchItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal sinkronisasi SIMAK');
    } finally {
      setSyncing(false);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setFormName('');
    setFormDesc('');
    setFormPembina('');
    setFormKetua('');
    setFormLogoUrl('');
    setFormActive(true);
    setModalOpen(true);
  }

  function openEditModal(item: ExtracurricularDTO) {
    setEditingId(item.id);
    setFormName(item.name);
    setFormDesc(item.description);
    setFormPembina(item.pembinaNames);
    setFormKetua(item.ketuaName);
    setFormLogoUrl(item.logoUrl);
    setFormActive(item.isActive);
    setModalOpen(true);
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError('');
    try {
      const compressed = await compressImageForUpload(file, {
        maxDimension: 800,
        quality: 0.9,
      });
      const fd = new FormData();
      fd.append('file', compressed);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah logo');
      setFormLogoUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah logo');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim()) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        name: formName.trim(),
        description: formDesc.trim(),
        pembinaNames: formPembina.trim(),
        ketuaName: formKetua.trim(),
        logoUrl: formLogoUrl.trim(),
        isActive: formActive,
      };
      const res = await fetch(
        editingId ? `/api/extracurriculars/${editingId}` : '/api/extracurriculars',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan data');
      setModalOpen(false);
      setNotice(editingId ? 'Data ekstrakurikuler diperbarui.' : 'Ekstrakurikuler berhasil ditambahkan.');
      await fetchItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: ExtracurricularDTO) {
    const confirmed = await swalConfirm({
      title: 'Hapus Ekstrakurikuler?',
      text: `Hapus ekstrakurikuler "${item.name}"?`,
      confirmText: 'Ya, Hapus',
      icon: 'warning',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/extracurriculars/${item.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus data');
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setNotice(`${item.name} dihapus.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus data');
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.pembinaNames.toLowerCase().includes(q) ||
        i.ketuaName.toLowerCase().includes(q)
    );
  }, [items, search]);

  if (editingOrgExtra) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setEditingOrgExtra(null)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue-dark hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Daftar Ekstrakurikuler
        </button>
        <StudentOrgAdminTab
          key={`admin-extra-org-${editingOrgExtra.id}`}
          initialData={parseExtraOrg(editingOrgExtra)}
          saveEndpoint={`/api/extracurriculars/${editingOrgExtra.id}/structure`}
          publicPath={`/ekstrakurikuler/${editingOrgExtra.id}`}
          onSaved={(serialized) => {
            setItems((prev) =>
              prev.map((x) =>
                x.id === editingOrgExtra.id ? { ...x, structureJson: serialized } : x
              )
            );
            setEditingOrgExtra((prev) => (prev ? { ...prev, structureJson: serialized } : null));
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">Kelola Ekstrakurikuler</h2>
            <p className="text-xs text-slate-600 max-w-2xl">
              Tarik daftar ekstrakurikuler aktif beserta logo, nama pembina, dan ketua ekstra langsung dari SIMAK (OSIS &amp; MPK dikelola terpisah di tab Struktur Organisasi).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/halaman/ekstrakulikuler"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Lihat Halaman Publik
            </a>
            {!readOnlyCatalog && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue-dark px-4 py-2 text-xs font-bold text-white hover:bg-brand-night"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Manual
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800 space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
            {syncSummary && (
              <p className="pl-6 text-emerald-700">
                Total dari SIMAK: <strong>{syncSummary.totalSimak}</strong> &middot; Baru:{' '}
                <strong>{syncSummary.created}</strong> &middot; Diperbarui:{' '}
                <strong>{syncSummary.updated}</strong> &middot; Logo baru:{' '}
                <strong>{syncSummary.logosUpdated}</strong> &middot; Nonaktif:{' '}
                <strong>{syncSummary.deactivated}</strong>
              </p>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama ekstra, pembina, atau ketua..."
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-brand-blue focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Memuat data ekstrakurikuler...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data ekstrakurikuler. Klik <strong>Tarik Data Ekstra dari SIMAK</strong> untuk mengisi otomatis.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.logoUrl || '/images/logo-dosman.webp?v=2'}
                      alt={item.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{item.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {item.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                      {item.simakId && (
                        <span className="rounded-full bg-sky-50 text-sky-700 px-2 py-0.5 text-[10px] font-semibold">
                          SIMAK
                        </span>
                      )}
                    </div>
                    <div className="space-y-0.5 text-xs text-slate-600 leading-relaxed break-words">
                      <p>
                        <span className="text-slate-400 font-medium">Pembina:</span>{' '}
                        <strong className="text-slate-800">{item.pembinaNames || '—'}</strong>
                      </p>
                      <p>
                        <span className="text-slate-400 font-medium">Ketua:</span>{' '}
                        <strong className="text-slate-800">{item.ketuaName || '—'}</strong>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => setEditingOrgExtra(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                  >
                    <Network className="w-3.5 h-3.5" />
                    Bagan
                  </button>
                  {!readOnlyCatalog && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="inline-flex items-center rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Hapus"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Ekstrakurikuler' : 'Tambah Ekstrakurikuler Manual'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl bg-slate-50 border border-slate-200 p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={formLogoUrl || '/images/logo-dosman.webp?v=2'}
                    alt="Preview logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingLogo ? 'Mengunggah...' : 'Upload Logo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleLogoUpload}
                      disabled={uploadingLogo}
                    />
                  </label>
                  {formLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setFormLogoUrl('')}
                      className="block text-xs text-rose-600 hover:underline"
                    >
                      Hapus logo
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Ekstrakurikuler
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Guru Pembina
                </label>
                <input
                  type="text"
                  value={formPembina}
                  onChange={(e) => setFormPembina(e.target.value)}
                  placeholder="Pisahkan dengan koma jika lebih dari 1"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Ketua Ekstra
                </label>
                <input
                  type="text"
                  value={formKetua}
                  onChange={(e) => setFormKetua(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                />
                Tampilkan di halaman publik (Aktif)
              </label>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || uploadingLogo}
                className="rounded-xl bg-brand-blue-dark px-5 py-2 text-xs font-bold text-white hover:bg-brand-night disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
