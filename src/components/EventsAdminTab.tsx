'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Trophy,
  Plus,
  ExternalLink,
  Copy,
  Check,
  UserPlus,
  Users,
  Trash2,
  KeyRound,
  Power,
  Shield,
  Calendar,
  FileSpreadsheet,
  Award,
  Loader2,
  X,
  RefreshCw,
} from 'lucide-react';
import { swalConfirm, swalError, swalPrompt, swalToast, swalWarning } from '@/lib/swal';

interface EventManagerDTO {
  id: number;
  username: string;
  name: string;
  isActive: boolean;
  createdAt: string;
}

interface EventSummaryDTO {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  year: number;
  isActive: boolean;
  registrationOpen: boolean;
  registrationStart: string | null;
  registrationEnd: string | null;
  allowMultiBranchPerNisn: boolean;
  certificateDownloadEnabled: boolean;
  createdAt: string;
  counts: {
    branches: number;
    registrations: number;
    certificateTemplates: number;
  };
  managers: EventManagerDTO[];
}

export default function EventsAdminTab({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [events, setEvents] = useState<EventSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Form buat kegiatan baru
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [allowMulti, setAllowMulti] = useState(false);
  const [useStarter, setUseStarter] = useState(true);

  // Modal kelola akun panitia
  const [managingEvent, setManagingEvent] = useState<EventSummaryDTO | null>(null);
  const [accUsername, setAccUsername] = useState('');
  const [accName, setAccName] = useState('');
  const [accPassword, setAccPassword] = useState('');
  const [savingAcc, setSavingAcc] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/events', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar kegiatan');
      const list: EventSummaryDTO[] = data.events || [];
      setEvents(list);
      setManagingEvent((prev) => (prev ? list.find((e) => e.id === prev.id) || null : null));
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal memuat kegiatan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug || slug === toSlug(name)) {
      setSlug(toSlug(val));
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          slug,
          tagline,
          year: Number(year),
          allowMultiBranchPerNisn: allowMulti,
          useStarterPreset: useStarter,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat kegiatan');
      swalToast(`Kegiatan "${data.event.name}" berhasil dibuat`);
      setName('');
      setSlug('');
      setTagline('');
      setShowCreateForm(false);
      await loadEvents();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal membuat kegiatan');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleEventActive = async (ev: EventSummaryDTO) => {
    const next = !ev.isActive;
    const ok = await swalConfirm({
      title: next ? `Aktifkan kegiatan "${ev.name}"?` : `Nonaktifkan kegiatan "${ev.name}"?`,
      text: next
        ? 'Halaman publik dan akun panitia kegiatan ini dapat diakses kembali.'
        : 'Halaman pendaftaran dan seluruh sesi aktif panitia kegiatan ini akan dihentikan sementara.',
      variant: next ? 'primary' : 'warning',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/admin/events/${ev.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah status kegiatan');
      swalToast(next ? 'Kegiatan diaktifkan' : 'Kegiatan dinonaktifkan');
      await loadEvents();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal mengubah status');
    }
  };

  const handleDeleteEvent = async (ev: EventSummaryDTO) => {
    const ok = await swalConfirm({
      title: `Hapus kegiatan "${ev.name}"?`,
      text: 'Semua cabang lomba, template, dan akun panitia kegiatan ini akan dihapus permanen.',
      variant: 'danger',
      confirmText: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/admin/events/${ev.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus kegiatan');
      swalToast('Kegiatan berhasil dihapus');
      await loadEvents();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menghapus kegiatan');
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingEvent) return;
    setSavingAcc(true);
    try {
      const res = await fetch(`/api/admin/events/${managingEvent.id}/accounts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: accUsername,
          name: accName,
          password: accPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat akun panitia');
      swalToast(`Akun "${data.account.username}" berhasil dibuat`);
      setAccUsername('');
      setAccName('');
      setAccPassword('');
      await loadEvents();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal membuat akun');
    } finally {
      setSavingAcc(false);
    }
  };

  const handleResetPassword = async (ev: EventSummaryDTO, acc: EventManagerDTO) => {
    const nextPw = await swalPrompt({
      title: `Reset Password "${acc.username}"`,
      inputLabel: 'Masukkan password baru (minimal 6 karakter)',
      inputPlaceholder: 'Minimal 6 karakter...',
      confirmText: 'Simpan Password',
    });
    if (nextPw === null) return;
    if (nextPw.trim().length < 6) {
      swalWarning('Password baru minimal 6 karakter.', 'Password Terlalu Pendek');
      return;
    }
    try {
      const res = await fetch(`/api/admin/events/${ev.id}/accounts/${acc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: nextPw.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal reset password');
      swalToast(`Password "${acc.username}" berhasil direset`);
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal reset password');
    }
  };

  const handleToggleAccount = async (ev: EventSummaryDTO, acc: EventManagerDTO) => {
    const ok = await swalConfirm({
      title: acc.isActive
        ? `Nonaktifkan akun "${acc.username}"?`
        : `Aktifkan kembali akun "${acc.username}"?`,
      text: acc.isActive
        ? 'Akun ini sementara tidak dapat login ke panel kegiatan.'
        : 'Akun ini akan dapat login kembali ke panel kegiatan.',
      icon: 'warning',
      variant: acc.isActive ? 'warning' : 'success',
      confirmText: acc.isActive ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/admin/events/${ev.id}/accounts/${acc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !acc.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah status akun');
      swalToast(acc.isActive ? 'Akun dinonaktifkan' : 'Akun diaktifkan');
      await loadEvents();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal mengubah status akun');
    }
  };

  const handleDeleteAccount = async (ev: EventSummaryDTO, acc: EventManagerDTO) => {
    const ok = await swalConfirm({
      title: `Hapus akun panitia "${acc.username}"?`,
      text: 'Akun ini tidak lagi dapat masuk ke panel kegiatan.',
      variant: 'danger',
      confirmText: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/admin/events/${ev.id}/accounts/${acc.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus akun');
      swalToast('Akun panitia dihapus');
      await loadEvents();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menghapus akun');
    }
  };

  const copyPublicUrl = (evSlug: string) => {
    const url = `${window.location.origin}/kegiatan/${evSlug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(evSlug);
    swalToast('Tautan pendaftaran disalin');
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-night via-brand-deep to-brand-blue-dark text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-gold-light mb-1">
            <Trophy className="w-4 h-4" /> Portal Multi-Kegiatan & Lomba Terisolasi
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">Kelola Kegiatan & Akun Panitia</h2>
          <p className="text-sm text-slate-200 mt-1 max-w-2xl">
            Setiap kegiatan (mis. MACDOS, lomba mata pelajaran, atau event lainnya) memiliki halaman
            pendaftaran publik, panel panitia, formulir, peserta berbasis NISN, dan E-Sertifikat yang
            terpisah sepenuhnya dari pengelolaan CMS Web dan kegiatan lain.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadEvents}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Segarkan
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gold hover:bg-amber-400 text-slate-950 text-sm font-bold shadow transition"
          >
            <Plus className="w-4 h-4" /> Buat Kegiatan Baru
          </button>
        </div>
      </div>

      {/* Form Buat Kegiatan */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateEvent}
          className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900">Tambah Kegiatan / Lomba Baru</h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Kegiatan / Lomba *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Contoh: MACDOS 2026"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-blue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Slug URL (unik) *
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden bg-slate-50">
                <span className="px-2.5 text-xs text-slate-500 font-mono">/kegiatan/</span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(toSlug(e.target.value))}
                  placeholder="macdos"
                  className="w-full bg-white px-2.5 py-2.5 text-sm font-mono focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tahun *</label>
              <input
                type="number"
                required
                min={2020}
                max={2100}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-blue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tagline / Deskripsi Singkat
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Contoh: Malini Academic Championship DOSMAN — Olimpiade Mata Pelajaran Tingkat SMP/SMA"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-blue focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowMulti}
                onChange={(e) => setAllowMulti(e.target.checked)}
                className="rounded border-slate-300"
              />
              Izinkan 1 NISN mendaftar lebih dari 1 cabang mapel berbeda
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={useStarter}
                onChange={(e) => setUseStarter(e.target.checked)}
                className="rounded border-slate-300"
              />
              Sertakan contoh field awal Form Builder (Guru Pembina & Kartu Pelajar)
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-sm font-bold disabled:opacity-60"
            >
              {creating && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan Kegiatan
            </button>
          </div>
        </form>
      )}

      {/* Daftar Kegiatan */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-brand-blue" />
          Memuat daftar kegiatan...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-12 text-center space-y-2">
          <Trophy className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700">Belum ada kegiatan / lomba yang dibuat</p>
          <p className="text-sm text-slate-500">
            Klik <strong>Buat Kegiatan Baru</strong> untuk menambahkan MACDOS atau kegiatan lainnya,
            lalu buatkan akun login khusus bagi panitia kegiatan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {events.map((ev) => (
            <div
              key={ev.id}
              className={`rounded-2xl bg-white border p-5 shadow-sm flex flex-col justify-between gap-4 ${ev.isActive ? 'border-slate-200' : 'border-rose-200 bg-rose-50/30'
                }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{ev.name}</h3>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                        {ev.year}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${ev.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                          }`}
                      >
                        {ev.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${ev.registrationOpen
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-amber-100 text-amber-800'
                          }`}
                      >
                        {ev.registrationOpen ? 'Pendaftaran Buka' : 'Pendaftaran Tutup'}
                      </span>
                    </div>
                    {ev.tagline && (
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ev.tagline}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2 text-xs font-mono text-brand-blue">
                      <span>/kegiatan/{ev.slug}</span>
                      <button
                        type="button"
                        onClick={() => copyPublicUrl(ev.slug)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-brand-blue font-sans font-semibold"
                      >
                        {copiedSlug === ev.slug ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        Salin Link
                      </button>
                    </div>
                  </div>
                </div>

                {/* Statistik Ringkas */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-lg font-extrabold text-slate-900">
                      {ev.counts.branches}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                      <Calendar className="w-3 h-3" /> Cabang
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-lg font-extrabold text-brand-blue">
                      {ev.counts.registrations}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                      <FileSpreadsheet className="w-3 h-3" /> Pendaftar
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-lg font-extrabold text-amber-700">
                      {ev.counts.certificateTemplates}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                      <Award className="w-3 h-3" /> Sertifikat
                    </div>
                  </div>
                </div>

                {/* Daftar Akun Panitia Ringkas */}
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-brand-blue" />
                      Akun Panitia Terikat ({ev.managers.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setManagingEvent(ev)}
                      className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Kelola Akun
                    </button>
                  </div>
                  {ev.managers.length === 0 ? (
                    <p className="text-xs text-amber-700">
                      Belum ada akun panitia. Buat akun agar panitia bisa login ke{' '}
                      <code>/panel-kegiatan/{ev.slug}</code>.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {ev.managers.map((m) => (
                        <span
                          key={m.id}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium border ${m.isActive
                            ? 'bg-white border-slate-200 text-slate-700'
                            : 'bg-rose-50 border-rose-200 text-rose-700 line-through'
                            }`}
                        >
                          @{m.username}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Aksi Kartu */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/kegiatan/${ev.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Halaman Publik
                  </Link>
                  {isSuperAdmin && (
                    <Link
                      href={`/panel-kegiatan/${ev.slug}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-xs font-bold"
                    >
                      <Shield className="w-3.5 h-3.5" /> Buka Panel (Superadmin)
                    </Link>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleEventActive(ev)}
                    title={ev.isActive ? 'Nonaktifkan kegiatan' : 'Aktifkan kegiatan'}
                    className={`p-2 rounded-lg border text-xs font-semibold ${ev.isActive
                      ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                      : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(ev)}
                    title="Hapus kegiatan"
                    className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Kelola Akun Panitia */}
      {managingEvent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-brand-night text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-brand-gold-light font-bold">
                  Akun Panitia Kegiatan (Terisolasi)
                </p>
                <h3 className="text-lg font-bold">{managingEvent.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setManagingEvent(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <form
                onSubmit={handleCreateAccount}
                className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
              >
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-brand-blue" />
                  Tambah Akun Panitia Baru (Login di /login → otomatis masuk /panel-kegiatan/
                  {managingEvent.slug})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={accUsername}
                    onChange={(e) => setAccUsername(e.target.value)}
                    placeholder={`Username (mis. panitia_${managingEvent.slug})`}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={accName}
                    onChange={(e) => setAccName(e.target.value)}
                    placeholder="Nama Panitia / Pengelola"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={accPassword}
                    onChange={(e) => setAccPassword(e.target.value)}
                    placeholder="Password awal (min. 6 karakter)"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={savingAcc}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-sm font-bold disabled:opacity-60"
                  >
                    {savingAcc && <Loader2 className="w-4 h-4 animate-spin" />}
                    Buat Akun
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Daftar Akun Panitia ({managingEvent.managers.length})
                </h4>
                {managingEvent.managers.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    Belum ada akun panitia untuk kegiatan ini.
                  </p>
                ) : (
                  managingEvent.managers.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5"
                    >
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          {acc.name}{' '}
                          <span className="font-mono text-xs text-brand-blue">@{acc.username}</span>
                        </div>
                        <div className="text-xs text-slate-500">
                          Status:{' '}
                          <span className={acc.isActive ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                            {acc.isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleResetPassword(managingEvent, acc)}
                          title="Reset Password"
                          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleAccount(managingEvent, acc)}
                          title={acc.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          className="p-2 rounded-lg border border-slate-200 text-amber-700 hover:bg-amber-50"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAccount(managingEvent, acc)}
                          title="Hapus Akun"
                          className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function toSlug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}
