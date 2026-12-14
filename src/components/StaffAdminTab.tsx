'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  RefreshCw,
  Search,
  Edit3,
  Trash2,
  Upload,
  ExternalLink,
  Award,
  CheckCircle2,
  X,
  UserCheck,
  AlertCircle,
} from 'lucide-react';
import { compressImageForUpload } from '@/lib/imageClient';
import {
  compareStaffProfiles,
  type StaffCategory,
  type StaffProfileDTO,
  type StaffStatus,
} from '@/lib/staffTypes';

interface SyncSummary {
  created: number;
  updated: number;
  retired: number;
  reactivated: number;
  photosUpdated: number;
  totalSimak: number;
  syncedAt: string;
}

/** Format ISO date menjadi "DD Bulan YYYY" gaya Indonesia. */
function formatTmt(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function StaffAdminTab() {
  const [items, setItems] = useState<StaffProfileDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncSummary, setSyncSummary] = useState<SyncSummary | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [categoryFilter, setCategoryFilter] = useState<'all' | StaffCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StaffStatus>('all');
  const [search, setSearch] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<StaffCategory>('guru');
  const [formSubject, setFormSubject] = useState('');
  const [formServicePeriod, setFormServicePeriod] = useState('');
  const [formStatus, setFormStatus] = useState<StaffStatus>('aktif');
  const [formPhotoUrl, setFormPhotoUrl] = useState('');
  const [formSortOrder, setFormSortOrder] = useState(0);
  // Data DUK
  const [formPosition, setFormPosition] = useState('');
  const [formRankGrade, setFormRankGrade] = useState('');
  const [formEmploymentStatus, setFormEmploymentStatus] = useState('');
  const [formTmtDate, setFormTmtDate] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  async function fetchStaff() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/staff', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data guru & pegawai');
      setItems(Array.isArray(data.staff) ? data.staff : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchStaff();
  }, []);

  async function handleSyncSimak() {
    setSyncing(true);
    setError('');
    setNotice('');
    setSyncSummary(null);
    try {
      const res = await fetch('/api/sync/simak-staff', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menarik data dari SIMAK');
      setSyncSummary(data as SyncSummary);
      setNotice('Tarik data guru & pegawai dari SIMAK selesai.');
      await fetchStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menarik data dari SIMAK');
    } finally {
      setSyncing(false);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setFormName('');
    setFormCategory(categoryFilter === 'pegawai' ? 'pegawai' : 'guru');
    setFormSubject('');
    setFormServicePeriod('');
    setFormStatus('aktif');
    setFormPhotoUrl('');
    setFormSortOrder(items.length + 1);
    setFormPosition('');
    setFormRankGrade('');
    setFormEmploymentStatus('');
    setFormTmtDate('');
    setModalOpen(true);
  }

  function openEditModal(item: StaffProfileDTO) {
    setEditingId(item.id);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormSubject(item.subject);
    setFormServicePeriod(item.servicePeriod || '');
    setFormStatus(item.status);
    setFormPhotoUrl(item.photoUrl);
    setFormSortOrder(item.sortOrder);
    setFormPosition(item.position || '');
    setFormRankGrade(item.rankGrade || '');
    setFormEmploymentStatus(item.employmentStatus || '');
    setFormTmtDate(item.tmtDate ? item.tmtDate.slice(0, 10) : '');
    setModalOpen(true);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const compressed = await compressImageForUpload(file, {
        maxDimension: 1200,
        quality: 0.85,
      });
      const fd = new FormData();
      fd.append('file', compressed);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah foto');
      setFormPhotoUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim()) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        name: formName.trim(),
        category: formCategory,
        subject: formSubject.trim(),
        servicePeriod: formServicePeriod.trim(),
        status: formStatus,
        photoUrl: formPhotoUrl.trim(),
        sortOrder: formSortOrder,
        position: formPosition.trim(),
        rankGrade: formRankGrade.trim(),
        employmentStatus: formEmploymentStatus.trim(),
        tmtDate: formTmtDate || null,
      };
      const res = await fetch(editingId ? `/api/staff/${editingId}` : '/api/staff', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan data');
      setModalOpen(false);
      setNotice(editingId ? 'Data berhasil diperbarui.' : 'Data manual berhasil ditambahkan.');
      await fetchStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(item: StaffProfileDTO) {
    const nextStatus: StaffStatus = item.status === 'aktif' ? 'pensiun' : 'aktif';
    setError('');
    try {
      const res = await fetch(`/api/staff/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah status');
      setItems((prev) => prev.map((s) => (s.id === item.id ? data.staff : s)));
      setNotice(
        nextStatus === 'pensiun'
          ? `${item.name} dipindahkan ke daftar Purna Tugas / Pensiun.`
          : `${item.name} diaktifkan kembali.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status');
    }
  }

  async function handleDelete(item: StaffProfileDTO) {
    if (!confirm(`Hapus profil "${item.name}"?`)) return;
    setError('');
    try {
      const res = await fetch(`/api/staff/${item.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus data');
      setItems((prev) => prev.filter((s) => s.id !== item.id));
      setNotice(`${item.name} telah dihapus.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus data');
    }
  }

  const counts = useMemo(() => {
    const guruAktif = items.filter((i) => i.category === 'guru' && i.status === 'aktif').length;
    const pegawaiAktif = items.filter((i) => i.category === 'pegawai' && i.status === 'aktif').length;
    const totalPensiun = items.filter((i) => i.status === 'pensiun').length;
    const totalMutasi = items.filter((i) => i.status === 'mutasi').length;
    return { guruAktif, pegawaiAktif, totalPensiun, totalMutasi };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        (item.position || '').toLowerCase().includes(q)
      );
    });
    // Tampilkan sesuai urutan DUK agar admin melihat prioritas yang sama dengan publik
    return list.sort(compareStaffProfiles);
  }, [items, categoryFilter, statusFilter, search]);

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Kelola Profil Guru &amp; Pegawai
            </h2>
            <p className="text-xs text-slate-600 max-w-2xl">
              Tarik otomatis nama, mata pelajaran/bidang, jabatan, pangkat/golongan, TMT, dan status aktif/pensiun dari SIMAK. Foto profil sepenuhnya diunggah &amp; dikelola manual dari web sehingga tidak pernah tertimpa saat sinkron. Guru/pegawai asal SIMAK yang sudah tidak ada di SIMAK akan otomatis masuk ke tab <strong>Purna Tugas / Pensiun</strong>.
            </p>
            <p className="text-[11px] text-slate-500 max-w-2xl rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
              <strong>Urutan tampil (DUK):</strong> Jabatan struktural (Kepala Sekolah → Wakil Kepala
              Sekolah → Kepala Tata Usaha → Kepala Lab/Perpustakaan → Guru → Tenaga Administrasi) →
              Pangkat/Golongan tertinggi → TMT paling awal → usia → nama.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/halaman/profil-guru"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Profil Guru
            </a>
            <a
              href="/halaman/profil-pegawai"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Profil Pegawai
            </a>
            <button
              type="button"
              onClick={handleSyncSimak}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-blue/30 bg-brand-blue/10 px-3.5 py-2 text-xs font-bold text-brand-blue-dark hover:bg-brand-blue/15 disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Menarik data...' : 'Tarik Data dari SIMAK'}
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue-dark px-4 py-2 text-xs font-bold text-white hover:bg-brand-night transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Manual
            </button>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="rounded-xl bg-sky-50 border border-sky-100 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-sky-700">Guru Aktif</div>
            <div className="text-xl font-extrabold text-sky-950">{counts.guruAktif}</div>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-emerald-700">Pegawai Aktif</div>
            <div className="text-xl font-extrabold text-emerald-950">{counts.pegawaiAktif}</div>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-100 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-amber-700">Purna Tugas / Pensiun</div>
            <div className="text-xl font-extrabold text-amber-950">{counts.totalPensiun}</div>
          </div>
          <div className="rounded-xl bg-indigo-50 border border-indigo-100 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-indigo-700">Mutasi / Pindah Tugas</div>
            <div className="text-xl font-extrabold text-indigo-950">{counts.totalMutasi}</div>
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
                <strong>{syncSummary.updated}</strong> &middot; Masuk Pensiun:{' '}
                <strong>{syncSummary.retired}</strong>
                {syncSummary.reactivated > 0 && (
                  <>
                    {' '}
                    &middot; Aktif kembali: <strong>{syncSummary.reactivated}</strong>
                  </>
                )}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau mata pelajaran..."
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-brand-blue focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {(['all', 'guru', 'pegawai'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat === 'all' ? 'Semua' : cat === 'guru' ? 'Guru' : 'Pegawai'}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {(['all', 'aktif', 'pensiun', 'mutasi'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'all'
                ? 'Semua Status'
                : st === 'aktif'
                  ? 'Aktif'
                  : st === 'pensiun'
                    ? 'Pensiun'
                    : 'Mutasi'}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Memuat data guru &amp; pegawai...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data untuk filter ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-14 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center text-xs font-bold text-slate-500">
                    {item.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.photoUrl}
                        alt={item.name}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      item.name.slice(0, 2).toUpperCase()
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {item.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.category === 'guru'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {item.category}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.status === 'aktif'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'pensiun'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {item.status === 'aktif'
                          ? 'Aktif'
                          : item.status === 'pensiun'
                            ? 'Pensiun'
                            : 'Mutasi'}
                      </span>
                      <span className="rounded-full bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-semibold">
                        {item.source === 'simak' ? 'SIMAK' : 'Manual'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate">
                      {item.subject || (item.category === 'guru' ? 'Mata pelajaran belum diisi' : 'Bidang tugas belum diisi')}
                      {item.servicePeriod ? ` • Pengabdian: ${item.servicePeriod}` : ''}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.position ? `Jabatan: ${item.position}` : 'Tanpa jabatan struktural'}
                      {item.rankGrade ? ` • Golongan: ${item.rankGrade}` : ''}
                      {item.employmentStatus ? ` • ${item.employmentStatus}` : ''}
                      {item.tmtDate ? ` • TMT: ${formatTmt(item.tmtDate)}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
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
                    onClick={() => handleToggleStatus(item)}
                    title={item.status === 'aktif' ? 'Pindahkan ke Pensiun' : 'Aktifkan kembali'}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      item.status === 'aktif'
                        ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {item.status === 'aktif' ? (
                      <>
                        <Award className="w-3.5 h-3.5" />
                        Pensiunkan
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        Aktifkan
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="inline-flex items-center rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Hapus"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveForm}
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Profil Guru / Pegawai' : 'Tambah Profil Manual'}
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
              {/* Foto */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center text-xs text-slate-400">
                  {formPhotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formPhotoUrl}
                      alt="Preview"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    'Tanpa Foto'
                  )}
                </div>
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingPhoto ? 'Mengunggah...' : 'Upload Foto'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoUpload}
                      disabled={uploadingPhoto}
                    />
                  </label>
                  {formPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setFormPhotoUrl('')}
                      className="block text-xs text-rose-600 hover:underline"
                    >
                      Hapus foto
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap (dengan gelar jika ada)
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: I Wayan Sumartika, S.Pd., M.Pd."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as StaffCategory)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-blue focus:outline-none"
                  >
                    <option value="guru">Guru</option>
                    <option value="pegawai">Pegawai</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as StaffStatus)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-blue focus:outline-none"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="pensiun">Purna Tugas / Pensiun</option>
                    <option value="mutasi">Mutasi / Pindah Tugas</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {formCategory === 'guru' ? 'Mata Pelajaran yang Diampu' : 'Bidang / Tugas'}
                </label>
                <input
                  type="text"
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  placeholder={
                    formCategory === 'guru'
                      ? 'Contoh: Matematika, Informatika'
                      : 'Contoh: Tata Usaha, Perpustakaan, Laboran'
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Masa Pengabdian di SMAN 1 Gianyar (opsional)
                </label>
                <input
                  type="text"
                  value={formServicePeriod}
                  onChange={(e) => setFormServicePeriod(e.target.value)}
                  placeholder="Contoh: 2012 – 2025 atau 1998 – 2026"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jabatan Struktural (menentukan urutan DUK)
                </label>
                <input
                  type="text"
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                  placeholder="Contoh: Kepala Sekolah, Wakil Kepala Sekolah, Kepala Tata Usaha"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Kosongkan bila bukan jabatan struktural. Kepala Sekolah tampil paling awal,
                  disusul Wakil Kepala Sekolah, Kepala Tata Usaha, lalu guru/pegawai lain.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pangkat / Golongan Ruang
                  </label>
                  <input
                    type="text"
                    value={formRankGrade}
                    onChange={(e) => setFormRankGrade(e.target.value)}
                    placeholder="Contoh: Pembina (IV/a)"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">Golongan tinggi tampil lebih dulu.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Kepegawaian
                  </label>
                  <input
                    type="text"
                    value={formEmploymentStatus}
                    onChange={(e) => setFormEmploymentStatus(e.target.value)}
                    placeholder="Contoh: PNS, PPPK, Guru Tetap"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  TMT (Terhitung Mulai Tanggal)
                </label>
                <input
                  type="date"
                  value={formTmtDate}
                  onChange={(e) => setFormTmtDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">TMT lebih awal tampil lebih dulu.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Urutan Tampil Manual (opsional)
                </label>
                <input
                  type="number"
                  value={formSortOrder}
                  onChange={(e) => setFormSortOrder(Number(e.target.value) || 0)}
                  className="w-32 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-blue focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Urutan otomatis DUK (jabatan → golongan → TMT → usia) tetap menjadi prioritas
                  utama. Angka ini hanya dipakai sebagai cadangan.
                </p>
              </div>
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
                disabled={saving || uploadingPhoto}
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
