'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  ClipboardCheck,
  Search,
  Upload,
  Download,
  Award,
  Users,
  User,
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Phone,
  MapPin,
  Calendar,
  Loader2,
  Plus,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import type {
  EventContactInfo,
  EventFormField,
  EventPaymentConfig,
} from '@/lib/competitionEvents';

interface PublicEventProps {
  event: {
    slug: string;
    name: string;
    tagline: string;
    description: string;
    year: number;
    bannerUrl: string;
    logoUrl: string;
    guidebookUrl: string;
    registrationOpen: boolean;
    closedReason: string;
    registrationStart: string;
    registrationEnd: string;
    allowMultiBranchPerNisn: boolean;
    requireParticipantPhoto: boolean;
    certificateDownloadEnabled: boolean;
    formSchema: EventFormField[];
    paymentConfig: EventPaymentConfig;
    contactInfo: EventContactInfo;
  };
  branches: Array<{
    id: number;
    code: string;
    name: string;
    level: string;
    participantType: 'individu' | 'tim';
    teamMinSize: number;
    teamMaxSize: number;
    quota: number | null;
    usedCount: number;
    feeAmount: number;
    description: string;
  }>;
  initialTab: 'daftar' | 'cek';
  initialNisn: string;
}

interface LookupItem {
  registrationNo: string;
  roleInTeam: string;
  nisn: string;
  participantName: string;
  teamName: string;
  schoolName: string;
  branchName: string;
  branchLevel: string;
  status: string;
  paymentStatus: string;
  feeAmount: number;
  reviewNote: string;
  awardLabel: string;
  certificateAvailable: boolean;
  certificateNumber: string;
  proofDownloadUrl: string;
  certificateDownloadUrl: string | null;
  members: Array<{ nisn: string; fullName: string; gradeLevel: string }>;
  registeredAt: string;
}

