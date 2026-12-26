'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Copy,
  Crop,
  Globe,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  KeyRound,
  Loader2,
  MapPin,
  MessageSquareHeart,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Upload,
  UserCheck,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { compressImageForUpload } from '@/lib/imageClient';
import ImageCropRotateModal from '@/components/ImageCropRotateModal';
import AlumniEducationHistoryEditor from '@/components/AlumniEducationHistoryEditor';
import Pagination from '@/components/Pagination';
import { paginateItems } from '@/lib/pagination';
import {
  ADMISSION_PATH_OPTIONS,
  ALUMNI_STATUS_OPTIONS,
  ALUMNI_TYPE_OPTIONS,
  DOMICILE_REGION_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  MIN_GRADUATION_YEAR,
  WORK_SECTOR_OPTIONS,
  buildTracerStats,
  getEducationShortLevel,
  getStatusLabel,
  getStatusShortLabel,
  type AlumniActivityStatus,
  type AlumniEducationRecord,
  type AlumniType,
  type DomicileRegion,
  type PublicAlumniDTO,
  type TracerStatsSummary,
} from '@/lib/tracerStudy';

interface TracerStudyClientProps {
  initialStats: TracerStatsSummary;
  initialDirectory: PublicAlumniDTO[];
  initialTab?: 'statistik' | 'direktori' | 'form';
  initialYearFilter?: number | null;
  initialFormYear?: number;
  initialEditCode?: string;
}