export default function EventPublicPortalClient({
  event,
  branches,
  initialTab,
  initialNisn,
}: PublicEventProps) {
  const [tab, setTab] = useState<'daftar' | 'cek'>(initialTab);

  // Form pendaftaran state
  const [branchId, setBranchId] = useState<string>(branches[0] ? String(branches[0].id) : '');
  const [nisn, setNisn] = useState('');
  const [fullName, setFullName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [members, setMembers] = useState<
    Array<{ nisn: string; fullName: string; gradeLevel: string }>
  >([]);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successResult, setSuccessResult] = useState<{
    registrationNo: string;
    nisn: string;
    fullName: string;
    teamName: string;
    branchName: string;
    proofDownloadUrl: string;
  } | null>(null);

  // Cek status via NISN
  const [lookupNisn, setLookupNisn] = useState(initialNisn);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupItems, setLookupItems] = useState<LookupItem[] | null>(null);

  const selectedBranch = useMemo(
    () => branches.find((b) => String(b.id) === branchId) || null,
    [branches, branchId]
  );

  // Sesuaikan jumlah baris anggota tim saat cabang bertipe tim dipilih
  useEffect(() => {
    if (!selectedBranch || selectedBranch.participantType !== 'tim') {
      setMembers([]);
      return;
    }
    const minAdditional = Math.max(1, selectedBranch.teamMinSize - 1);
    setMembers((prev) => {
      if (prev.length >= minAdditional && prev.length <= selectedBranch.teamMaxSize - 1) {
        return prev;
      }
      return Array.from({ length: minAdditional }, () => ({
        nisn: '',
        fullName: '',
        gradeLevel: '',
      }));
    });
  }, [selectedBranch]);

  const runLookup = async (targetNisn: string) => {
    const clean = targetNisn.replace(/\D+/g, '');
    if (clean.length !== 10) {
      setLookupError('Masukkan NISN tepat 10 digit angka.');
      return;
    }
    setLookupError('');
    setLookupLoading(true);
    try {
      const res = await fetch(`/api/public/events/${event.slug}/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nisn: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memeriksa NISN');
      setLookupItems(data.items || []);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Gagal memeriksa NISN');
    } finally {
      setLookupLoading(false);
    }
  };

  useEffect(() => {
    if (initialNisn && initialNisn.length === 10) {
      runLookup(initialNisn);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePublicUpload = async (
    file: File,
    kind: 'photo' | 'payment' | 'attachment',
    key: string,
    onDone: (url: string) => void
  ) => {
    setUploadingKey(key);
    setFormError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('kind', kind);
      const res = await fetch(`/api/public/events/${event.slug}/upload`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah berkas');
      onDone(data.url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal unggah berkas');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/events/${event.slug}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId: Number(branchId),
          nisn,
          fullName,
          teamName,
          schoolName,
          gradeLevel,
          phone,
          email,
          photoUrl,
          paymentProofUrl,
          members,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pendaftaran gagal');
      setSuccessResult(data.registration);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Terjadi kesalahan saat mendaftar');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleCheckboxAnswer = (fieldId: string, option: string) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[fieldId]) ? (prev[fieldId] as string[]) : [];
      const exists = current.includes(option);
      return {
        ...prev,
        [fieldId]: exists ? current.filter((x) => x !== option) : [...current, option],
      };
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
      {/* Hero Banner Kegiatan */}
      <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-brand-night via-brand-deep to-brand-blue-dark text-white shadow-xl border border-slate-200/20">
        {event.bannerUrl && (
          <div className="w-full max-h-72 overflow-hidden bg-slate-900">
            <img
              src={event.bannerUrl}
              alt={event.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            {event.logoUrl && (
              <img
                src={event.logoUrl}
                alt={`Logo ${event.name}`}
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-2xl bg-white/10 p-2 border border-white/15 shrink-0"
              />
            )}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-gold/20 text-brand-gold-light border border-brand-gold/40">
                  <Trophy className="w-3.5 h-3.5" /> Kegiatan Resmi DOSMAN {event.year}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    event.registrationOpen
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                      : 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                  }`}
                >
                  {event.registrationOpen ? 'Pendaftaran Dibuka' : 'Pendaftaran Ditutup'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">{event.name}</h1>
              {event.tagline && <p className="text-sm text-slate-200">{event.tagline}</p>}
              <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
                {event.contactInfo.venue && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-gold-light" />{' '}
                    {event.contactInfo.venue}
                  </span>
                )}
                {event.contactInfo.eventDateText && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-brand-gold-light" />{' '}
                    {event.contactInfo.eventDateText}
                  </span>
                )}
                {event.contactInfo.whatsapp && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-brand-gold-light" /> CP:{' '}
                    {event.contactInfo.contactPerson ? `${event.contactInfo.contactPerson} (` : ''}
                    {event.contactInfo.whatsapp}
                    {event.contactInfo.contactPerson ? ')' : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          {event.guidebookUrl && (
            <a
              href={event.guidebookUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gold hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold shadow shrink-0"
            >
              <FileText className="w-4 h-4" /> Unduh Juknis (PDF)
            </a>
          )}
        </div>
      </div>

      {/* Deskripsi Umum jika ada */}
      {event.description && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 text-sm text-slate-700 whitespace-pre-line shadow-sm">
          {event.description}
        </div>
      )}

      {/* Switcher Tab Publik */}
      <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setTab('daftar')}
          className={`flex items-center justify-center gap-2 py-3 rounded-xl text-xs sm:text-sm font-bold transition ${
            tab === 'daftar'
              ? 'bg-brand-night text-white shadow'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" /> Formulir Pendaftaran
        </button>
        <button
          type="button"
          onClick={() => setTab('cek')}
          className={`flex items-center justify-center gap-2 py-3 rounded-xl text-xs sm:text-sm font-bold transition ${
            tab === 'cek'
              ? 'bg-brand-night text-white shadow'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Search className="w-4 h-4" /> Cek Status, Kartu &amp; E-Sertifikat (NISN)
        </button>
      </div>

      {/* TAB 1: FORMULIR PENDAFTARAN */}
      {tab === 'daftar' && (
        <div className="space-y-6">
          {successResult ? (
            <div className="rounded-3xl bg-white border-2 border-emerald-300 p-6 sm:p-8 shadow-sm text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Pendaftaran Berhasil Dikirim!
                </h2>
                <p className="text-sm text-slate-600">
                  Data pendaftaran atas nama <strong>{successResult.fullName}</strong> (NISN{' '}
                  <span className="font-mono font-bold">{successResult.nisn}</span>) pada cabang{' '}
                  <strong>{successResult.branchName}</strong> telah tercatat.
                </p>
              </div>
              <div className="inline-block rounded-2xl bg-slate-50 border border-slate-200 px-6 py-3">
                <div className="text-[11px] font-bold uppercase text-slate-500">Nomor Peserta</div>
                <div className="text-xl font-mono font-extrabold text-brand-night">
                  {successResult.registrationNo}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={successResult.proofDownloadUrl}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-sm font-bold shadow"
                >
                  <Download className="w-4 h-4" /> Unduh Bukti Pendaftaran / Kartu Peserta (PDF)
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setLookupNisn(successResult.nisn);
                    setSuccessResult(null);
                    setTab('cek');
                    runLookup(successResult.nisn);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Search className="w-4 h-4" /> Cek Status Pendaftaran
                </button>
              </div>
            </div>
          ) : !event.registrationOpen ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-8 text-center space-y-2">
              <Clock className="w-10 h-10 text-amber-600 mx-auto" />
              <h2 className="font-bold text-lg text-amber-950">Pendaftaran Belum / Sudah Ditutup</h2>
              <p className="text-sm text-amber-900">{event.closedReason}</p>
              <button
                type="button"
                onClick={() => setTab('cek')}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-night text-white text-xs font-bold"
              >
                <Search className="w-4 h-4" /> Cek Status / Unduh E-Sertifikat via NISN
              </button>
            </div>
          ) : branches.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              Panitia belum membuka cabang lomba pada kegiatan ini.
            </div>
          ) : (
            <form
              onSubmit={handleRegister}
              className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
            >
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* 1. Pilih Cabang Lomba */}
              <div className="space-y-3">
                <h2 className="text-base font-bold text-brand-night border-b border-slate-100 pb-2">
                  1. Pilih Cabang Lomba / Bidang Mata Pelajaran
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {branches.map((b) => {
                    const selected = String(b.id) === branchId;
                    const full = b.quota !== null && b.usedCount >= b.quota;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={full}
                        onClick={() => setBranchId(String(b.id))}
                        className={`text-left rounded-2xl border p-4 transition ${
                          selected
                            ? 'border-brand-blue bg-sky-50/70 ring-2 ring-brand-blue/20'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        } ${full ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-sm text-slate-900">{b.name}</div>
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {b.code}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            {b.participantType === 'tim' ? (
                              <>
                                <Users className="w-3.5 h-3.5 text-indigo-600" /> Tim (
                                {b.teamMinSize}–{b.teamMaxSize} org)
                              </>
                            ) : (
                              <>
                                <User className="w-3.5 h-3.5 text-brand-blue" /> Individu
                              </>
                            )}
                          </span>
                          <span>• {b.level}</span>
                          <span>
                            •{' '}
                            {b.feeAmount > 0
                              ? `Rp ${b.feeAmount.toLocaleString('id-ID')}`
                              : 'Gratis'}
                          </span>
                          {b.quota !== null && (
                            <span className={full ? 'text-rose-600 font-bold' : ''}>
                              • {full ? 'Penuh' : `Sisa ${b.quota - b.usedCount}`}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Identitas Peserta (Primary Key: NISN) */}
              <div className="space-y-4">
                <h2 className="text-base font-bold text-brand-night border-b border-slate-100 pb-2">
                  2. Data Utama {selectedBranch?.participantType === 'tim' ? 'Ketua Tim' : 'Peserta'}{' '}
                  (NISN sebagai Kunci Utama)
                </h2>

                {selectedBranch?.participantType === 'tim' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Tim / Regu *
                    </label>
                    <input
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Contoh: Tim Garuda SMPN 1 Gianyar"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      NISN {selectedBranch?.participantType === 'tim' ? 'Ketua Tim' : 'Peserta'}{' '}
                      (10 Digit Angka) *
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={10}
                      value={nisn}
                      onChange={(e) => setNisn(e.target.value.replace(/\D+/g, '').slice(0, 10))}
                      placeholder="Contoh: 0091234567"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Lengkap (Sesuai Ijazah/Rapor untuk Sertifikat) *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nama lengkap tanpa disingkat"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Asal Sekolah *
                    </label>
                    <input
                      type="text"
                      required
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="Contoh: SMP Negeri 1 Gianyar"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kelas / Tingkat
                    </label>
                    <input
                      type="text"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      placeholder="Contoh: IX A / XI MIPA 1"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      No. WhatsApp Aktif *
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email (Opsional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                {/* Upload Pas Foto Peserta */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt="Pas Foto"
                      className="w-20 h-24 object-cover rounded-xl border border-slate-300 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-24 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0 text-center px-1">
                      PAS FOTO
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <div className="text-sm font-bold text-slate-800">
                      Upload Pas Foto Peserta {event.requireParticipantPhoto && '*'}
                    </div>
                    <p className="text-xs text-slate-500">
                      Foto rapi (JPG/PNG/WebP, maks. 5 MB) untuk ditampilkan pada Kartu Peserta /
                      Bukti Pendaftaran PDF.
                    </p>
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-brand-blue text-xs font-bold text-slate-800 cursor-pointer">
                      {uploadingKey === 'photo' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5 text-brand-blue" />
                      )}
                      {photoUrl ? 'Ganti Pas Foto' : 'Pilih Pas Foto'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handlePublicUpload(f, 'photo', 'photo', setPhotoUrl);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Anggota Tim (jika tipe cabang = tim) */}
              {selectedBranch?.participantType === 'tim' && (
                <div className="space-y-3 rounded-2xl bg-indigo-50/50 border border-indigo-200 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-1.5">
                        <Users className="w-4 h-4" /> Data Anggota Tim Lainnya (Total Tim:{' '}
                        {selectedBranch.teamMinSize}–{selectedBranch.teamMaxSize} Orang termasuk
                        Ketua)
                      </h3>
                      <p className="text-xs text-indigo-800">
                        Setiap anggota tim wajib mencantumkan NISN (10 digit) agar dapat mengunduh
                        E-Sertifikat atas namanya sendiri.
                      </p>
                    </div>
                    {1 + members.length < selectedBranch.teamMaxSize && (
                      <button
                        type="button"
                        onClick={() =>
                          setMembers((prev) => [
                            ...prev,
                            { nisn: '', fullName: '', gradeLevel: '' },
                          ])
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah Anggota
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {members.map((m, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-white border border-indigo-100 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                      >
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            NISN Anggota #{idx + 2} *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={10}
                            inputMode="numeric"
                            value={m.nisn}
                            onChange={(e) => {
                              const val = e.target.value.replace(/\D+/g, '').slice(0, 10);
                              setMembers((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, nisn: val } : it))
                              );
                            }}
                            placeholder="10 digit NISN"
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono"
                          />
                        </div>
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Nama Lengkap Anggota #{idx + 2} *
                          </label>
                          <input
                            type="text"
                            required
                            value={m.fullName}
                            onChange={(e) =>
                              setMembers((prev) =>
                                prev.map((it, i) =>
                                  i === idx ? { ...it, fullName: e.target.value } : it
                                )
                              )
                            }
                            placeholder="Nama lengkap anggota"
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Kelas
                          </label>
                          <input
                            type="text"
                            value={m.gradeLevel}
                            onChange={(e) =>
                              setMembers((prev) =>
                                prev.map((it, i) =>
                                  i === idx ? { ...it, gradeLevel: e.target.value } : it
                                )
                              )
                            }
                            placeholder="IX B"
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          {1 + members.length > selectedBranch.teamMinSize && (
                            <button
                              type="button"
                              onClick={() =>
                                setMembers((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Pertanyaan Tambahan Form Builder (Google Form Style) */}
              {event.formSchema.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-base font-bold text-brand-night border-b border-slate-100 pb-2">
                    3. Informasi Tambahan &amp; Berkas Persyaratan
                  </h2>
                  {event.formSchema.map((field) => {
                    if (field.type === 'section') {
                      return (
                        <div key={field.id} className="pt-2">
                          <h3 className="text-sm font-bold text-slate-900">{field.label}</h3>
                          {field.description && (
                            <p className="text-xs text-slate-500">{field.description}</p>
                          )}
                        </div>
                      );
                    }
                    const val = answers[field.id];
                    return (
                      <div key={field.id} className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">
                          {field.label} {field.required && <span className="text-rose-600">*</span>}
                        </label>
                        {field.description && (
                          <p className="text-xs text-slate-500">{field.description}</p>
                        )}

                        {field.type === 'paragraph' ? (
                          <textarea
                            rows={3}
                            required={field.required}
                            placeholder={field.placeholder}
                            value={typeof val === 'string' ? val : ''}
                            onChange={(e) =>
                              setAnswers((p) => ({ ...p, [field.id]: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                          />
                        ) : field.type === 'dropdown' ? (
                          <select
                            required={field.required}
                            value={typeof val === 'string' ? val : ''}
                            onChange={(e) =>
                              setAnswers((p) => ({ ...p, [field.id]: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                          >
                            <option value="">-- Pilih --</option>
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'radio' ? (
                          <div className="space-y-1.5">
                            {(field.options || []).map((opt) => (
                              <label
                                key={opt}
                                className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                              >
                                <input
                                  type="radio"
                                  name={`field_${field.id}`}
                                  required={field.required}
                                  checked={val === opt}
                                  onChange={() =>
                                    setAnswers((p) => ({ ...p, [field.id]: opt }))
                                  }
                                />
                                {opt}
                              </label>
                            ))}
                          </div>
                        ) : field.type === 'checkbox' ? (
                          <div className="space-y-1.5">
                            {(field.options || []).map((opt) => {
                              const checked = Array.isArray(val) && val.includes(opt);
                              return (
                                <label
                                  key={opt}
                                  className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleCheckboxAnswer(field.id, opt)}
                                    className="rounded border-slate-300"
                                  />
                                  {opt}
                                </label>
                              );
                            })}
                          </div>
                        ) : field.type === 'file' ? (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs text-slate-600 truncate">
                              {typeof val === 'string' && val ? (
                                <a
                                  href={val}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-brand-blue font-bold underline"
                                >
                                  Berkas berhasil diunggah (Lihat)
                                </a>
                              ) : (
                                'Belum ada berkas dipilih (JPG/PNG/WebP/PDF, maks. 5 MB)'
                              )}
                            </div>
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-brand-blue text-xs font-bold cursor-pointer">
                              {uploadingKey === field.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 text-brand-blue" />
                              )}
                              Unggah Berkas
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,.pdf"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) {
                                    handlePublicUpload(f, 'attachment', field.id, (url) =>
                                      setAnswers((p) => ({ ...p, [field.id]: url }))
                                    );
                                  }
                                }}
                              />
                            </label>
                          </div>
                        ) : (
                          <input
                            type={
                              field.type === 'number'
                                ? 'number'
                                : field.type === 'date'
                                  ? 'date'
                                  : 'text'
                            }
                            required={field.required}
                            placeholder={field.placeholder}
                            value={typeof val === 'string' ? val : ''}
                            onChange={(e) =>
                              setAnswers((p) => ({ ...p, [field.id]: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 4. Pembayaran & Bukti Transfer (otomatis muncul jika cabang berbayar) */}
              {selectedBranch && selectedBranch.feeAmount > 0 && (
                <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-amber-950 flex items-center gap-2">
                      <CreditCard className="w-4 h-4" /> Pembayaran &amp; Bukti Transfer
                    </h2>
                    <span className="px-3 py-1 rounded-full bg-amber-200/80 text-amber-950 text-sm font-extrabold">
                      Biaya: Rp {selectedBranch.feeAmount.toLocaleString('id-ID')}
                    </span>
                  </div>

                  {(event.paymentConfig.bankName ||
                    event.paymentConfig.accountNumber ||
                    event.paymentConfig.qrisImageUrl) && (
                    <div className="rounded-xl bg-white border border-amber-200 p-4 flex flex-col sm:flex-row items-start justify-between gap-4 text-xs sm:text-sm">
                      <div className="space-y-1">
                        {event.paymentConfig.bankName && (
                          <div>
                            Bank: <strong>{event.paymentConfig.bankName}</strong>
                          </div>
                        )}
                        {event.paymentConfig.accountNumber && (
                          <div>
                            No. Rekening:{' '}
                            <strong className="font-mono text-brand-night">
                              {event.paymentConfig.accountNumber}
                            </strong>
                          </div>
                        )}
                        {event.paymentConfig.accountHolder && (
                          <div>
                            Atas Nama: <strong>{event.paymentConfig.accountHolder}</strong>
                          </div>
                        )}
                        {event.paymentConfig.notes && (
                          <p className="text-xs text-slate-600 pt-1">
                            {event.paymentConfig.notes}
                          </p>
                        )}
                      </div>
                      {event.paymentConfig.qrisImageUrl && (
                        <img
                          src={event.paymentConfig.qrisImageUrl}
                          alt="QRIS Pembayaran"
                          className="w-28 h-28 object-contain rounded-lg border p-1 shrink-0"
                        />
                      )}
                    </div>
                  )}

                  <div className="rounded-xl bg-white border border-amber-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-700">
                      <strong>Upload Bukti Transfer Pembayaran *</strong>
                      <div className="text-slate-500">
                        {paymentProofUrl ? (
                          <a
                            href={paymentProofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 font-bold underline"
                          >
                            Bukti transfer berhasil diunggah (Lihat)
                          </a>
                        ) : (
                          'Unggah foto struk/screenshot transfer (JPG, PNG, WebP, atau PDF, maks. 5 MB)'
                        )}
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer">
                      {uploadingKey === 'payment' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      {paymentProofUrl ? 'Ganti Bukti' : 'Upload Bukti Transfer'}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handlePublicUpload(f, 'payment', 'payment', setPaymentProofUrl);
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || Boolean(uploadingKey)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-brand-blue hover:bg-brand-blue-dark text-white text-sm font-bold shadow-md disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Kirim Pendaftaran Sekarang
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: CEK STATUS, BUKTI PENDAFTARAN & UNDUH E-SERTIFIKAT VIA NISN */}
      {tab === 'cek' && (
        <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Cek Status Pendaftaran &amp; Unduh E-Sertifikat
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Masukkan <strong>NISN (10 digit)</strong> peserta (individu, ketua tim, maupun anggota
              tim) untuk melihat status verifikasi, mengunduh Bukti Pendaftaran / Kartu Peserta,
              serta mengunduh E-Sertifikat PDF.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runLookup(lookupNisn);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={lookupNisn}
              onChange={(e) => setLookupNisn(e.target.value.replace(/\D+/g, '').slice(0, 10))}
              placeholder="Masukkan 10 digit NISN..."
              className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-mono"
            />
            <button
              type="submit"
              disabled={lookupLoading}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand-night hover:bg-brand-blue-dark text-white text-sm font-bold disabled:opacity-60"
            >
              {lookupLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Periksa NISN
            </button>
          </form>

          {lookupError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {lookupError}
            </div>
          )}

          {lookupItems !== null && (
            <div className="space-y-4">
              {lookupItems.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-8 text-center text-sm text-slate-500">
                  NISN <strong className="font-mono">{lookupNisn}</strong> belum terdaftar pada
                  kegiatan <strong>{event.name}</strong>.
                </div>
              ) : (
                lookupItems.map((item) => (
                  <div
                    key={`${item.registrationNo}-${item.nisn}`}
                    className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-brand-night text-white">
                            {item.registrationNo}
                          </span>
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-brand-blue">
                            {item.roleInTeam}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                          {item.participantName}
                        </h3>
                        <p className="text-xs text-slate-600">
                          NISN: <strong className="font-mono">{item.nisn}</strong> •{' '}
                          {item.schoolName} • Cabang: <strong>{item.branchName}</strong> (
                          {item.branchLevel})
                        </p>
                        {item.teamName && (
                          <p className="text-xs text-indigo-700 font-semibold mt-0.5">
                            Tim: {item.teamName}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        {item.status === 'verified' ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Terverifikasi
                          </span>
                        ) : item.status === 'rejected' ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                            <XCircle className="w-3.5 h-3.5" /> Ditolak
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                            <Clock className="w-3.5 h-3.5" /> Menunggu Verifikasi Panitia
                          </span>
                        )}
                        <span className="text-xs text-slate-600">
                          Predikat: <strong>{item.awardLabel}</strong>
                        </span>
                      </div>
                    </div>

                    {item.reviewNote && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950">
                        <strong>Catatan Panitia:</strong> {item.reviewNote}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <a
                        href={item.proofDownloadUrl}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-xs font-bold shadow-sm"
                      >
                        <Download className="w-4 h-4" /> Unduh Bukti Pendaftaran / Kartu Peserta
                        (PDF)
                      </a>
                      {item.certificateAvailable && item.certificateDownloadUrl ? (
                        <a
                          href={item.certificateDownloadUrl}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-sm"
                        >
                          <Award className="w-4 h-4" /> Unduh E-Sertifikat PDF
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-200/70 text-slate-600 text-xs font-semibold">
                          <Award className="w-4 h-4" /> E-Sertifikat belum tersedia
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