function getStatusBadgeClasses(status: AlumniActivityStatus): string {
  switch (status) {
    case 'kuliah':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'bekerja':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'wirausaha':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'kuliah_bekerja':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TracerStudyClient({
  initialStats,
  initialDirectory,
  initialTab = 'statistik',
  initialYearFilter = null,
  initialFormYear,
  initialEditCode = '',
}: TracerStudyClientProps) {
  const currentYear = new Date().getFullYear();
  const defaultGradYear =
    initialFormYear &&
    initialFormYear >= MIN_GRADUATION_YEAR &&
    initialFormYear <= currentYear + 1
      ? initialFormYear
      : currentYear;

  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = currentYear + 1; y >= MIN_GRADUATION_YEAR; y--) {
      arr.push(y);
    }
    return arr;
  }, [currentYear]);

  const [activeTab, setActiveTab] = useState<'statistik' | 'direktori' | 'form'>(initialTab);
  const [statsYearFilter, setStatsYearFilter] = useState<number | null>(initialYearFilter);
  const [directoryYearFilter, setDirectoryYearFilter] = useState<number | null>(initialYearFilter);
  const [directoryStatusFilter, setDirectoryStatusFilter] = useState<string>('semua');
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [directoryPage, setDirectoryPage] = useState(1);
  const [selectedAlumni, setSelectedAlumni] = useState<PublicAlumniDTO | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    name: string;
    subtitle: string;
  } | null>(null);
  const directoryTopRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!selectedAlumni && !lightboxPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxPhoto) {
          setLightboxPhoto(null);
        } else {
          setSelectedAlumni(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedAlumni, lightboxPhoto]);

  // Form wizard states
  const [formMode, setFormMode] = useState<'create' | 'update'>(
    initialEditCode ? 'update' : 'create'
  );
  const [lookupCode, setLookupCode] = useState(initialEditCode);
  const [lookingUp, setLookingUp] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<number | null>(null);
  const [activeEditToken, setActiveEditToken] = useState('');

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState('');
  const [alumniType, setAlumniType] = useState<AlumniType>('lulus');
  const [graduationYear, setGraduationYear] = useState<number>(defaultGradYear);
  const [entryYear, setEntryYear] = useState<string>(String(Math.max(1960, defaultGradYear - 3)));
  const [lastClass, setLastClass] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [nisn, setNisn] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [currentStatus, setCurrentStatus] = useState<AlumniActivityStatus>('kuliah');
  const [institutionName, setInstitutionName] = useState('');
  const [majorOrRole, setMajorOrRole] = useState('');
  const [educationLevel, setEducationLevel] = useState('S1 / Sarjana');
  const [admissionPath, setAdmissionPath] = useState('');
  const [workSector, setWorkSector] = useState('');
  const [workInstitution, setWorkInstitution] = useState('');
  const [workRole, setWorkRole] = useState('');
  const [educationHistory, setEducationHistory] = useState<AlumniEducationRecord[]>([]);
  const [domicileRegion, setDomicileRegion] = useState<DomicileRegion>('Bali');
  const [domicileCity, setDomicileCity] = useState('');

  const [schoolRating, setSchoolRating] = useState<number>(5);
  const [testimonial, setTestimonial] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [cropPhotoSrc, setCropPhotoSrc] = useState<string | null>(null);
  const [showInDirectory, setShowInDirectory] = useState(true);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  const closeCropModal = () => {
    if (cropPhotoSrc && cropPhotoSrc.startsWith('blob:')) {
      URL.revokeObjectURL(cropPhotoSrc);
    }
    setCropPhotoSrc(null);
  };

  const [formError, setFormError] = useState('');
  const [duplicateConflict, setDuplicateConflict] = useState<{
    message: string;
    year?: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{
    isUpdate: boolean;
    graduationYear: number;
    yearCount: number;
    editToken: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState('');

  const filteredStats = useMemo(() => {
    if (!statsYearFilter) return initialStats;
    const matchedRows = initialDirectory.filter((r) => r.graduationYear === statsYearFilter);
    // Gunakan API jika ingin semua termasuk non-direktori, fallback ringan ke client jika sama
    if (matchedRows.length === 0) return initialStats;
    return buildTracerStats(
      matchedRows.map((item) => ({
        ...item,
        educationHistoryJson:
          item.educationHistory && item.educationHistory.length > 0
            ? JSON.stringify(item.educationHistory)
            : '',
        nisn: '',
        phone: '',
        email: '',
        suggestion: '',
        showInDirectory: true,
        status: 'verified',
        reviewNote: '',
        reviewedBy: '',
        reviewedAt: null,
        source: 'form',
        updatedAt: item.createdAt,
      })),
      statsYearFilter
    );
  }, [initialStats, initialDirectory, statsYearFilter]);

  const [remoteStats, setRemoteStats] = useState<TracerStatsSummary | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // Help / Contact Admin Modal State
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [helpType, setHelpType] = useState<'lupa_kode' | 'koreksi_data' | 'lainnya'>('lupa_kode');
  const [helpFullName, setHelpFullName] = useState('');
  const [helpYear, setHelpYear] = useState<string>(String(currentYear));
  const [helpPhone, setHelpPhone] = useState('');
  const [helpEmail, setHelpEmail] = useState('');
  const [helpMessage, setHelpMessage] = useState('');
  const [helpHoneypot, setHelpHoneypot] = useState('');
  const [helpSubmitting, setHelpSubmitting] = useState(false);
  const [helpError, setHelpError] = useState('');
  const [helpSuccess, setHelpSuccess] = useState(false);

  const openHelpModal = (type: 'lupa_kode' | 'koreksi_data' | 'lainnya' = 'lupa_kode') => {
    setHelpType(type);
    setHelpError('');
    setHelpSuccess(false);
    setHelpModalOpen(true);
  };

  const handleSubmitHelp = async (e: React.FormEvent) => {
    e.preventDefault();
    setHelpError('');
    setHelpSubmitting(true);
    try {
      const res = await fetch('/api/tracer-study/help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: helpFullName.trim(),
          graduationYear: Number(helpYear),
          phone: helpPhone.trim(),
          email: helpEmail.trim(),
          requestType: helpType,
          message: helpMessage.trim(),
          website: helpHoneypot,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHelpError(json.error || 'Gagal mengirim permintaan bantuan.');
        return;
      }
      setHelpSuccess(true);
      setHelpMessage('');
    } catch {
      setHelpError('Gagal terhubung ke server. Coba lagi sebentar.');
    } finally {
      setHelpSubmitting(false);
    }
  };

  const handleSelectStatsYear = async (year: number | null) => {
    setStatsYearFilter(year);
    if (year === null) {
      setRemoteStats(null);
      return;
    }
    setLoadingStats(true);
    try {
      const res = await fetch(`/api/tracer-study?year=${year}`);
      const json = await res.json();
      if (res.ok && json.stats) {
        setRemoteStats(json.stats as TracerStatsSummary);
      }
    } catch {
      // Fallback ke stats lokal bila offline
    } finally {
      setLoadingStats(false);
    }
  };

  const displayStats = remoteStats && statsYearFilter ? remoteStats : statsYearFilter ? filteredStats : initialStats;

  const filteredDirectory = useMemo(() => {
    const q = directoryQuery.trim().toLowerCase();
    return initialDirectory.filter((item) => {
      if (directoryYearFilter && item.graduationYear !== directoryYearFilter) return false;
      if (directoryStatusFilter !== 'semua' && item.currentStatus !== directoryStatusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          item.fullName,
          item.institutionName,
          item.majorOrRole,
          item.workSector,
          item.workInstitution,
          item.workRole,
          ...(item.educationHistory || []).flatMap((e) => [e.level, e.institution, e.major]),
          item.domicileCity,
          item.lastClass,
          String(item.graduationYear),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialDirectory, directoryYearFilter, directoryStatusFilter, directoryQuery]);

  useEffect(() => {
    setDirectoryPage(1);
  }, [directoryYearFilter, directoryStatusFilter, directoryQuery]);

  const directoryPageSize = 12;
  const directoryPagination = useMemo(
    () => paginateItems(filteredDirectory, directoryPage, directoryPageSize),
    [filteredDirectory, directoryPage]
  );

  const totalByStatus = Math.max(1, displayStats.totalVerified);
  const maxInstitutionCount = Math.max(1, ...displayStats.topInstitutions.map((c) => c.count));
  const maxSectorCount = Math.max(1, ...displayStats.topSectors.map((s) => s.count));

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2500);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleLookupToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!lookupCode.trim()) {
      setFormError('Masukkan kode pembaruan alumni terlebih dahulu.');
      return;
    }
    setLookingUp(true);
    try {
      const res = await fetch('/api/tracer-study/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ editToken: lookupCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.item) {
        setFormError(json.error || 'Kode tidak ditemukan.');
        return;
      }
      const item = json.item;
      setEditingRecordId(item.id);
      setActiveEditToken(lookupCode.trim());
      setFullName(item.fullName || '');
      setAlumniType(item.alumniType === 'pindah' ? 'pindah' : 'lulus');
      setGraduationYear(item.graduationYear || currentYear);
      setEntryYear(item.entryYear ? String(item.entryYear) : '');
      setLastClass(item.lastClass || '');
      setPhone(item.phone || '');
      setEmail(item.email || '');
      setNisn(item.nisn || '');
      setCurrentStatus(item.currentStatus || 'kuliah');
      setInstitutionName(item.institutionName || '');
      setMajorOrRole(item.majorOrRole || '');
      setEducationLevel(item.educationLevel || '');
      setAdmissionPath(item.admissionPath || '');
      setWorkSector(item.workSector || '');
      setWorkInstitution(item.workInstitution || '');
      setWorkRole(item.workRole || '');
      setEducationHistory(Array.isArray(item.educationHistory) ? item.educationHistory : []);
      setDomicileRegion(item.domicileRegion || 'Bali');
      setDomicileCity(item.domicileCity || '');
      setSchoolRating(item.schoolRating || 5);
      setTestimonial(item.testimonial || '');
      setSuggestion(item.suggestion || '');
      setPhotoUrl(item.photoUrl || '');
      setShowInDirectory(item.showInDirectory !== false);
      setPrivacyAccepted(true);
      setStep(1);
    } catch {
      setFormError('Gagal menghubungi server saat mencari kode.');
    } finally {
      setLookingUp(false);
    }
  };

  const handlePhotoUpload = async (file: File) => {
    setFormError('');
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageForUpload(file);
      const fd = new FormData();
      fd.append('file', compressed);
      const res = await fetch('/api/tracer-study/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.url) {
        setFormError(json.error || 'Gagal mengunggah foto profil.');
        return;
      }
      setPhotoUrl(String(json.url));
    } catch {
      setFormError('Gagal mengunggah foto profil.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const validateStep1 = (): boolean => {
    if (fullName.trim().length < 2) {
      setFormError('Nama lengkap wajib diisi (minimal 2 karakter).');
      return false;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      setFormError('Nomor WhatsApp wajib diisi minimal 8 digit untuk verifikasi internal sekolah.');
      return false;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Format alamat email tidak valid.');
      return false;
    }
    if (currentStatus === 'kuliah_bekerja' && !workInstitution.trim()) {
      setFormError('Nama perusahaan / instansi tempat bekerja wajib diisi.');
      return false;
    }
    setFormError('');
    return true;
  };

  const validateStep2 = (): boolean => {
    if (currentStatus !== 'lainnya' && !institutionName.trim()) {
      setFormError(
        currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja'
          ? 'Nama perguruan tinggi / kampus wajib diisi.'
          : currentStatus === 'bekerja'
            ? 'Nama instansi / perusahaan tempat bekerja wajib diisi.'
            : 'Nama usaha atau bidang wirausaha wajib diisi.'
      );
      return false;
    }
    if (currentStatus === 'kuliah_bekerja' && !workInstitution.trim()) {
      setFormError('Nama perusahaan / instansi tempat bekerja wajib diisi.');
      return false;
    }
    setFormError('');
    return true;
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep1() || !validateStep2()) return;
    if (!editingRecordId && !privacyAccepted) {
      setFormError(
        'Mohon centang persetujuan pengolahan data sesuai Kebijakan Privasi sebelum mengirim.'
      );
      return;
    }
    setSubmitting(true);
    setFormError('');
    setDuplicateConflict(null);

    const payload = {
      fullName: fullName.trim(),
      alumniType,
      graduationYear,
      entryYear: entryYear.trim() ? Number(entryYear.trim()) : null,
      lastClass: lastClass.trim(),
      phone: phone.trim(),
      email: email.trim(),
      nisn: nisn.trim(),
      photoUrl,
      currentStatus,
      institutionName: institutionName.trim(),
      majorOrRole: majorOrRole.trim(),
      educationLevel:
        currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja' ? educationLevel : '',
      admissionPath:
        currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja' ? admissionPath : '',
      workSector:
        currentStatus === 'bekerja' ||
        currentStatus === 'wirausaha' ||
        currentStatus === 'kuliah_bekerja'
          ? workSector
          : '',
      workInstitution: currentStatus === 'kuliah_bekerja' ? workInstitution.trim() : '',
      workRole: currentStatus === 'kuliah_bekerja' ? workRole.trim() : '',
      educationHistory,
      domicileRegion,
      domicileCity: domicileCity.trim(),
      schoolRating,
      testimonial: testimonial.trim(),
      suggestion: suggestion.trim(),
      showInDirectory,
      website: honeypot,
      ...(editingRecordId && activeEditToken ? { editToken: activeEditToken } : {}),
    };

    try {
      const isUpdate = Boolean(editingRecordId && activeEditToken);
      const res = await fetch(
        isUpdate ? `/api/tracer-study/${editingRecordId}` : '/api/tracer-study',
        {
          method: isUpdate ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 409 && json.code === 'DUPLICATE_ALUMNI') {
          setDuplicateConflict({
            message: String(json.error || 'Data alumni sudah terdaftar.'),
            year: typeof json.duplicateYear === 'number' ? json.duplicateYear : graduationYear,
          });
          setFormError('');
        } else {
          setFormError(json.error || 'Gagal menyimpan data tracer study.');
        }
        return;
      }

      setSubmittedInfo({
        isUpdate,
        graduationYear,
        yearCount: Number(json.yearCount || 1),
        editToken: isUpdate ? activeEditToken : String(json.editToken || ''),
      });
    } catch {
      setFormError('Koneksi gagal saat mengirim data. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetFormForNew = () => {
    setSubmittedInfo(null);
    setEditingRecordId(null);
    setActiveEditToken('');
    setFormMode('create');
    setStep(1);
    setFullName('');
    setPhone('');
    setEmail('');
    setNisn('');
    setLastClass('');
    setInstitutionName('');
    setMajorOrRole('');
    setWorkInstitution('');
    setWorkRole('');
    setTestimonial('');
    setSuggestion('');
    setPhotoUrl('');
    setFormError('');
    setDuplicateConflict(null);
  };

  const siteOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://sman1-gianyar.sch.id';
  const shareYear = submittedInfo?.graduationYear || graduationYear;
  const shareFormUrl = `${siteOrigin}/tracer-study?tab=form&tahun=${shareYear}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Halo rekan alumni SMAN 1 Gianyar (Lulusan ${shareYear})! Yuk isi Tracer Study Alumni DOSMAN (hanya 2 menit tanpa login) agar jejak angkatan kita terdata rapi di website sekolah:\n${shareFormUrl}`
  )}`;

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-night via-[#122b57] to-brand-blue-dark text-white p-6 sm:p-10 shadow-lg">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-brand-gold/15 blur-3xl pointer-events-none"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-gold-light">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Tracer Study &amp; Jejak Alumni DOSMAN</span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Jejak Langkah Alumni SMA Negeri 1 Gianyar
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Pemetaan kelanjutan studi, karier, dan wirausaha lulusan DOSMAN dari masa ke masa.
              Pengelompokan menggunakan standar <strong className="text-white">Lulusan Tahun</strong>{' '}
              (termasuk siswa pindahan masuk yang menamatkan studi di SMAN 1 Gianyar).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('form')}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-gold hover:bg-amber-400 text-brand-night font-extrabold text-xs sm:text-sm px-5 py-3 shadow-md transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Isi / Perbarui Data (2 Menit)</span>
            </button>
            <Link
              href="/sebaran-ptn"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs sm:text-sm px-4 py-3 transition-colors"
            >
              <Award className="w-4 h-4 text-brand-gold-light" />
              <span>Sebaran PTN</span>
            </Link>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="relative mt-7 pt-5 border-t border-white/15 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('statistik')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'statistik'
                ? 'bg-white text-brand-night shadow-sm'
                : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Statistik &amp; Sebaran</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('direktori')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'direktori'
                ? 'bg-white text-brand-night shadow-sm'
                : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Direktori Alumni ({initialDirectory.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'form'
                ? 'bg-white text-brand-night shadow-sm'
                : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Isi / Update Tracer Study</span>
          </button>
        </div>
      </section>

      {/* TAB 1: STATISTIK & SEBARAN */}
      {activeTab === 'statistik' && (
        <section className="space-y-6">
          {/* Year switcher */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Filter Berdasarkan Lulusan Tahun
              </h2>
              {loadingStats && (
                <span className="inline-flex items-center gap-1.5 text-xs text-brand-blue-dark font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Memuat data...
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleSelectStatsYear(null)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  statsYearFilter === null
                    ? 'bg-brand-night text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Semua Tahun ({initialStats.totalVerified})
              </button>
              {initialStats.years.map((item) => (
                <button
                  key={item.year}
                  type="button"
                  onClick={() => void handleSelectStatsYear(item.year)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                    statsYearFilter === item.year
                      ? 'bg-brand-night text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Lulusan {item.year} ({item.count})
                </button>
              ))}
            </div>
          </div>

          {displayStats.totalVerified === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-4">
              <GraduationCap className="w-12 h-12 text-brand-blue/40 mx-auto" />
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="font-display text-lg font-bold text-brand-night">
                  Belum Ada Data Alumni Terverifikasi
                </h3>
                <p className="text-xs sm:text-sm text-slate-500">
                  Jadilah alumni pertama yang mengisi data jejak alumni SMAN 1 Gianyar. Data yang masuk akan diverifikasi oleh Admin / Guru BK terlebih dahulu sebelum tampil di statistik.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('form')}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-blue hover:bg-brand-night text-white font-bold text-xs sm:text-sm px-5 py-2.5 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Isi Data Alumni Sekarang</span>
              </button>
            </div>
          ) : (
            <>
              {/* 5 KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                <div className="col-span-2 md:col-span-1 rounded-2xl bg-gradient-to-br from-brand-night to-brand-blue-dark text-white p-5 shadow-sm">
                  <div className="flex items-center justify-between text-brand-gold-light text-[11px] font-bold uppercase tracking-wider">
                    <span>Total Terdata</span>
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="font-display text-3xl font-extrabold mt-2">
                    {displayStats.totalVerified}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    {statsYearFilter ? `Lulusan ${statsYearFilter}` : 'Semua Angkatan'}
                    {displayStats.totalPindah > 0
                      ? ` (${displayStats.totalPindah} pindahan)`
                      : ''}
                  </div>
                </div>

                <div className="rounded-2xl bg-sky-50/90 border border-sky-200/80 p-5">
                  <div className="flex items-center justify-between text-sky-800 text-[11px] font-bold uppercase tracking-wider">
                    <span>Kuliah</span>
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div className="font-display text-3xl font-extrabold text-brand-night mt-2">
                    {displayStats.byStatus.kuliah + displayStats.byStatus.kuliah_bekerja}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Termasuk {displayStats.byStatus.kuliah_bekerja} kuliah &amp; kerja
                  </div>
                </div>

                <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200/80 p-5">
                  <div className="flex items-center justify-between text-emerald-800 text-[11px] font-bold uppercase tracking-wider">
                    <span>Bekerja</span>
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div className="font-display text-3xl font-extrabold text-brand-night mt-2">
                    {displayStats.byStatus.bekerja}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">ASN, BUMN, Swasta, dll</div>
                </div>

                <div className="rounded-2xl bg-amber-50/90 border border-amber-200/80 p-5">
                  <div className="flex items-center justify-between text-amber-800 text-[11px] font-bold uppercase tracking-wider">
                    <span>Wirausaha</span>
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="font-display text-3xl font-extrabold text-brand-night mt-2">
                    {displayStats.byStatus.wirausaha}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Usaha Mandiri / UMKM</div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs">
                  <div className="flex items-center justify-between text-amber-600 text-[11px] font-bold uppercase tracking-wider">
                    <span>Rating DOSMAN</span>
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  </div>
                  <div className="font-display text-3xl font-extrabold text-brand-night mt-2">
                    {displayStats.avgRating}
                    <span className="text-sm font-semibold text-slate-400"> / 5</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Kontribusi sekolah menurut alumni
                  </div>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Top Kampus */}
                <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-brand-blue-dark" />
                      <h3 className="font-display text-base font-extrabold text-brand-night">
                        Top Perguruan Tinggi Tujuan
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-400 font-semibold">Terverifikasi</span>
                  </div>
                  {displayStats.topInstitutions.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      Belum ada data perguruan tinggi pada filter ini.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {displayStats.topInstitutions.map((campus, idx) => {
                        const pct = Math.round((campus.count / maxInstitutionCount) * 100);
                        return (
                          <div key={campus.name} className="space-y-1">
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-semibold text-slate-800 truncate">
                                {idx + 1}. {campus.name}
                              </span>
                              <span className="font-bold text-brand-blue-dark shrink-0">
                                {campus.count} alumni
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-brand-blue to-brand-night"
                                style={{ width: `${Math.max(8, pct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Proporsi & Domisili & Sektor Kerja */}
                <div className="lg:col-span-6 space-y-5">
                  {/* Proporsi Aktivitas */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-3.5">
                    <h3 className="font-display text-base font-extrabold text-brand-night">
                      Proporsi Aktivitas Alumni
                    </h3>
                    <div className="space-y-2.5">
                      {ALUMNI_STATUS_OPTIONS.map((opt) => {
                        const count = displayStats.byStatus[opt.value] || 0;
                        const pct = Math.round((count / totalByStatus) * 100);
                        return (
                          <div key={opt.value} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-700">{opt.shortLabel}</span>
                              <span className="font-bold text-brand-night">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-brand-blue"
                                style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Domisili & Top Bidang Kerja */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-brand-blue-dark" />
                        <h3 className="font-display text-sm font-extrabold text-brand-night">
                          Sebaran Wilayah
                        </h3>
                      </div>
                      <div className="space-y-2">
                        {displayStats.byRegion.map((item) => (
                          <div
                            key={item.region}
                            className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0"
                          >
                            <span className="text-slate-600 font-medium">{item.region}</span>
                            <span className="font-bold text-brand-night">{item.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-emerald-700" />
                        <h3 className="font-display text-sm font-extrabold text-brand-night">
                          Bidang Karier Terbanyak
                        </h3>
                      </div>
                      {displayStats.topSectors.length === 0 ? (
                        <p className="text-xs text-slate-400">Belum ada data bidang pekerjaan.</p>
                      ) : (
                        <div className="space-y-2">
                          {displayStats.topSectors.slice(0, 5).map((sec) => {
                            const pct = Math.round((sec.count / maxSectorCount) * 100);
                            return (
                              <div key={sec.name} className="space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-slate-700 font-medium truncate">
                                    {sec.name}
                                  </span>
                                  <span className="font-bold text-emerald-700 shrink-0">
                                    {sec.count}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-emerald-600"
                                    style={{ width: `${Math.max(10, pct)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 2: DIREKTORI ALUMNI */}
      {activeTab === 'direktori' && (
        <section ref={directoryTopRef} className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={directoryQuery}
                  onChange={(e) => setDirectoryQuery(e.target.value)}
                  placeholder="Cari nama alumni, kampus, jurusan, perusahaan, atau kota..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-brand-blue"
                />
              </div>
              <select
                value={directoryYearFilter ?? ''}
                onChange={(e) =>
                  setDirectoryYearFilter(e.target.value ? Number(e.target.value) : null)
                }
                className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs sm:text-sm bg-white"
              >
                <option value="">Semua Tahun Lulus</option>
                {initialStats.years.map((item) => (
                  <option key={item.year} value={item.year}>
                    Lulusan {item.year}
                  </option>
                ))}
              </select>
              <select
                value={directoryStatusFilter}
                onChange={(e) => setDirectoryStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs sm:text-sm bg-white"
              >
                <option value="semua">Semua Aktivitas</option>
                {ALUMNI_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2">
              <ShieldCheck className="w-4 h-4 text-brand-blue-dark shrink-0" />
              <span>
                Privasi terjaga: hanya alumni yang terverifikasi dan menyetujui tampil di direktori yang muncul di sini. Nomor WhatsApp &amp; email tidak pernah dipublikasikan.
              </span>
            </div>
          </div>

          {filteredDirectory.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-600">
                Belum ada profil alumni yang sesuai dengan filter pencarian.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDirectoryQuery('');
                  setDirectoryYearFilter(null);
                  setDirectoryStatusFilter('semua');
                }}
                className="text-xs font-bold text-brand-blue-dark hover:underline"
              >
                Reset Filter Pencarian
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {directoryPagination.pageItems.map((alumni) => {
                  const isLongTestimonial =
                    Boolean(alumni.testimonial) &&
                    (alumni.testimonial.length > 110 || alumni.testimonial.includes('\n'));
                  const visibleEdu = (alumni.educationHistory || []).slice(0, 2);
                  const hiddenEduCount = Math.max(0, (alumni.educationHistory || []).length - 2);
                  return (
                    <article
                      key={alumni.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedAlumni(alumni)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedAlumni(alumni);
                        }
                      }}
                      className="group h-full bg-white rounded-2xl border border-slate-200/90 hover:border-brand-blue/45 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3.5 cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3.5">
                          {alumni.photoUrl ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLightboxPhoto({
                                  url: alumni.photoUrl,
                                  name: alumni.fullName,
                                  subtitle:
                                    alumni.alumniType === 'pindah'
                                      ? `Angkatan ${alumni.graduationYear} (Pindah)`
                                      : `Lulusan ${alumni.graduationYear}`,
                                });
                              }}
                              title="Klik untuk memperbesar foto"
                              aria-label={`Perbesar foto ${alumni.fullName}`}
                              className="relative group/photo w-12 h-12 rounded-xl overflow-hidden border border-slate-200 shrink-0 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-brand-blue"
                            >
                              <img
                                src={alumni.photoUrl}
                                alt={alumni.fullName}
                                className="w-full h-full object-cover group-hover/photo:scale-110 transition-transform duration-200"
                              />
                              <span
                                aria-hidden="true"
                                className="absolute inset-0 bg-slate-900/35 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center text-white"
                              >
                                <ZoomIn className="w-4 h-4" />
                              </span>
                            </button>
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-night to-brand-blue-dark text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                              {getInitials(alumni.fullName)}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h3 className="font-display font-bold text-brand-night text-sm sm:text-base leading-snug truncate group-hover:text-brand-blue-dark transition-colors">
                              {alumni.fullName}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-700">
                                {alumni.alumniType === 'pindah'
                                  ? `Angkatan ${alumni.graduationYear} (Pindah)`
                                  : `Lulusan ${alumni.graduationYear}`}
                              </span>
                              {alumni.lastClass && (
                                <span className="text-[10.5px] text-slate-500 font-medium">
                                  &bull; {alumni.lastClass}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeClasses(
                              alumni.currentStatus
                            )}`}
                          >
                            {getStatusShortLabel(alumni.currentStatus)}
                            {alumni.educationLevel ? ` · ${alumni.educationLevel}` : ''}
                          </span>

                          {alumni.institutionName && (
                            <p className="text-xs sm:text-sm font-bold text-slate-800 leading-snug line-clamp-2">
                              {alumni.institutionName}
                            </p>
                          )}
                          {alumni.majorOrRole && (
                            <p className="text-xs text-slate-600 line-clamp-1">{alumni.majorOrRole}</p>
                          )}
                          {alumni.currentStatus === 'kuliah_bekerja' &&
                            (alumni.workInstitution || alumni.workRole) && (
                              <div className="flex items-start gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/60 px-2.5 py-1.5 text-xs">
                                <Briefcase className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                                <div className="min-w-0 leading-snug line-clamp-1">
                                  {alumni.workInstitution && (
                                    <span className="font-bold text-slate-800">
                                      {alumni.workInstitution}
                                    </span>
                                  )}
                                  {alumni.workRole && (
                                    <span className="text-slate-600">
                                      {alumni.workInstitution ? ` · ${alumni.workRole}` : alumni.workRole}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          {visibleEdu.length > 0 && (
                            <div className="pt-1 flex flex-wrap gap-1.5">
                              {visibleEdu.map((edu, idx) => (
                                <span
                                  key={edu.id || idx}
                                  className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/70 px-2 py-0.5 text-[10.5px] font-semibold text-[#015F91] max-w-full"
                                  title={[
                                    edu.level,
                                    edu.institution,
                                    edu.major,
                                    edu.isGraduated
                                      ? edu.graduationYear
                                        ? `Lulus ${edu.graduationYear}`
                                        : 'Lulus'
                                      : 'Sedang Kuliah',
                                  ]
                                    .filter(Boolean)
                                    .join(' • ')}
                                >
                                  <GraduationCap className="w-3 h-3 shrink-0" />
                                  <span className="truncate">
                                    {getEducationShortLevel(edu.level)} · {edu.institution}
                                  </span>
                                </span>
                              ))}
                              {hiddenEduCount > 0 && (
                                <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600">
                                  +{hiddenEduCount} lainnya
                                </span>
                              )}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-0.5">
                            {alumni.workSector && <span className="truncate">{alumni.workSector}</span>}
                            {(alumni.domicileCity || alumni.domicileRegion) && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">
                                  {alumni.domicileCity
                                    ? `${alumni.domicileCity} (${alumni.domicileRegion})`
                                    : alumni.domicileRegion}
                                </span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        {alumni.testimonial ? (
                          <div className="rounded-xl bg-[#F6FAFF] border border-sky-100 px-3.5 py-2.5 text-xs text-slate-600 space-y-1.5">
                            <p className="italic leading-relaxed line-clamp-3">
                              &ldquo;{alumni.testimonial}&rdquo;
                            </p>
                            {isLongTestimonial && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedAlumni(alumni);
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue-dark hover:text-brand-night hover:underline"
                              >
                                <span>Baca selengkapnya &rarr;</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                            <span>Profil terverifikasi</span>
                            <span className="font-semibold text-brand-blue-dark group-hover:underline">
                              Lihat detail &rarr;
                            </span>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              <Pagination
                currentPage={directoryPagination.currentPage}
                totalPages={directoryPagination.totalPages}
                totalItems={directoryPagination.totalItems}
                pageSize={directoryPageSize}
                itemLabel="alumni"
                onPageChange={(nextPage) => {
                  setDirectoryPage(nextPage);
                  directoryTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="bg-white rounded-2xl border border-slate-200/90 px-4 sm:px-5 py-3.5 shadow-2xs"
              />
            </>
          )}
        </section>
      )}

      {/* TAB 3: FORM TRACER STUDY */}
      {activeTab === 'form' && (
        <section className="max-w-3xl mx-auto">
          {submittedInfo ? (
            <div className="bg-white rounded-3xl border border-emerald-200 p-6 sm:p-8 shadow-sm space-y-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-brand-night">
                  {submittedInfo.isUpdate
                    ? 'Pembaruan Data Alumni Berhasil Dikirim!'
                    : 'Terima Kasih Telah Mengisi Tracer Study!'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
                  Data Anda tercatat pada kelompok{' '}
                  <strong>Lulusan {submittedInfo.graduationYear}</strong> (urutan partisipasi ke-
                  <strong>{submittedInfo.yearCount}</strong>) dan saat ini menunggu verifikasi Admin
                  / Guru BK sebelum masuk statistik publik.
                </p>
              </div>

              {/* Kode Update Mandiri */}
              {submittedInfo.editToken && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5 text-left space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
                    <KeyRound className="w-4 h-4" />
                    <span>Simpan Kode Pembaruan Data Pribadi Anda</span>
                  </div>
                  <p className="text-xs text-amber-800">
                    Jika suatu hari Anda lulus kuliah, pindah kampus, atau berganti pekerjaan, gunakan kode ini untuk memperbarui data tanpa perlu menginput dari awal:
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <code className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 font-mono text-sm font-extrabold text-brand-night tracking-wider">
                      {submittedInfo.editToken}
                    </code>
                    <button
                      type="button"
                      onClick={() => void copyText('token', submittedInfo.editToken)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 px-3.5 py-2 text-xs font-bold text-amber-900 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedKey === 'token' ? 'Tersalin!' : 'Salin Kode'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Share to WA group */}
              <div className="rounded-2xl border border-sky-200 bg-[#F4F9FF] p-5 space-y-3">
                <p className="text-xs sm:text-sm font-bold text-brand-night">
                  Ajak Teman Seangkatan (Lulusan {submittedInfo.graduationYear}) Ikut Mengisi!
                </p>
                <p className="text-xs text-slate-600">
                  Link di bawah ini otomatis memilih Tahun Lulus{' '}
                  <strong>{submittedInfo.graduationYear}</strong> saat dibuka oleh teman Anda.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 shadow-xs transition"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Bagikan ke Grup WA Angkatan</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void copyText('shareUrl', shareFormUrl)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 transition"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedKey === 'shareUrl' ? 'Link Tersalin!' : 'Salin Link Form'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetFormForNew();
                    setActiveTab('statistik');
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Lihat Statistik Alumni
                </button>
                <button
                  type="button"
                  onClick={resetFormForNew}
                  className="rounded-xl bg-brand-blue px-4 py-2 text-xs font-bold text-white hover:bg-brand-night"
                >
                  Isi Data Alumni Lainnya
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-8 shadow-sm space-y-6">
              {/* Mode Switch: Baru vs Update */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-brand-night">
                    {editingRecordId
                      ? 'Perbarui Data Tracer Study'
                      : 'Formulir Tracer Study Alumni'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tanpa perlu login &bull; Pengisian kurang dari 2 menit.
                  </p>
                </div>

                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setFormMode('create');
                      setEditingRecordId(null);
                      setActiveEditToken('');
                      setFormError('');
                      setDuplicateConflict(null);
                    }}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      formMode === 'create'
                        ? 'bg-white text-brand-night shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Isi Data Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormMode('update');
                      setFormError('');
                      setDuplicateConflict(null);
                    }}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      formMode === 'update'
                        ? 'bg-white text-brand-night shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Perbarui dengan Kode
                  </button>
                </div>
              </div>

              {/* Lookup panel if Update Mode and not loaded yet */}
              {formMode === 'update' && !editingRecordId && (
                <form
                  onSubmit={handleLookupToken}
                  className="rounded-2xl border border-sky-200 bg-[#F4F9FF] p-4 sm:p-5 space-y-3"
                >
                  <label className="block text-xs font-bold text-brand-night">
                    Masukkan Kode Pembaruan Pribadi Anda (contoh: DOSMAN-A1B2C3)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                      placeholder="DOSMAN-XXXXXX"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono uppercase focus:outline-none focus:border-brand-blue"
                    />
                    <button
                      type="submit"
                      disabled={lookingUp}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue hover:bg-brand-night text-white font-bold text-xs sm:text-sm px-5 py-2.5 disabled:opacity-60"
                    >
                      {lookingUp ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <KeyRound className="w-4 h-4" />
                      )}
                      <span>Cari Data Saya</span>
                    </button>
                  </div>
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/70 text-[11.5px] text-slate-600">
                    <span>Lupa atau tidak menyimpan kode pembaruan Anda?</span>
                    <button
                      type="button"
                      onClick={() => openHelpModal('lupa_kode')}
                      className="inline-flex items-center gap-1 font-bold text-brand-blue hover:text-brand-night hover:underline"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Minta Kode ke Admin Sekolah</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Step Indicator */}
              {(formMode === 'create' || editingRecordId) && (
                <>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {[
                      { num: 1 as const, label: '1. Identitas' },
                      { num: 2 as const, label: '2. Aktivitas' },
                      { num: 3 as const, label: '3. Masukan & Privasi' },
                    ].map((s) => (
                      <button
                        key={s.num}
                        type="button"
                        onClick={() => {
                          if (s.num < step || (s.num === 2 && validateStep1())) {
                            setStep(s.num);
                          }
                        }}
                        className={`rounded-xl py-2 px-3 font-bold text-center border transition ${
                          step === s.num
                            ? 'bg-brand-night text-white border-brand-night'
                            : step > s.num
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  {duplicateConflict && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                      <div className="flex items-start gap-2.5 text-amber-950">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <div className="text-xs sm:text-sm font-bold">
                            Data Alumni Sudah Terdaftar
                          </div>
                          <p className="text-xs text-amber-900 leading-relaxed">
                            {duplicateConflict.message}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pl-7">
                        <button
                          type="button"
                          onClick={() => {
                            setFormMode('update');
                            setDuplicateConflict(null);
                            setFormError('');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-night hover:bg-brand-blue-dark text-white text-xs font-bold px-3.5 py-2 transition"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Perbarui Data dengan Kode</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setHelpFullName(fullName.trim());
                            setHelpYear(String(duplicateConflict.year || graduationYear));
                            setHelpPhone(phone.trim());
                            setHelpEmail(email.trim());
                            setHelpMessage(
                              'Saya mendapati data saya sudah terdaftar saat mengisi Tracer Study dan membutuhkan kode pembaruan.'
                            );
                            openHelpModal('lupa_kode');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100 text-amber-950 text-xs font-bold px-3.5 py-2 transition"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>Lupa Kode? Hubungi Admin</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {formError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                      {formError}
                    </div>
                  )}

                  <form onSubmit={handleSubmitForm} className="space-y-5">
                    {/* Honeypot field */}
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      className="hidden"
                      aria-hidden="true"
                    />

                    {/* STEP 1 */}
                    {step === 1 && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Nama Lengkap *
                          </label>
                          <input
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Sesuai ijazah / nama lengkap Anda"
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-blue"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Status Keanggotaan di SMAN 1 Gianyar *
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {ALUMNI_TYPE_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setAlumniType(opt.value)}
                                className={`text-left rounded-xl border p-3 transition ${
                                  alumniType === opt.value
                                    ? 'border-brand-blue bg-sky-50/70 ring-2 ring-brand-blue/20'
                                    : 'border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <div className="text-xs font-bold text-brand-night">
                                  {opt.label}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                  {opt.hint}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              {alumniType === 'pindah'
                                ? 'Tahun Angkatan / Terakhir di DOSMAN *'
                                : 'Tahun Lulus *'}
                            </label>
                            <select
                              value={graduationYear}
                              onChange={(e) => {
                                const nextGrad = Number(e.target.value);
                                setGraduationYear(nextGrad);
                                if (!editingRecordId) {
                                  setEntryYear(String(Math.max(1960, nextGrad - 3)));
                                }
                              }}
                              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                            >
                              {yearOptions.map((y) => (
                                <option key={y} value={y}>
                                  {y}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Tahun Masuk (Opsional)
                            </label>
                            <input
                              type="number"
                              min={1960}
                              max={graduationYear}
                              value={entryYear}
                              onChange={(e) => setEntryYear(e.target.value)}
                              placeholder="Mis. 2021"
                              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                            />
                            <p className="text-[10.5px] text-slate-400 mt-1">
                              Ubah jika siswa pindahan masuk/akselerasi.
                            </p>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Kelas Terakhir (Opsional)
                            </label>
                            <input
                              type="text"
                              value={lastClass}
                              onChange={(e) => setLastClass(e.target.value)}
                              placeholder="Mis. XII MIPA 1 / XII-A"
                              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                            />
                          </div>
                        </div>

                        <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3.5 sm:p-4 flex items-start gap-3">
                          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <div className="text-xs sm:text-sm font-extrabold text-emerald-950 uppercase tracking-wide">
                              Jaminan Kerahasiaan Data Pribadi
                            </div>
                            <p className="text-xs sm:text-sm leading-relaxed text-emerald-950">
                              Nomor Telepon / WhatsApp, Email, dan NISN bersifat{' '}
                              <strong>RAHASIA &amp; TIDAK PERNAH DIPUBLIKASIKAN</strong> di halaman
                              website. Data tersebut hanya dapat dilihat oleh Admin/BK SMAN 1 Gianyar
                              untuk verifikasi internal sekolah.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Nomor WhatsApp *{' '}
                              <span className="ml-1.5 inline-flex items-center rounded-md border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-900">
                                RAHASIA · TIDAK TAMPIL DI WEB
                              </span>
                            </label>
                            <input
                              type="tel"
                              required
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="08xxxxxxxxxx"
                              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Email (Opsional){' '}
                              <span className="ml-1.5 inline-flex items-center rounded-md border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-900">
                                RAHASIA
                              </span>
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

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            NISN (Opsional, tidak wajib){' '}
                            <span className="ml-1.5 inline-flex items-center rounded-md border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-900">
                              RAHASIA
                            </span>
                          </label>
                          <input
                            type="text"
                            value={nisn}
                            onChange={(e) => setNisn(e.target.value)}
                            placeholder="Kosongkan jika tidak ingat"
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                          />
                        </div>

                        <div className="flex justify-end pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (validateStep1()) setStep(2);
                            }}
                            className="rounded-xl bg-brand-blue hover:bg-brand-night text-white font-bold text-xs sm:text-sm px-6 py-2.5 transition"
                          >
                            Lanjut ke Aktivitas Saat Ini &rarr;
                          </button>
                        </div>
                      </div>
                    )}

                    {/* STEP 2 */}
                    {step === 2 && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-2">
                            Aktivitas / Kesibukan Saat Ini *
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {ALUMNI_STATUS_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setCurrentStatus(opt.value)}
                                className={`text-left rounded-xl border p-3 transition ${
                                  currentStatus === opt.value
                                    ? 'border-brand-blue bg-sky-50/70 ring-2 ring-brand-blue/20'
                                    : 'border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <div className="text-xs font-bold text-brand-night">
                                  {opt.label}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                  {opt.description}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              {currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja'
                                ? 'Nama Perguruan Tinggi / Kampus *'
                                : currentStatus === 'bekerja'
                                  ? 'Nama Perusahaan / Instansi *'
                                  : currentStatus === 'wirausaha'
                                    ? 'Nama Usaha / Bisnis *'
                                    : 'Kegiatan / Rencana Saat Ini'}
                            </label>
                            <input
                              type="text"
                              value={institutionName}
                              onChange={(e) => setInstitutionName(e.target.value)}
                              placeholder={
                                currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja'
                                  ? 'Mis. Universitas Udayana / ITB'
                                  : currentStatus === 'bekerja'
                                    ? 'Mis. RSUD Sanjiwani / Bank BRI'
                                    : currentStatus === 'wirausaha'
                                      ? 'Mis. Kedai Kopi / Jasa Desain'
                                      : 'Mis. Persiapan UTBK / Sekolah Kedinasan'
                              }
                              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              {currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja'
                                ? 'Program Studi / Jurusan'
                                : currentStatus === 'bekerja'
                                  ? 'Jabatan / Posisi'
                                  : currentStatus === 'wirausaha'
                                    ? 'Produk / Layanan Utama'
                                    : 'Keterangan Tambahan'}
                            </label>
                            <input
                              type="text"
                              value={majorOrRole}
                              onChange={(e) => setMajorOrRole(e.target.value)}
                              placeholder={
                                currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja'
                                  ? 'Mis. Kedokteran / Teknik Informatika'
                                  : 'Mis. Staff IT / Guru / Founder'
                              }
                              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                            />
                          </div>
                        </div>

                        {(currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja') && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Jenjang Pendidikan
                              </label>
                              <select
                                value={educationLevel}
                                onChange={(e) => setEducationLevel(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                              >
                                <option value="">Pilih jenjang</option>
                                {EDUCATION_LEVEL_OPTIONS.map((lvl) => (
                                  <option key={lvl} value={lvl}>
                                    {lvl}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Jalur Masuk Perguruan Tinggi
                              </label>
                              <select
                                value={admissionPath}
                                onChange={(e) => setAdmissionPath(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                              >
                                <option value="">Pilih jalur masuk</option>
                                {ADMISSION_PATH_OPTIONS.map((path) => (
                                  <option key={path} value={path}>
                                    {path}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        )}

                        {currentStatus === 'kuliah_bekerja' && (
                          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                              <Briefcase className="w-4 h-4 text-emerald-700 shrink-0" />
                              <span>Data Tempat Bekerja / Magang (Kuliah sambil Bekerja)</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                  Nama Perusahaan / Instansi / Tempat Kerja *
                                </label>
                                <input
                                  type="text"
                                  value={workInstitution}
                                  onChange={(e) => setWorkInstitution(e.target.value)}
                                  placeholder="Mis. RSUD Sanjiwani / Bank BRI / Hotel Ubud"
                                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                  Jabatan / Posisi Kerja
                                </label>
                                <input
                                  type="text"
                                  value={workRole}
                                  onChange={(e) => setWorkRole(e.target.value)}
                                  placeholder="Mis. Staff IT / Admin / Barista / Magang"
                                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {(currentStatus === 'bekerja' ||
                          currentStatus === 'wirausaha' ||
                          currentStatus === 'kuliah_bekerja') && (
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Bidang Pekerjaan / Usaha
                            </label>
                            <select
                              value={workSector}
                              onChange={(e) => setWorkSector(e.target.value)}
                              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                            >
                              <option value="">Pilih bidang</option>
                              {WORK_SECTOR_OPTIONS.map((sec) => (
                                <option key={sec} value={sec}>
                                  {sec}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Wilayah Domisili Saat Ini
                            </label>
                            <select
                              value={domicileRegion}
                              onChange={(e) =>
                                setDomicileRegion(e.target.value as DomicileRegion)
                              }
                              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                            >
                              {DOMICILE_REGION_OPTIONS.map((reg) => (
                                <option key={reg} value={reg}>
                                  {reg}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Kota / Kabupaten / Negara
                            </label>
                            <input
                              type="text"
                              value={domicileCity}
                              onChange={(e) => setDomicileCity(e.target.value)}
                              placeholder="Mis. Denpasar / Bandung / Tokyo"
                              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                            />
                          </div>
                        </div>

                        <AlumniEducationHistoryEditor
                          items={educationHistory}
                          onChange={setEducationHistory}
                          title={
                            currentStatus === 'bekerja' || currentStatus === 'wirausaha'
                              ? 'Riwayat Kuliah / Pendidikan Tinggi Sebelumnya (Opsional)'
                              : 'Riwayat Pendidikan Tinggi Lainnya / Sebelumnya (Opsional)'
                          }
                          description="Catat semua kampus yang pernah atau sedang Anda masuki (D1/D2/D3/D4, S1 bisa lebih dari satu, Profesi, S2, S3, atau Kedinasan) agar masuk track record kampus alumni DOSMAN."
                        />

                        <div className="flex items-center justify-between gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            &larr; Kembali
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (validateStep2()) setStep(3);
                            }}
                            className="rounded-xl bg-brand-blue hover:bg-brand-night text-white font-bold text-xs sm:text-sm px-6 py-2.5 transition"
                          >
                            Lanjut ke Langkah Terakhir &rarr;
                          </button>
                        </div>
                      </div>
                    )}

                    {/* STEP 3 */}
                    {step === 3 && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-2">
                            Seberapa besar bekal belajar di SMAN 1 Gianyar membantu Anda?
                          </label>
                          <div className="flex items-center gap-2">
                            {[1, 2, 3, 4, 5].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setSchoolRating(num)}
                                className={`p-2 rounded-xl border transition ${
                                  num <= schoolRating
                                    ? 'bg-amber-50 border-amber-300 text-amber-500'
                                    : 'bg-slate-50 border-slate-200 text-slate-300'
                                }`}
                                aria-label={`Beri ${num} bintang`}
                              >
                                <Star
                                  className={`w-5 h-5 ${
                                    num <= schoolRating ? 'fill-amber-400' : ''
                                  }`}
                                />
                              </button>
                            ))}
                            <span className="text-xs font-bold text-slate-600 ml-2">
                              {schoolRating} / 5 Bintang
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Pesan / Motivasi Singkat untuk Adik Kelas DOSMAN (Opsional)
                          </label>
                          <textarea
                            rows={3}
                            maxLength={1000}
                            value={testimonial}
                            onChange={(e) => setTestimonial(e.target.value)}
                            placeholder="Bagikan pesan singkat atau tips untuk siswa DOSMAN..."
                            className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Saran / Masukan untuk Sekolah{' '}
                            <span className="font-normal text-emerald-700">
                              (Khusus internal sekolah, tidak ditampilkan publik)
                            </span>
                          </label>
                          <textarea
                            rows={2}
                            maxLength={1000}
                            value={suggestion}
                            onChange={(e) => setSuggestion(e.target.value)}
                            placeholder="Masukan membangun untuk pengembangan SMAN 1 Gianyar..."
                            className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                          />
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                          <label className="block text-xs font-bold text-slate-700">
                            Foto Profil Alumni (Opsional)
                          </label>
                          <div className="flex flex-wrap items-center gap-3">
                            {photoUrl && (
                              <img
                                src={photoUrl}
                                alt="Preview foto alumni"
                                className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                              />
                            )}
                            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 cursor-pointer">
                              {uploadingPhoto ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Upload className="w-4 h-4" />
                              )}
                              <span>{uploadingPhoto ? 'Mengunggah...' : 'Pilih Foto (Maks. 5 MB)'}</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                disabled={uploadingPhoto}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (!f) return;
                                  if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
                                    setFormError('Gunakan file gambar berformat JPG, PNG, atau WebP.');
                                    return;
                                  }
                                  if (f.size > 10 * 1024 * 1024) {
                                    setFormError('Ukuran foto sebelum potong maksimal 10 MB.');
                                    return;
                                  }
                                  setFormError('');
                                  setCropPhotoSrc(URL.createObjectURL(f));
                                }}
                              />
                            </label>
                            {photoUrl && (
                              <>
                                <button
                                  type="button"
                                  disabled={uploadingPhoto}
                                  onClick={() => setCropPhotoSrc(photoUrl)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs font-bold text-brand-blue-dark disabled:opacity-50"
                                >
                                  <Crop className="w-3.5 h-3.5" />
                                  <span>Potong / Putar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPhotoUrl('')}
                                  className="text-xs font-semibold text-red-600 hover:underline"
                                >
                                  Hapus foto
                                </button>
                              </>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Setelah memilih foto, Anda bisa memotong (crop) dan memutar foto terlebih dahulu sebelum disimpan.
                          </p>
                        </div>

                        <label className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-[#F4F9FF] p-4 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showInDirectory}
                            onChange={(e) => setShowInDirectory(e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-brand-blue"
                          />
                          <div className="text-xs sm:text-sm leading-relaxed text-slate-800 space-y-1">
                            <span className="font-bold text-brand-night block">
                              Tampilkan profil ringkas saya di Direktori Alumni Website
                            </span>
                            <p>
                              Hanya menampilkan Nama, Tahun Lulus, Status/Kampus/Instansi, Kota, Foto, dan Pesan.
                            </p>
                            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-900">
                              Nomor WhatsApp, Email, dan NISN dijamin RAHASIA dan tidak akan pernah dipublikasikan.
                            </p>
                          </div>
                        </label>

                        <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={privacyAccepted}
                            onChange={(e) => setPrivacyAccepted(e.target.checked)}
                            required={!editingRecordId}
                            className="mt-0.5 rounded border-slate-300 text-brand-blue"
                          />
                          <span className="text-xs sm:text-sm leading-relaxed text-slate-700">
                            Saya menyetujui pengolahan data Tracer Study oleh SMA Negeri 1 Gianyar untuk keperluan pemetaan alumni dan akreditasi sekolah sesuai{' '}
                            <a
                              href="/kebijakan-privasi"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-brand-blue-dark underline underline-offset-2 hover:text-brand-night"
                            >
                              Kebijakan Privasi
                            </a>{' '}
                            dan{' '}
                            <a
                              href="/syarat-ketentuan"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-brand-blue-dark underline underline-offset-2 hover:text-brand-night"
                            >
                              Syarat &amp; Ketentuan
                            </a>
                            .
                          </span>
                        </label>

                        <div className="flex items-center justify-between gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            &larr; Kembali
                          </button>
                          <button
                            type="submit"
                            disabled={submitting || uploadingPhoto || (!editingRecordId && !privacyAccepted)}
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-6 py-3 shadow-sm transition disabled:opacity-60"
                          >
                            {submitting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Send className="w-4 h-4" />
                            )}
                            <span>
                              {submitting
                                ? 'Menyimpan...'
                                : editingRecordId
                                  ? 'Simpan Pembaruan Data'
                                  : 'Kirim Data Tracer Study'}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>
          )}

          {/* Footer bantuan kontak admin */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-4 h-4 text-brand-blue shrink-0" />
              <span>
                Mengalami kendala, lupa kode pembaruan, atau perlu koreksi data alumni?
              </span>
            </div>
            <button
              type="button"
              onClick={() => openHelpModal('lupa_kode')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-brand-blue-dark font-bold px-3.5 py-2 transition"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Hubungi Admin Sekolah</span>
            </button>
          </div>
        </section>
      )}

      {/* Modal Bantuan / Hubungi Admin */}
      {helpModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHelpModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-[#F4F9FF]">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-brand-blue" />
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-brand-night">
                    Hubungi Admin / BK SMAN 1 Gianyar
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Permintaan Anda langsung masuk ke panel Admin untuk dibalas via WhatsApp/Email.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHelpModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {helpSuccess ? (
              <div className="p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="font-bold text-base text-brand-night">
                  Permintaan Bantuan Terkirim!
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Terima kasih, <strong>{helpFullName}</strong>. Permintaan Anda sudah tercatat di
                  Admin Sekolah / BK SMAN 1 Gianyar. Admin akan memverifikasi data Anda dan
                  mengirimkan kode pembaruan atau balasan ke kontak yang Anda cantumkan.
                </p>
                <p className="text-[11px] text-slate-400">
                  Layanan TU/Admin: Senin–Jumat 07:30–14:00 WITA · Email resmi:{' '}
                  <a
                    href="mailto:sman1.gianyar1963@gmail.com"
                    className="text-brand-blue hover:underline"
                  >
                    sman1.gianyar1963@gmail.com
                  </a>
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setHelpModalOpen(false)}
                    className="rounded-xl bg-brand-blue hover:bg-brand-night text-white font-bold text-xs px-5 py-2.5"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitHelp} className="p-5 overflow-y-auto space-y-3.5 text-xs">
                {helpError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 font-semibold text-red-700">
                    {helpError}
                  </div>
                )}

                {/* Honeypot */}
                <input
                  type="text"
                  name="website"
                  value={helpHoneypot}
                  onChange={(e) => setHelpHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                />

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Keperluan Bantuan</label>
                  <select
                    value={helpType}
                    onChange={(e) =>
                      setHelpType(e.target.value as 'lupa_kode' | 'koreksi_data' | 'lainnya')
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white text-xs sm:text-sm"
                  >
                    <option value="lupa_kode">Lupa Kode Pembaruan Data (DOSMAN-...)</option>
                    <option value="koreksi_data">Minta Koreksi / Hapus Data Duplikat</option>
                    <option value="lainnya">Pertanyaan / Bantuan Lainnya</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Nama Lengkap (sesuai saat sekolah) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={helpFullName}
                      onChange={(e) => setHelpFullName(e.target.value)}
                      placeholder="Contoh: I Made Aditya Pratama"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Tahun Lulus <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      min={MIN_GRADUATION_YEAR}
                      max={currentYear + 1}
                      value={helpYear}
                      onChange={(e) => setHelpYear(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nomor WhatsApp Aktif <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required={!helpEmail.trim()}
                      value={helpPhone}
                      onChange={(e) => setHelpPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Email (opsional)
                    </label>
                    <input
                      type="email"
                      value={helpEmail}
                      onChange={(e) => setHelpEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Pesan / Keterangan Tambahan (opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={helpMessage}
                    onChange={(e) => setHelpMessage(e.target.value)}
                    placeholder="Contoh: Saya lulusan kelas XII MIPA 2, ingin memperbarui data kampus/pekerjaan terbaru namun lupa kodenya."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setHelpModalOpen(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={helpSubmitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue hover:bg-brand-night text-white font-bold px-5 py-2 disabled:opacity-60"
                  >
                    {helpSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{helpSubmitting ? 'Mengirim...' : 'Kirim ke Admin'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {cropPhotoSrc && (
        <ImageCropRotateModal
          imageSrc={cropPhotoSrc}
          title="Potong & Putar Foto Profil Alumni"
          defaultAspect="1:1"
          onClose={closeCropModal}
          onApply={async (editedFile) => {
            await handlePhotoUpload(editedFile);
            closeCropModal();
          }}
        />
      )}

      {/* Modal Detail Profil & Pesan Alumni */}
      {selectedAlumni && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedAlumni(null)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-[#F4F9FF] to-white flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                {selectedAlumni.photoUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxPhoto({
                        url: selectedAlumni.photoUrl,
                        name: selectedAlumni.fullName,
                        subtitle:
                          selectedAlumni.alumniType === 'pindah'
                            ? `Angkatan ${selectedAlumni.graduationYear} (Pindah)`
                            : `Lulusan ${selectedAlumni.graduationYear}`,
                      })
                    }
                    title="Klik untuk memperbesar foto"
                    aria-label={`Perbesar foto ${selectedAlumni.fullName}`}
                    className="relative group/photo w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 shrink-0 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  >
                    <img
                      src={selectedAlumni.photoUrl}
                      alt={selectedAlumni.fullName}
                      className="w-full h-full object-cover group-hover/photo:scale-110 transition-transform duration-200"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-slate-900/35 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center text-white"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </span>
                  </button>
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-night to-brand-blue-dark text-white font-display font-bold text-base flex items-center justify-center shrink-0">
                    {getInitials(selectedAlumni.fullName)}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-display font-extrabold text-brand-night text-base sm:text-lg leading-snug">
                    {selectedAlumni.fullName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {selectedAlumni.alumniType === 'pindah'
                        ? `Angkatan ${selectedAlumni.graduationYear} (Pindah)`
                        : `Lulusan ${selectedAlumni.graduationYear}`}
                    </span>
                    {selectedAlumni.entryYear && (
                      <span className="text-[11px] text-slate-500 font-medium">
                        &bull; Masuk {selectedAlumni.entryYear}
                      </span>
                    )}
                    {selectedAlumni.lastClass && (
                      <span className="text-[11px] text-slate-500 font-medium">
                        &bull; {selectedAlumni.lastClass}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAlumni(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition shrink-0"
                aria-label="Tutup detail alumni"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-sm">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold ${getStatusBadgeClasses(
                      selectedAlumni.currentStatus
                    )}`}
                  >
                    {getStatusLabel(selectedAlumni.currentStatus)}
                  </span>
                  {selectedAlumni.educationLevel && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {selectedAlumni.educationLevel}
                    </span>
                  )}
                  {selectedAlumni.admissionPath && (
                    <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                      Jalur {selectedAlumni.admissionPath}
                    </span>
                  )}
                </div>

                {selectedAlumni.institutionName && (
                  <div className="pt-1">
                    <p className="font-display font-bold text-base text-brand-night leading-snug">
                      {selectedAlumni.institutionName}
                    </p>
                    {selectedAlumni.majorOrRole && (
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                        {selectedAlumni.majorOrRole}
                      </p>
                    )}
                  </div>
                )}

                {selectedAlumni.currentStatus === 'kuliah_bekerja' &&
                  (selectedAlumni.workInstitution || selectedAlumni.workRole) && (
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs sm:text-sm">
                      <Briefcase className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                          Tempat Bekerja / Magang
                        </div>
                        <div className="font-bold text-slate-800">
                          {selectedAlumni.workInstitution || '-'}
                        </div>
                        {selectedAlumni.workRole && (
                          <div className="text-slate-600">{selectedAlumni.workRole}</div>
                        )}
                      </div>
                    </div>
                  )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-1">
                  {selectedAlumni.workSector && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                      <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                      {selectedAlumni.workSector}
                    </span>
                  )}
                  {(selectedAlumni.domicileCity || selectedAlumni.domicileRegion) && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      {selectedAlumni.domicileCity
                        ? `${selectedAlumni.domicileCity} (${selectedAlumni.domicileRegion})`
                        : selectedAlumni.domicileRegion}
                    </span>
                  )}
                </div>
              </div>

              {selectedAlumni.educationHistory && selectedAlumni.educationHistory.length > 0 && (
                <div className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#015F91]">
                    Riwayat Pendidikan Tinggi
                  </div>
                  <div className="space-y-2">
                    {selectedAlumni.educationHistory.map((edu, idx) => (
                      <div
                        key={edu.id || idx}
                        className="flex items-start gap-2 text-xs text-slate-700 bg-white rounded-xl border border-sky-100 px-3 py-2"
                      >
                        <GraduationCap className="w-4 h-4 text-[#058fd3] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-bold text-brand-night">
                            {edu.level} &bull; {edu.institution}
                          </div>
                          <div className="text-slate-600">
                            {[
                              edu.major,
                              edu.admissionPath ? `Jalur ${edu.admissionPath}` : '',
                              edu.isGraduated
                                ? edu.graduationYear
                                  ? `Lulus ${edu.graduationYear}`
                                  : 'Lulus'
                                : 'Sedang Kuliah',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedAlumni.testimonial && (
                <div className="rounded-2xl border border-sky-200/80 bg-[#F6FAFF] p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-brand-blue-dark">
                    <MessageSquareHeart className="w-4 h-4" />
                    <span>Pesan untuk Adik Kelas DOSMAN</span>
                  </div>
                  <blockquote className="text-xs sm:text-sm text-slate-700 italic leading-relaxed whitespace-pre-line">
                    &ldquo;{selectedAlumni.testimonial}&rdquo;
                  </blockquote>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedAlumni(null)}
                className="rounded-xl bg-brand-night hover:bg-brand-blue-dark text-white font-bold text-xs px-5 py-2 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Lightbox Foto Alumni */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-3xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Tutup foto"
              className="self-end inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white px-3.5 py-1.5 text-xs font-bold border border-white/20 transition"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.name}
              className="max-w-[90vw] max-h-[78vh] w-auto h-auto rounded-2xl object-contain shadow-2xl border border-white/15 bg-slate-900"
            />
            <div className="text-center text-white space-y-0.5">
              <div className="font-display font-bold text-sm sm:text-base">
                {lightboxPhoto.name}
              </div>
              <div className="text-xs text-slate-300">{lightboxPhoto.subtitle}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
