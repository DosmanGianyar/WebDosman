'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import AlumniEducationHistoryEditor from '@/components/AlumniEducationHistoryEditor';
import { swalConfirm, swalError, swalInfo, swalSuccess, swalToast } from '@/lib/swal';
import {
  ADMISSION_PATH_OPTIONS,
  ALUMNI_STATUS_OPTIONS,
  DOMICILE_REGION_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  MIN_GRADUATION_YEAR,
  WORK_SECTOR_OPTIONS,
  getEducationShortLevel,
  getStatusShortLabel,
  toWhatsappUrl,
  type AdminAlumniDTO,
  type AlumniActivityStatus,
  type AlumniEducationRecord,
  type AlumniType,
  type DomicileRegion,
  type TracerModerationStatus,
} from '@/lib/tracerStudy';

interface CountsSummary {
  total: number;
  pending: number;
  verified: number;
  rejected: number;
  duplicates?: number;
}

interface AutoVerifyCronState {
  enabled: boolean;
  intervalMinutes: number;
  updatedAt: string | null;
  updatedBy: string;
  lastRunAt: string | null;
  lastVerifiedCount: number;
  totalAutoVerified: number;
  lastError: string;
  schedulerActive: boolean;
  nextRunAt: string | null;
}

function formatShortDateTime(iso: string | null): string {
  if (!iso) return 'Belum pernah';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface HelpRequestDTO {
  id: number;
  fullName: string;
  graduationYear: number;
  phone: string;
  email: string;
  requestType: string;
  message: string;
  status: 'open' | 'code_sent' | 'resolved' | string;
  matchedAlumniId: number | null;
  resolvedBy: string;
  resolvedAt: string | null;
  createdAt: string;
  matchedAlumni: {
    id: number;
    fullName: string;
    graduationYear: number;
    phone: string;
    editCode: string;
    hasEditCode?: boolean;
    status: string;
  } | null;
}

function getHelpTypeLabel(type: string): string {
  if (type === 'lupa_kode') return 'Lupa Kode Pembaruan';
  if (type === 'koreksi_data') return 'Koreksi / Duplikat Data';
  return 'Bantuan Lainnya';
}

function buildWaReplyUrl(phone: string, text: string): string {
  const base = toWhatsappUrl(phone);
  if (!base) return '';
  return `${base}?text=${encodeURIComponent(text)}`;
}

export default function TracerStudyAdminTab() {
  const currentYear = new Date().getFullYear();
  const [items, setItems] = useState<AdminAlumniDTO[]>([]);
  const [helpRequests, setHelpRequests] = useState<HelpRequestDTO[]>([]);
  const [openHelpCount, setOpenHelpCount] = useState(0);
  const [activeSubTab, setActiveSubTab] = useState<'alumni' | 'help'>('alumni');
  const [helpStatusFilter, setHelpStatusFilter] = useState<'semua' | 'open' | 'code_sent' | 'resolved'>('semua');
  const [helpBusyId, setHelpBusyId] = useState<number | null>(null);
  const [counts, setCounts] = useState<CountsSummary>({
    total: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [autoVerify, setAutoVerify] = useState<AutoVerifyCronState>({
    enabled: false,
    intervalMinutes: 5,
    updatedAt: null,
    updatedBy: '',
    lastRunAt: null,
    lastVerifiedCount: 0,
    totalAutoVerified: 0,
    lastError: '',
    schedulerActive: false,
    nextRunAt: null,
  });
  const [togglingCron, setTogglingCron] = useState(false);
  const [runningCronNow, setRunningCronNow] = useState(false);

  // Filters
  const [modFilter, setModFilter] = useState<'semua' | 'duplicates' | TracerModerationStatus>('semua');
  const [compareTarget, setCompareTarget] = useState<AdminAlumniDTO | null>(null);
  const [yearFilter, setYearFilter] = useState<string>('');
  const [activityFilter, setActivityFilter] = useState<string>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [shareYear, setShareYear] = useState<number>(currentYear);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<number | null>(null);

  // Reveal edit code state (requires admin password)
  const [revealedCodes, setRevealedCodes] = useState<Record<number, string>>({});
  const [revealTarget, setRevealTarget] = useState<{ id: number; fullName: string } | null>(null);
  const [revealPassword, setRevealPassword] = useState('');
  const [revealing, setRevealing] = useState(false);
  const [revealError, setRevealError] = useState('');

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminAlumniDTO | null>(null);
  const [savingModal, setSavingModal] = useState(false);
  const [modalError, setModalError] = useState('');

  const [fFullName, setFFullName] = useState('');
  const [fAlumniType, setFAlumniType] = useState<AlumniType>('lulus');
  const [fGraduationYear, setFGraduationYear] = useState<number>(currentYear);
  const [fEntryYear, setFEntryYear] = useState('');
  const [fLastClass, setFLastClass] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fNisn, setFNisn] = useState('');
  const [fCurrentStatus, setFCurrentStatus] = useState<AlumniActivityStatus>('kuliah');
  const [fInstitutionName, setFInstitutionName] = useState('');
  const [fMajorOrRole, setFMajorOrRole] = useState('');
  const [fEducationLevel, setFEducationLevel] = useState('S1 / Sarjana');
  const [fAdmissionPath, setFAdmissionPath] = useState('');
  const [fWorkSector, setFWorkSector] = useState('');
  const [fWorkInstitution, setFWorkInstitution] = useState('');
  const [fWorkRole, setFWorkRole] = useState('');
  const [fEducationHistory, setFEducationHistory] = useState<AlumniEducationRecord[]>([]);
  const [fDomicileRegion, setFDomicileRegion] = useState<DomicileRegion>('Bali');
  const [fDomicileCity, setFDomicileCity] = useState('');
  const [fSchoolRating, setFSchoolRating] = useState<number>(5);
  const [fTestimonial, setFTestimonial] = useState('');
  const [fSuggestion, setFSuggestion] = useState('');
  const [fShowInDirectory, setFShowInDirectory] = useState(true);
  const [fModStatus, setFModStatus] = useState<TracerModerationStatus>('verified');

  const loadData = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setLoading(true);
    }
    try {
      const [alumniRes, helpRes, cronRes] = await Promise.all([
        fetch('/api/tracer-study?admin=1', { cache: 'no-store' }),
        fetch('/api/tracer-study/help', { cache: 'no-store' }),
        fetch('/api/tracer-study/auto-verify', { cache: 'no-store' }),
      ]);
      const json = await alumniRes.json().catch(() => ({}));
      if (alumniRes.ok) {
        setItems(Array.isArray(json.items) ? json.items : []);
        if (json.counts) setCounts(json.counts);
      }
      const helpJson = await helpRes.json().catch(() => ({}));
      if (helpRes.ok) {
        setHelpRequests(Array.isArray(helpJson.items) ? helpJson.items : []);
        setOpenHelpCount(typeof helpJson.openCount === 'number' ? helpJson.openCount : 0);
      }
      const cronJson = await cronRes.json().catch(() => ({}));
      if (cronRes.ok && cronJson.config) {
        setAutoVerify({
          enabled: Boolean(cronJson.config.enabled),
          intervalMinutes: Number(cronJson.config.intervalMinutes || 5),
          updatedAt: cronJson.config.updatedAt || null,
          updatedBy: cronJson.config.updatedBy || '',
          lastRunAt: cronJson.config.lastRunAt || null,
          lastVerifiedCount: Number(cronJson.config.lastVerifiedCount || 0),
          totalAutoVerified: Number(cronJson.config.totalAutoVerified || 0),
          lastError: String(cronJson.config.lastError || ''),
          schedulerActive: Boolean(cronJson.schedulerActive),
          nextRunAt: cronJson.nextRunAt || null,
        });
      }
    } finally {
      if (!options?.silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!autoVerify.enabled) return;
    const timer = setInterval(() => {
      void loadData({ silent: true });
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, [autoVerify.enabled, loadData]);

  useEffect(() => {
    const validIds = new Set(items.map((item) => item.id));
    setSelectedIds((prev) => {
      const filtered = prev.filter((id) => validIds.has(id));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [items]);

  const showNotice = (msg: string) => {
    void swalToast(msg, 'success');
  };

  const applyAutoVerifyPayload = (payload: {
    config?: Partial<AutoVerifyCronState>;
    schedulerActive?: boolean;
    nextRunAt?: string | null;
  }) => {
    if (!payload.config) return;
    setAutoVerify({
      enabled: Boolean(payload.config.enabled),
      intervalMinutes: Number(payload.config.intervalMinutes || 5),
      updatedAt: payload.config.updatedAt || null,
      updatedBy: payload.config.updatedBy || '',
      lastRunAt: payload.config.lastRunAt || null,
      lastVerifiedCount: Number(payload.config.lastVerifiedCount || 0),
      totalAutoVerified: Number(payload.config.totalAutoVerified || 0),
      lastError: String(payload.config.lastError || ''),
      schedulerActive: Boolean(payload.schedulerActive),
      nextRunAt: payload.nextRunAt || null,
    });
  };

  const handleToggleAutoVerify = async () => {
    if (togglingCron) return;
    const nextEnabled = !autoVerify.enabled;
    const confirmed = await swalConfirm({
      title: nextEnabled ? 'Aktifkan Cron Auto-Verif (5 Menit)?' : 'Nonaktifkan Cron Auto-Verif?',
      text: nextEnabled
        ? 'Setiap 5 menit, sistem akan otomatis memverifikasi semua ajuan Tracer Study yang masuk agar langsung tayang.'
        : 'Cron verifikasi otomatis akan dihentikan (OFF). Ajuan baru yang masuk akan tetap menunggu verifikasi manual admin.',
      confirmText: nextEnabled ? 'Ya, Aktifkan (ON)' : 'Ya, Matikan (OFF)',
      icon: nextEnabled ? 'question' : 'warning',
      variant: nextEnabled ? 'success' : 'warning',
    });
    if (!confirmed) return;

    setTogglingCron(true);
    try {
      const res = await fetch('/api/tracer-study/auto-verify', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(json.error || 'Gagal mengubah status cron verifikasi');
        return;
      }
      applyAutoVerifyPayload(json);
      void swalToast(
        nextEnabled
          ? 'Cron Auto-Verif aktif — berjalan setiap 5 menit'
          : 'Cron Auto-Verif dinonaktifkan (OFF)',
        nextEnabled ? 'success' : 'info'
      );
    } finally {
      setTogglingCron(false);
    }
  };

  const handleRunAutoVerifyNow = async () => {
    if (!autoVerify.enabled || runningCronNow) return;
    setRunningCronNow(true);
    try {
      const res = await fetch('/api/tracer-study/auto-verify', { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(json.error || 'Gagal menjalankan cron verifikasi');
        return;
      }
      applyAutoVerifyPayload(json);
      await loadData({ silent: true });
      const verifiedCount = Number(json.verifiedCount || 0);
      if (verifiedCount > 0) {
        void swalSuccess(`${verifiedCount} ajuan Tracer Study berhasil diverifikasi oleh cron.`);
      } else {
        void swalToast('Tidak ada ajuan baru yang menunggu verifikasi.', 'info');
      }
    } finally {
      setRunningCronNow(false);
    }
  };

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    for (const item of items) set.add(item.graduationYear);
    return Array.from(set).sort((a, b) => b - a);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (modFilter === 'duplicates') {
        if (!item.duplicateWarning) return false;
      } else if (modFilter !== 'semua' && item.status !== modFilter) {
        return false;
      }
      if (yearFilter && String(item.graduationYear) !== yearFilter) return false;
      if (activityFilter !== 'semua' && item.currentStatus !== activityFilter) return false;
      if (q) {
        const hay = [
          item.fullName,
          revealedCodes[item.id] || '',
          item.institutionName,
          item.majorOrRole,
          item.workInstitution,
          item.workRole,
          ...(item.educationHistory || []).flatMap((e) => [e.level, e.institution, e.major]),
          item.phone,
          item.email,
          item.lastClass,
          item.domicileCity,
          String(item.graduationYear),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, modFilter, yearFilter, activityFilter, searchQuery, revealedCodes]);

  const filteredPendingIds = useMemo(
    () => filteredItems.filter((item) => item.status === 'pending').map((item) => item.id),
    [filteredItems]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const allVisibleSelected = useMemo(
    () => filteredItems.length > 0 && filteredItems.every((item) => selectedSet.has(item.id)),
    [filteredItems, selectedSet]
  );

  const selectedUnverifiedIds = useMemo(
    () => items.filter((item) => selectedSet.has(item.id) && item.status !== 'verified').map((item) => item.id),
    [items, selectedSet]
  );

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = filteredItems.map((item) => item.id);
    if (visibleIds.length === 0) return;
    setSelectedIds((prev) => {
      const prevSet = new Set(prev);
      if (visibleIds.every((id) => prevSet.has(id))) {
        const visibleSet = new Set(visibleIds);
        return prev.filter((id) => !visibleSet.has(id));
      }
      const merged = new Set(prev);
      for (const id of visibleIds) merged.add(id);
      return Array.from(merged);
    });
  };

  const handleBulkVerifyAllPending = async () => {
    if (counts.pending === 0 || bulkBusy) return;
    const confirmed = await swalConfirm({
      title: 'Verifikasi Cepat Semua?',
      text: `Verifikasi cepat semua ${counts.pending} data alumni yang sedang berstatus Menunggu Verifikasi? Semua data tersebut akan langsung ditandai Terverifikasi dan tayang di statistik.`,
      confirmText: `Ya, Verifikasi Semua (${counts.pending})`,
      icon: 'question',
      variant: 'success',
    });
    if (!confirmed) return;
    setBulkBusy(true);
    try {
      const res = await fetch('/api/tracer-study', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'all_pending', status: 'verified' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(json.error || 'Gagal memproses verifikasi cepat massal');
        return;
      }
      setSelectedIds([]);
      await loadData({ silent: true });
      const updated = typeof json.updatedCount === 'number' ? json.updatedCount : counts.pending;
      const skipped = typeof json.skippedDuplicateCount === 'number' ? json.skippedDuplicateCount : 0;
      if (skipped > 0) {
        void swalInfo(
          'Verifikasi Massal Selesai dengan Pengaman',
          `${updated} data alumni berhasil diverifikasi. Sebanyak ${skipped} data berpotensi ganda dilewati agar dapat diperiksa manual di filter "Potensi Ganda".`
        );
      } else {
        void swalSuccess(`${updated} data alumni berhasil diverifikasi sekaligus.`);
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkVerifyIds = async (ids: number[], label: string) => {
    if (ids.length === 0 || bulkBusy) return;
    const confirmed = await swalConfirm({
      title: 'Verifikasi Data Terpilih?',
      text: `Verifikasi ${ids.length} ${label}? Data yang dipilih akan langsung ditandai Terverifikasi dan tayang di statistik.`,
      confirmText: `Ya, Verifikasi (${ids.length})`,
      icon: 'question',
      variant: 'success',
    });
    if (!confirmed) return;
    setBulkBusy(true);
    try {
      const res = await fetch('/api/tracer-study', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, status: 'verified' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(json.error || 'Gagal memverifikasi data alumni terpilih');
        return;
      }
      setSelectedIds([]);
      await loadData({ silent: true });
      const updated = typeof json.updatedCount === 'number' ? json.updatedCount : ids.length;
      void swalSuccess(`${updated} data alumni berhasil diverifikasi.`);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleModerate = async (
    item: AdminAlumniDTO,
    status: TracerModerationStatus,
    options?: { skipDuplicateConfirm?: boolean }
  ) => {
    if (status === 'verified' && item.duplicateWarning && !options?.skipDuplicateConfirm) {
      const confirmed = await swalConfirm({
        title: 'Verifikasi Manual Data Berpotensi Ganda?',
        text: `Data "${item.fullName}" memiliki peringatan potensi ganda (${item.duplicateWarning.reasons.join(' • ')}). Jika Anda sudah memastikan ini adalah orang yang berbeda, tetap verifikasi secara manual?`,
        confirmText: 'Ya, Tetap Verifikasi',
        icon: 'warning',
        variant: 'warning',
      });
      if (!confirmed) return;
    }

    setBusyId(item.id);
    try {
      const res = await fetch(`/api/tracer-study/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        void swalError(json.error || 'Gagal memperbarui status alumni');
        return;
      }
      await loadData({ silent: true });
      showNotice(
        status === 'verified'
          ? `Data ${item.fullName} diverifikasi dan tayang di statistik.`
          : status === 'rejected'
            ? `Data ${item.fullName} ditandai ditolak.`
            : `Data ${item.fullName} dikembalikan ke antrean verifikasi.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const openRevealModal = (target: { id: number; fullName: string }) => {
    setRevealTarget(target);
    setRevealPassword('');
    setRevealError('');
  };

  const handleConfirmReveal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revealTarget) return;
    if (!revealPassword) {
      setRevealError('Masukkan password admin Anda.');
      return;
    }
    setRevealing(true);
    setRevealError('');
    try {
      const res = await fetch(`/api/tracer-study/${revealTarget.id}/reveal-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: revealPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.editCode) {
        setRevealError(json.error || 'Password admin salah atau gagal membuka kode.');
        return;
      }
      const targetId = revealTarget.id;
      const targetName = revealTarget.fullName;
      setRevealedCodes((prev) => ({ ...prev, [targetId]: String(json.editCode) }));
      setRevealTarget(null);
      setRevealPassword('');
      showNotice(`Kode pembaruan ${targetName} berhasil dibuka sementara.`);
    } catch {
      setRevealError('Gagal menghubungi server. Coba lagi.');
    } finally {
      setRevealing(false);
    }
  };

  const hideRevealedCode = (id: number) => {
    setRevealedCodes((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleCopyEditCode = async (id: number, fullName: string, code: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeId(id);
      showNotice(`Kode pembaruan ${fullName} (${code}) berhasil disalin.`);
      setTimeout(() => {
        setCopiedCodeId((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      void swalInfo(`Salin kode secara manual: ${code}`, 'Salin Kode Pembaruan');
    }
  };

  const handleRegenerateEditCode = async (item: AdminAlumniDTO) => {
    const hasExisting = Boolean(revealedCodes[item.id] || item.hasEditCode || item.editCode);
    const confirmed = await swalConfirm({
      title: hasExisting ? 'Reset Kode Pembaruan?' : 'Buat Kode Baru?',
      text: hasExisting
        ? `Terbitkan kode pembaruan baru untuk "${item.fullName}"? Kode lama tidak akan berlaku lagi setelah direset.`
        : `Buatkan kode pembaruan data baru untuk "${item.fullName}"?`,
      confirmText: hasExisting ? 'Ya, Terbitkan Kode Baru' : 'Ya, Buat Kode',
      icon: hasExisting ? 'warning' : 'question',
      variant: 'warning',
    });
    if (!confirmed) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/tracer-study/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regenerateEditCode: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(json.error || 'Gagal menerbitkan kode pembaruan baru');
        return;
      }
      const nextToken = String(json.editToken || json.item?.editCode || '').trim();
      if (nextToken) {
        setRevealedCodes((prev) => ({ ...prev, [item.id]: nextToken }));
      }
      const updatedItem = json.item as AdminAlumniDTO | undefined;
      if (updatedItem) {
        const sanitizedItem = { ...updatedItem, editCode: '', hasEditCode: true };
        setItems((prev) => prev.map((row) => (row.id === updatedItem.id ? sanitizedItem : row)));
        if (editingItem?.id === updatedItem.id) {
          setEditingItem(sanitizedItem);
        }
        showNotice(`Kode pembaruan baru untuk ${item.fullName}: ${nextToken}`);
      } else {
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const helpCounts = useMemo(() => {
    let open = 0;
    let codeSent = 0;
    let resolved = 0;
    for (const r of helpRequests) {
      if (r.status === 'resolved') resolved++;
      else if (r.status === 'code_sent') codeSent++;
      else open++;
    }
    return { total: helpRequests.length, open, codeSent, resolved };
  }, [helpRequests]);

  const filteredHelpRequests = useMemo(() => {
    if (helpStatusFilter === 'semua') return helpRequests;
    return helpRequests.filter((r) => {
      if (helpStatusFilter === 'open') return r.status !== 'code_sent' && r.status !== 'resolved';
      return r.status === helpStatusFilter;
    });
  }, [helpRequests, helpStatusFilter]);

  const handleSetHelpStatus = async (
    req: HelpRequestDTO,
    nextStatus: 'open' | 'code_sent' | 'resolved',
    options?: { silent?: boolean }
  ) => {
    setHelpBusyId(req.id);
    try {
      const res = await fetch(`/api/tracer-study/help/${req.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        if (!options?.silent) {
          void swalError('Gagal memperbarui status permintaan bantuan.');
        }
        return;
      }
      await loadData({ silent: true });
      if (!options?.silent) {
        showNotice(
          nextStatus === 'resolved'
            ? `Permintaan bantuan dari ${req.fullName} ditandai selesai.`
            : nextStatus === 'code_sent'
              ? `Permintaan bantuan dari ${req.fullName} ditandai kode terkirim.`
              : `Permintaan bantuan dari ${req.fullName} dibuka kembali.`
        );
      }
    } finally {
      setHelpBusyId(null);
    }
  };

  const handleDeleteHelp = async (req: HelpRequestDTO) => {
    const confirmed = await swalConfirm({
      title: 'Hapus Permintaan Bantuan?',
      text: `Permintaan bantuan dari "${req.fullName}" akan dihapus.`,
      confirmText: 'Ya, Hapus',
      icon: 'warning',
      variant: 'danger',
    });
    if (!confirmed) return;
    setHelpBusyId(req.id);
    try {
      const res = await fetch(`/api/tracer-study/help/${req.id}`, { method: 'DELETE' });
      if (!res.ok) {
        void swalError('Gagal menghapus permintaan bantuan.');
        return;
      }
      await loadData({ silent: true });
      showNotice(`Permintaan bantuan dari ${req.fullName} dihapus.`);
    } finally {
      setHelpBusyId(null);
    }
  };

  const handleDelete = async (item: AdminAlumniDTO) => {
    const confirmed = await swalConfirm({
      title: 'Hapus Permanen Data Alumni?',
      text: `Data tracer study milik "${item.fullName}" akan dihapus permanen dan tidak bisa dikembalikan.`,
      confirmText: 'Ya, Hapus Permanen',
      icon: 'warning',
      variant: 'danger',
    });
    if (!confirmed) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/tracer-study/${item.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        void swalError(json.error || 'Gagal menghapus data alumni');
        return;
      }
      await loadData({ silent: true });
      showNotice(`Data ${item.fullName} berhasil dihapus.`);
    } finally {
      setBusyId(null);
    }
  };

  const openAddModal = () => {
    setEditingItem(null);
    setModalError('');
    setFFullName('');
    setFAlumniType('lulus');
    setFGraduationYear(currentYear);
    setFEntryYear(String(currentYear - 3));
    setFLastClass('');
    setFPhone('');
    setFEmail('');
    setFNisn('');
    setFCurrentStatus('kuliah');
    setFInstitutionName('');
    setFMajorOrRole('');
    setFEducationLevel('S1 / Sarjana');
    setFAdmissionPath('');
    setFWorkSector('');
    setFWorkInstitution('');
    setFWorkRole('');
    setFEducationHistory([]);
    setFDomicileRegion('Bali');
    setFDomicileCity('');
    setFSchoolRating(5);
    setFTestimonial('');
    setFSuggestion('');
    setFShowInDirectory(true);
    setFModStatus('verified');
    setModalOpen(true);
  };

  const openEditModal = (item: AdminAlumniDTO) => {
    setEditingItem(item);
    setModalError('');
    setFFullName(item.fullName);
    setFAlumniType(item.alumniType);
    setFGraduationYear(item.graduationYear);
    setFEntryYear(item.entryYear ? String(item.entryYear) : '');
    setFLastClass(item.lastClass);
    setFPhone(item.phone);
    setFEmail(item.email);
    setFNisn(item.nisn);
    setFCurrentStatus(item.currentStatus);
    setFInstitutionName(item.institutionName);
    setFMajorOrRole(item.majorOrRole);
    setFEducationLevel(item.educationLevel);
    setFAdmissionPath(item.admissionPath);
    setFWorkSector(item.workSector);
    setFWorkInstitution(item.workInstitution || '');
    setFWorkRole(item.workRole || '');
    setFEducationHistory(Array.isArray(item.educationHistory) ? item.educationHistory : []);
    setFDomicileRegion(item.domicileRegion);
    setFDomicileCity(item.domicileCity);
    setFSchoolRating(item.schoolRating);
    setFTestimonial(item.testimonial);
    setFSuggestion(item.suggestion);
    setFShowInDirectory(item.showInDirectory);
    setFModStatus(item.status);
    setModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setSavingModal(true);
    try {
      const payload = {
        fullName: fFullName.trim(),
        alumniType: fAlumniType,
        graduationYear: fGraduationYear,
        entryYear: fEntryYear.trim() ? Number(fEntryYear.trim()) : null,
        lastClass: fLastClass.trim(),
        phone: fPhone.trim(),
        email: fEmail.trim(),
        nisn: fNisn.trim(),
        currentStatus: fCurrentStatus,
        institutionName: fInstitutionName.trim(),
        majorOrRole: fMajorOrRole.trim(),
        educationLevel: fEducationLevel,
        admissionPath: fAdmissionPath,
        workSector: fWorkSector,
        workInstitution: fCurrentStatus === 'kuliah_bekerja' ? fWorkInstitution.trim() : '',
        workRole: fCurrentStatus === 'kuliah_bekerja' ? fWorkRole.trim() : '',
        educationHistory: fEducationHistory,
        domicileRegion: fDomicileRegion,
        domicileCity: fDomicileCity.trim(),
        schoolRating: fSchoolRating,
        testimonial: fTestimonial.trim(),
        suggestion: fSuggestion.trim(),
        showInDirectory: fShowInDirectory,
        status: fModStatus,
      };
      const res = await fetch(
        editingItem ? `/api/tracer-study/${editingItem.id}` : '/api/tracer-study',
        {
          method: editingItem ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setModalError(json.error || 'Gagal menyimpan data alumni.');
        return;
      }
      setModalOpen(false);
      await loadData();
      showNotice(editingItem ? 'Data alumni diperbarui.' : 'Data alumni baru ditambahkan.');
    } catch {
      setModalError('Kesalahan jaringan saat menyimpan data.');
    } finally {
      setSavingModal(false);
    }
  };

  const exportUrl = useMemo(() => {
    const qs = new URLSearchParams();
    if (yearFilter) qs.set('year', yearFilter);
    if (activityFilter !== 'semua') qs.set('status', activityFilter);
    if (modFilter !== 'semua' && modFilter !== 'duplicates') qs.set('moderation', modFilter);
    const query = qs.toString();
    return `/api/tracer-study/export${query ? `?${query}` : ''}`;
  }, [yearFilter, activityFilter, modFilter]);

  const formShareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/tracer-study?tab=form&tahun=${shareYear}`
      : `https://sman1-gianyar.sch.id/tracer-study?tab=form&tahun=${shareYear}`;

  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = currentYear + 1; y >= MIN_GRADUATION_YEAR; y--) arr.push(y);
    return arr;
  }, [currentYear]);

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#058fd3] flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base sm:text-lg text-[#16163f]">
                Kelola Tracer Study Alumni
              </h2>
              <p className="text-xs text-slate-500">
                Verifikasi ajuan alumni, kelola direktori publik, dan ekspor rekap Excel (.csv) untuk Guru BK &amp; akreditasi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/tracer-study"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Buka /tracer-study</span>
            </a>
            <a
              href={exportUrl}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel (.csv)</span>
            </a>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white px-3.5 py-2 text-xs font-bold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Manual</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => {
              setModFilter('semua');
              setActiveSubTab('alumni');
            }}
            className={`text-left rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-slate-300 ${
              activeSubTab === 'alumni' && modFilter === 'semua'
                ? 'ring-2 ring-[#058fd3] ring-offset-1'
                : ''
            }`}
          >
            <div className="text-[11px] font-semibold text-slate-500">Total Masuk</div>
            <div className="text-xl font-extrabold text-[#16163f] mt-0.5">{counts.total}</div>
          </button>
          <button
            type="button"
            onClick={() => {
              setModFilter('pending');
              setActiveSubTab('alumni');
            }}
            className={`text-left rounded-xl border border-amber-200 bg-amber-50 p-3 transition hover:border-amber-300 ${
              activeSubTab === 'alumni' && modFilter === 'pending'
                ? 'ring-2 ring-amber-500 ring-offset-1'
                : ''
            }`}
          >
            <div className="text-[11px] font-semibold text-amber-800">Menunggu Verifikasi</div>
            <div className="text-xl font-extrabold text-amber-900 mt-0.5">{counts.pending}</div>
          </button>
          <button
            type="button"
            onClick={() => {
              setModFilter('verified');
              setActiveSubTab('alumni');
            }}
            className={`text-left rounded-xl border border-emerald-200 bg-emerald-50 p-3 transition hover:border-emerald-300 ${
              activeSubTab === 'alumni' && modFilter === 'verified'
                ? 'ring-2 ring-emerald-500 ring-offset-1'
                : ''
            }`}
          >
            <div className="text-[11px] font-semibold text-emerald-800">Terverifikasi</div>
            <div className="text-xl font-extrabold text-emerald-900 mt-0.5">{counts.verified}</div>
          </button>
          <button
            type="button"
            onClick={() => {
              setModFilter('rejected');
              setActiveSubTab('alumni');
            }}
            className={`text-left rounded-xl border border-rose-200 bg-rose-50 p-3 transition hover:border-rose-300 ${
              activeSubTab === 'alumni' && modFilter === 'rejected'
                ? 'ring-2 ring-rose-500 ring-offset-1'
                : ''
            }`}
          >
            <div className="text-[11px] font-semibold text-rose-800">Ditolak</div>
            <div className="text-xl font-extrabold text-rose-900 mt-0.5">{counts.rejected}</div>
          </button>
          <button
            type="button"
            onClick={() => {
              setModFilter('duplicates');
              setActiveSubTab('alumni');
            }}
            className={`col-span-2 sm:col-span-1 text-left rounded-xl border border-orange-200 bg-orange-50 p-3 transition hover:border-orange-300 ${
              activeSubTab === 'alumni' && modFilter === 'duplicates'
                ? 'ring-2 ring-orange-500 ring-offset-1'
                : ''
            }`}
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold text-orange-800">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Potensi Ganda</span>
            </div>
            <div className="text-xl font-extrabold text-orange-900 mt-0.5">
              {counts.duplicates ?? 0}
            </div>
          </button>
        </div>

        {/* Cron Verifikasi Otomatis Setiap 5 Menit */}
        <div
          className={`rounded-xl border p-3.5 sm:p-4 transition ${
            autoVerify.enabled
              ? 'border-emerald-300 bg-emerald-50/70'
              : 'border-slate-200 bg-slate-50/80'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold border ${
                    autoVerify.enabled
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-200 text-slate-700 border-slate-300'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      autoVerify.enabled ? 'bg-white animate-pulse' : 'bg-slate-500'
                    }`}
                  />
                  <span>{autoVerify.enabled ? 'ON · AKTIF' : 'OFF · NONAKTIF'}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#16163f]">
                  <Clock className="w-3.5 h-3.5 text-[#058fd3]" />
                  <span>Cron Verifikasi Otomatis (Setiap {autoVerify.intervalMinutes} Menit)</span>
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600">
                {autoVerify.enabled
                  ? 'Cron aktif: seluruh ajuan Tracer Study baru yang masuk akan otomatis diverifikasi setiap 5 menit. Data yang terindikasi potensi ganda tidak ditolak maupun dihapus oleh cron — data tetap dibiarkan Menunggu Verifikasi hingga dicek & diverifikasi manual oleh Admin.'
                  : 'Cron nonaktif (OFF): verifikasi otomatis tidak berjalan sampai tombol diaktifkan oleh admin. Data berpotensi ganda tetap dibiarkan Menunggu Verifikasi untuk dicek manual Admin.'}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                <span>
                  Terakhir jalan:{' '}
                  <strong className="text-slate-700">{formatShortDateTime(autoVerify.lastRunAt)}</strong>
                  {autoVerify.lastRunAt ? ` (${autoVerify.lastVerifiedCount} diverif)` : ''}
                </span>
                {autoVerify.enabled && autoVerify.nextRunAt && (
                  <span>
                    Jadwal berikut:{' '}
                    <strong className="text-emerald-800">{formatShortDateTime(autoVerify.nextRunAt)}</strong>
                  </span>
                )}
                <span>
                  Total auto-verif: <strong className="text-slate-700">{autoVerify.totalAutoVerified}</strong>
                </span>
                {autoVerify.updatedBy && (
                  <span>
                    Diatur oleh: <strong className="text-slate-700">{autoVerify.updatedBy}</strong>
                  </span>
                )}
              </div>
              {autoVerify.lastError && (
                <p className="text-[11px] font-semibold text-rose-700">
                  Catatan error terakhir: {autoVerify.lastError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {autoVerify.enabled && (
                <button
                  type="button"
                  disabled={runningCronNow || togglingCron}
                  onClick={() => void handleRunAutoVerifyNow()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-white hover:bg-emerald-50 text-emerald-700 px-3 py-2 text-xs font-bold transition disabled:opacity-50"
                >
                  {runningCronNow ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>{runningCronNow ? 'Menjalankan...' : 'Jalankan Sekarang'}</span>
                </button>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={autoVerify.enabled}
                disabled={togglingCron || runningCronNow}
                onClick={() => void handleToggleAutoVerify()}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition shadow-xs disabled:opacity-50 ${
                  autoVerify.enabled
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {togglingCron ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span
                    className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition ${
                      autoVerify.enabled ? 'bg-white/30 justify-end' : 'bg-white/30 justify-start'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full bg-white shadow-xs" />
                  </span>
                )}
                <span>
                  {togglingCron
                    ? 'Menyimpan...'
                    : autoVerify.enabled
                      ? 'Matikan Cron (OFF)'
                      : 'Aktifkan Cron (ON)'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Share link per tahun */}
        <div className="rounded-xl border border-sky-200 bg-[#F4F9FF] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-700">
            <strong className="text-[#16163f]">Bagikan Link Form ke Grup WA Angkatan:</strong> pilih tahun lulus agar form otomatis terisi.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={shareYear}
              onChange={(e) => setShareYear(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  Lulusan {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(formShareUrl);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedLink ? 'Tersalin!' : `Salin Link (?tahun=${shareYear})`}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-tab Switcher + Content */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveSubTab('alumni')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                activeSubTab === 'alumni'
                  ? 'bg-white text-[#16163f] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Data Alumni ({counts.total})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('help')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                activeSubTab === 'help'
                  ? 'bg-white text-[#16163f] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Permintaan Bantuan</span>
              {openHelpCount > 0 ? (
                <span className="ml-0.5 rounded-full bg-rose-600 text-white px-2 py-0.5 text-[10px] font-extrabold">
                  {openHelpCount} baru
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-slate-400">
                  ({helpRequests.length})
                </span>
              )}
            </button>
          </div>
          {activeSubTab === 'help' && (
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          )}
        </div>

        {activeSubTab === 'help' ? (
          helpRequests.length === 0 ? (
            <div className="py-12 text-center space-y-1.5">
              <p className="text-sm font-semibold text-slate-700">
                Belum ada permintaan bantuan dari alumni.
              </p>
              <p className="text-xs text-slate-500">
                Jika alumni lupa kode pembaruan dan mengisi form &ldquo;Hubungi Admin Sekolah&rdquo; di halaman Tracer Study, permintaannya akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHelpStatusFilter('semua')}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold border transition ${
                      helpStatusFilter === 'semua'
                        ? 'bg-[#16163f] text-white border-[#16163f]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Semua ({helpCounts.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHelpStatusFilter('open')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold border transition ${
                      helpStatusFilter === 'open'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : helpCounts.open > 0
                          ? 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>Belum Ditangani ({helpCounts.open})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHelpStatusFilter('code_sent')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold border transition ${
                      helpStatusFilter === 'code_sent'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : helpCounts.codeSent > 0
                          ? 'bg-sky-50 text-sky-700 border-sky-300 hover:bg-sky-100'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCheck className="w-3 h-3" />
                    <span>Kode Terkirim ({helpCounts.codeSent})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHelpStatusFilter('resolved')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold border transition ${
                      helpStatusFilter === 'resolved'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Selesai ({helpCounts.resolved})</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" />
                    <span>Belum ditangani</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" />
                    <span>Kode terkirim</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                    <span>Selesai</span>
                  </span>
                </div>
              </div>

              {filteredHelpRequests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500">
                  Tidak ada permintaan bantuan pada filter status ini.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        <th className="py-3 px-3 min-w-[200px]">Alumni &amp; Waktu</th>
                        <th className="py-3 px-3 min-w-[200px]">Keperluan &amp; Pesan</th>
                        <th className="py-3 px-3 min-w-[155px]">Kontak Balasan</th>
                        <th className="py-3 px-3 min-w-[210px]">Data Cocok &amp; Kode</th>
                        <th className="py-3 px-3 min-w-[145px]">Status</th>
                        <th className="py-3 px-3 min-w-[225px] text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 text-xs">
                      {filteredHelpRequests.map((req) => {
                        const isBusy = helpBusyId === req.id;
                        const isResolved = req.status === 'resolved';
                        const isCodeSent = req.status === 'code_sent';
                        const isOpen = !isResolved && !isCodeSent;
                        const matched = req.matchedAlumni;
                        const matchedItemFull = matched
                          ? items.find((i) => i.id === matched.id) || null
                          : null;
                        const liveCode = matched ? revealedCodes[matched.id] || '' : '';
                        const hasMatchedCode = Boolean(
                          liveCode ||
                            matchedItemFull?.hasEditCode ||
                            matched?.hasEditCode ||
                            matched?.editCode
                        );
                        const waSendCodeUrl =
                          req.phone && liveCode
                            ? buildWaReplyUrl(
                                req.phone,
                                `Halo ${req.fullName}, ini dari Admin/BK SMA Negeri 1 Gianyar.\n\nBerikut Kode Pembaruan Data Tracer Study Anda:\n${liveCode}\n\nSilakan gunakan kode tersebut di menu "Perbarui dengan Kode" pada https://sman1-gianyar.sch.id/tracer-study\n\nTerima kasih.`
                              )
                            : req.phone
                              ? buildWaReplyUrl(
                                  req.phone,
                                  `Halo ${req.fullName}, ini dari Admin/BK SMA Negeri 1 Gianyar menanggapi permintaan bantuan Tracer Study Anda.`
                                )
                              : '';
                        const rowClass = isResolved
                          ? 'bg-emerald-50/45 hover:bg-emerald-50/75 border-l-4 border-l-emerald-500 opacity-85 hover:opacity-100 transition'
                          : isCodeSent
                            ? 'bg-sky-50/45 hover:bg-sky-50/75 border-l-4 border-l-sky-500 transition'
                            : 'bg-rose-50/40 hover:bg-rose-50/70 border-l-4 border-l-rose-500 transition';
                        return (
                          <tr key={req.id} className={`${rowClass} align-top`}>
                            <td className="py-3 px-3 space-y-1">
                              <div className="flex items-start gap-1.5">
                                {isResolved ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                ) : isCodeSent ? (
                                  <CheckCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                                ) : (
                                  <span
                                    className="inline-block w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1.5"
                                    title="Belum ditangani"
                                  />
                                )}
                                <span
                                  className={`font-bold text-sm leading-snug ${
                                    isResolved ? 'text-slate-600' : 'text-[#16163f]'
                                  }`}
                                >
                                  {req.fullName}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 pl-5">
                                <span className="rounded-full bg-white/90 border border-slate-200 px-2 py-0.5 text-[10.5px] font-bold text-slate-700">
                                  Lulusan {req.graduationYear}
                                </span>
                                <span className="text-[10.5px] text-slate-400">
                                  {new Date(req.createdAt).toLocaleDateString('id-ID', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-3 space-y-1">
                              <span className="inline-flex rounded-md bg-white/90 border border-sky-200 px-2 py-0.5 text-[10.5px] font-bold text-[#015F91]">
                                {getHelpTypeLabel(req.requestType)}
                              </span>
                              {req.message ? (
                                <p className="text-[11.5px] text-slate-600 leading-snug">{req.message}</p>
                              ) : (
                                <p className="text-[11px] italic text-slate-400">(Tanpa catatan tambahan)</p>
                              )}
                            </td>
                            <td className="py-3 px-3 space-y-1 text-[11px] text-slate-600">
                              {req.phone ? (
                                <div>
                                  <span className="text-slate-400">WA: </span>
                                  <span className="font-semibold text-slate-800">{req.phone}</span>
                                </div>
                              ) : null}
                              {req.email ? (
                                <div className="truncate max-w-[170px]" title={req.email}>
                                  <span className="text-slate-400">Email: </span>
                                  <a
                                    href={`mailto:${req.email}`}
                                    className="text-[#058fd3] hover:underline"
                                  >
                                    {req.email}
                                  </a>
                                </div>
                              ) : null}
                            </td>
                            <td className="py-3 px-3 space-y-1.5">
                              {matched ? (
                                <>
                                  <div className="text-[11px] font-semibold text-emerald-700">
                                    Cocok: {matched.fullName} ({matched.graduationYear})
                                  </div>
                                  {liveCode ? (
                                    <div className="space-y-1">
                                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/90 px-2 py-1 font-mono text-[11px] font-bold text-[#16163f]">
                                        <KeyRound className="w-3 h-3 text-amber-700" />
                                        <span>{liveCode}</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleCopyEditCode(matched.id, matched.fullName, liveCode)
                                          }
                                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-slate-700"
                                        >
                                          <Copy className="w-3 h-3" />
                                          <span>Salin</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => hideRevealedCode(matched.id)}
                                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-slate-600"
                                        >
                                          <EyeOff className="w-3 h-3" />
                                          <span>Sembunyikan</span>
                                        </button>
                                      </div>
                                    </div>
                                  ) : hasMatchedCode ? (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2 py-1 font-mono text-[11px] font-bold tracking-widest text-slate-600">
                                        <Lock className="w-3 h-3 text-slate-500" />
                                        <span>••••••••••••</span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openRevealModal({ id: matched.id, fullName: matched.fullName })
                                        }
                                        className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2 py-1 text-[11px] font-bold text-[#015F91]"
                                      >
                                        <Eye className="w-3 h-3" />
                                        <span>Lihat Kode</span>
                                      </button>
                                    </div>
                                  ) : matchedItemFull ? (
                                    <button
                                      type="button"
                                      disabled={busyId === matchedItemFull.id}
                                      onClick={() => void handleRegenerateEditCode(matchedItemFull)}
                                      className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-900"
                                    >
                                      <KeyRound className="w-3 h-3" />
                                      <span>Buat Kode Baru</span>
                                    </button>
                                  ) : null}
                                </>
                              ) : (
                                <div className="space-y-1">
                                  <div className="text-[11px] text-slate-400 italic">
                                    Belum cocok otomatis
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSearchQuery(req.fullName);
                                      setActiveSubTab('alumni');
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#058fd3] hover:underline"
                                  >
                                    <Search className="w-3 h-3" />
                                    <span>Cari di Data Alumni</span>
                                  </button>
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 space-y-1">
                              {isResolved ? (
                                <>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10.5px] font-bold">
                                    <CheckCheck className="w-3 h-3" />
                                    <span>Selesai</span>
                                  </span>
                                  {req.requestType === 'lupa_kode' && (
                                    <div className="text-[10px] font-semibold text-emerald-700">
                                      Kode sudah ditangani
                                    </div>
                                  )}
                                  {(req.resolvedBy || req.resolvedAt) && (
                                    <div className="text-[10px] text-slate-500 leading-tight space-y-0.5 pt-0.5">
                                      {req.resolvedBy ? <div>Oleh: {req.resolvedBy}</div> : null}
                                      {req.resolvedAt ? (
                                        <div className="text-slate-400">
                                          {formatShortDateTime(req.resolvedAt)}
                                        </div>
                                      ) : null}
                                    </div>
                                  )}
                                </>
                              ) : isCodeSent ? (
                                <>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 text-white px-2.5 py-0.5 text-[10.5px] font-bold">
                                    <CheckCheck className="w-3 h-3" />
                                    <span>Kode Terkirim</span>
                                  </span>
                                  {(req.resolvedBy || req.resolvedAt) && (
                                    <div className="text-[10px] text-slate-500 leading-tight space-y-0.5 pt-0.5">
                                      {req.resolvedBy ? <div>Oleh: {req.resolvedBy}</div> : null}
                                      {req.resolvedAt ? (
                                        <div className="text-slate-400">
                                          {formatShortDateTime(req.resolvedAt)}
                                        </div>
                                      ) : null}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300 px-2.5 py-0.5 text-[10.5px] font-bold">
                                  <Clock className="w-3 h-3" />
                                  <span>Belum Ditangani</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex flex-wrap items-center justify-end gap-1.5">
                                {waSendCodeUrl && (
                                  <a
                                    href={waSendCodeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => {
                                      if (isOpen && liveCode) {
                                        void handleSetHelpStatus(req, 'code_sent', { silent: true });
                                        showNotice(
                                          `Status ${req.fullName} otomatis diubah ke Kode Terkirim.`
                                        );
                                      }
                                    }}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                                      isResolved
                                        ? 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                                        : isCodeSent
                                          ? 'border border-sky-200 bg-white hover:bg-sky-50 text-sky-700'
                                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    }`}
                                    title={
                                      isResolved || isCodeSent
                                        ? 'Kirim ulang pesan WhatsApp ke alumni'
                                        : liveCode
                                          ? 'Buka WhatsApp dengan pesan kode pembaruan siap kirim (otomatis menandai Kode Terkirim)'
                                          : 'Balas alumni lewat WhatsApp'
                                    }
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    <span>
                                      {isResolved || isCodeSent
                                        ? 'Kirim Ulang WA'
                                        : liveCode
                                          ? 'Kirim Kode WA'
                                          : 'Balas WA'}
                                    </span>
                                  </a>
                                )}
                                {!isResolved ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleSetHelpStatus(req, 'resolved')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Tandai Selesai</span>
                                  </button>
                                ) : null}
                                {!isOpen ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleSetHelpStatus(req, 'open')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-50"
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>Buka Lagi</span>
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeleteHelp(req)}
                                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-red-600 p-1.5"
                                  title="Hapus permintaan"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        ) : (
          <>
        {counts.pending > 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs text-emerald-950">
              <CheckCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                Ada <strong>{counts.pending}</strong> data alumni menunggu verifikasi.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {filteredPendingIds.length > 0 && filteredPendingIds.length < counts.pending && (
                <button
                  type="button"
                  disabled={bulkBusy || busyId !== null}
                  onClick={() =>
                    void handleBulkVerifyIds(filteredPendingIds, 'data menunggu sesuai filter saat ini')
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-white hover:bg-emerald-50 text-emerald-700 px-3 py-1.5 text-xs font-bold transition disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verif {filteredPendingIds.length} Sesuai Filter</span>
                </button>
              )}
              <button
                type="button"
                disabled={bulkBusy || busyId !== null}
                onClick={() => void handleBulkVerifyAllPending()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-bold shadow-xs transition disabled:opacity-50"
              >
                {bulkBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="w-3.5 h-3.5" />
                )}
                <span>
                  {bulkBusy ? 'Memverifikasi...' : `Verif Cepat Semua (${counts.pending})`}
                </span>
              </button>
            </div>
          </div>
        )}

        {selectedIds.length > 0 && (
          <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#16163f]">
              {selectedIds.length} data alumni dipilih
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkBusy || busyId !== null || selectedUnverifiedIds.length === 0}
                onClick={() =>
                  void handleBulkVerifyIds(selectedUnverifiedIds, 'data alumni yang dipilih')
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold transition disabled:opacity-50"
              >
                {bulkBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Verif Terpilih ({selectedUnverifiedIds.length})</span>
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setSelectedIds([])}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal Pilih</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, kode pembaruan (DOSMAN-...), kampus/instansi, WA, email, atau kota..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm"
            />
          </div>
          <select
            value={modFilter}
            onChange={(e) =>
              setModFilter(e.target.value as 'semua' | 'duplicates' | TracerModerationStatus)
            }
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="semua">Semua Status Moderasi</option>
            <option value="pending">Menunggu Verifikasi</option>
            <option value="verified">Terverifikasi</option>
            <option value="rejected">Ditolak</option>
            <option value="duplicates">Potensi Ganda ({counts.duplicates ?? 0})</option>
          </select>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="">Semua Tahun Lulus</option>
            {availableYears.map((y) => (
              <option key={y} value={String(y)}>
                Lulusan {y}
              </option>
            ))}
          </select>
          <select
            value={activityFilter}
            onChange={(e) => setActivityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="semua">Semua Aktivitas</option>
            {ALUMNI_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.shortLabel}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Memuat data tracer study...</span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Belum ada data tracer study yang cocok dengan filter saat ini.
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>
                Menampilkan <strong className="text-slate-700">{filteredItems.length}</strong> dari{' '}
                <strong className="text-slate-700">{items.length}</strong> data alumni
              </span>
              <span className="hidden sm:inline">
                Kode Pembaruan hanya tampil untuk Admin Sekolah / BK
              </span>
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-3 px-3 w-9 text-center">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAllVisible}
                        disabled={bulkBusy}
                        aria-label="Pilih semua data yang tampil"
                        className="rounded border-slate-300 text-[#058fd3] focus:ring-[#058fd3] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3 w-10 text-center">#</th>
                    <th className="py-3 px-3 min-w-[200px]">Alumni &amp; Angkatan</th>
                    <th className="py-3 px-3 min-w-[210px]">Aktivitas &amp; Instansi</th>
                    <th className="py-3 px-3 min-w-[165px]">Kontak</th>
                    <th className="py-3 px-3 min-w-[210px]">Kode Pembaruan</th>
                    <th className="py-3 px-3 w-[135px]">Status</th>
                    <th className="py-3 px-3 w-[180px] text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredItems.map((item, idx) => {
                    const waUrl = toWhatsappUrl(item.phone);
                    const isBusy = busyId === item.id;
                    const isCopied = copiedCodeId === item.id;
                    const revealedCode = revealedCodes[item.id] || '';
                    const hasCode = Boolean(revealedCode || item.hasEditCode || item.editCode);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors align-top">
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedSet.has(item.id)}
                            onChange={() => toggleSelectOne(item.id)}
                            disabled={bulkBusy}
                            aria-label={`Pilih ${item.fullName}`}
                            className="rounded border-slate-300 text-[#058fd3] focus:ring-[#058fd3] cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 text-center text-slate-400 font-semibold">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <div className="font-bold text-sm text-[#16163f] leading-snug">
                            {item.fullName}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-700">
                              {item.alumniType === 'pindah'
                                ? `Angkatan ${item.graduationYear} (Pindah)`
                                : `Lulusan ${item.graduationYear}`}
                            </span>
                            {item.lastClass && (
                              <span className="text-[11px] text-slate-500">{item.lastClass}</span>
                            )}
                            {!item.showInDirectory && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                Privat
                              </span>
                            )}
                            {item.duplicateWarning && (
                              <button
                                type="button"
                                onClick={() => setCompareTarget(item)}
                                title={item.duplicateWarning.reasons.join('; ')}
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                                  item.duplicateWarning.severity === 'high'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                    : 'bg-orange-50 text-orange-800 border-orange-200 hover:bg-orange-100'
                                }`}
                              >
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>Bandingkan Ganda</span>
                              </button>
                            )}
                          </div>
                          {(item.testimonial || item.suggestion) && (
                            <div className="pt-1 text-[11px] text-slate-500 space-y-0.5 max-w-[260px]">
                              {item.testimonial && (
                                <div className="line-clamp-2 italic" title={item.testimonial}>
                                  “{item.testimonial}”
                                </div>
                              )}
                              {item.suggestion && (
                                <div className="line-clamp-1 text-slate-400" title={item.suggestion}>
                                  Saran: {item.suggestion}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 space-y-0.5">
                          <div className="font-bold text-[#015F91]">
                            {getStatusShortLabel(item.currentStatus)}
                          </div>
                          {item.institutionName && (
                            <div className="font-semibold text-slate-800">{item.institutionName}</div>
                          )}
                          {item.majorOrRole && (
                            <div className="text-[11px] text-slate-600">{item.majorOrRole}</div>
                          )}
                          {item.currentStatus === 'kuliah_bekerja' &&
                            (item.workInstitution || item.workRole) && (
                              <div className="text-[11px] font-semibold text-emerald-700">
                                Kerja: {item.workInstitution || '-'}
                                {item.workRole ? ` (${item.workRole})` : ''}
                              </div>
                            )}
                          {item.domicileCity && (
                            <div className="text-[11px] text-slate-400">
                              {item.domicileCity} ({item.domicileRegion})
                            </div>
                          )}
                          {item.educationHistory && item.educationHistory.length > 0 && (
                            <div className="pt-1 flex flex-wrap gap-1">
                              {item.educationHistory.map((edu, eIdx) => (
                                <span
                                  key={edu.id || eIdx}
                                  className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#015F91]"
                                  title={`${edu.level} - ${edu.institution}${edu.major ? ` (${edu.major})` : ''}`}
                                >
                                  <GraduationCap className="w-2.5 h-2.5 shrink-0" />
                                  <span>
                                    {getEducationShortLevel(edu.level)} · {edu.institution}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 space-y-1 text-[11px] text-slate-600">
                          {item.phone ? (
                            <div>
                              <span className="text-slate-400">WA: </span>
                              {waUrl ? (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-emerald-700 hover:underline"
                                >
                                  {item.phone}
                                </a>
                              ) : (
                                item.phone
                              )}
                            </div>
                          ) : (
                            <div className="text-slate-400">WA: —</div>
                          )}
                          {item.email && (
                            <div className="truncate max-w-[175px]" title={item.email}>
                              <span className="text-slate-400">Email: </span>
                              {item.email}
                            </div>
                          )}
                          {item.nisn && (
                            <div>
                              <span className="text-slate-400">NISN: </span>
                              {item.nisn}
                            </div>
                          )}
                          <div className="text-slate-400">Rating: {item.schoolRating}/5</div>
                        </td>
                        <td className="py-3 px-3">
                          {revealedCode ? (
                            <div className="space-y-1.5">
                              <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1 font-mono text-[11.5px] font-bold tracking-wide text-[#16163f]">
                                <KeyRound className="w-3 h-3 text-amber-700 shrink-0" />
                                <span>{revealedCode}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyEditCode(item.id, item.fullName, revealedCode)
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700"
                                >
                                  {isCopied ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => hideRevealedCode(item.id)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600"
                                  title="Sembunyikan kode"
                                >
                                  <EyeOff className="w-3 h-3" />
                                  <span>Sembunyi</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleRegenerateEditCode(item)}
                                  className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-800 disabled:opacity-50"
                                  title="Terbitkan kode baru (kode lama akan nonaktif)"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>Reset</span>
                                </button>
                              </div>
                            </div>
                          ) : hasCode ? (
                            <div className="space-y-1.5">
                              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-[11.5px] font-bold tracking-widest text-slate-600">
                                <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                                <span>••••••••••••</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openRevealModal({ id: item.id, fullName: item.fullName })
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2 py-1 text-[11px] font-bold text-[#015F91]"
                                  title="Masukkan password admin untuk melihat kode"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>View</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleRegenerateEditCode(item)}
                                  className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-800 disabled:opacity-50"
                                  title="Terbitkan kode baru (kode lama akan nonaktif)"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>Reset</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="text-[11px] text-slate-400 italic">
                                Belum tersimpan (data lama)
                              </div>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleRegenerateEditCode(item)}
                                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 disabled:opacity-50"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span>Buat Kode Baru</span>
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                              item.status === 'verified'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : item.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {item.status === 'verified'
                              ? 'Terverifikasi'
                              : item.status === 'rejected'
                                ? 'Ditolak'
                                : 'Menunggu'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {item.status !== 'verified' && (
                              <button
                                type="button"
                                disabled={isBusy || bulkBusy}
                                onClick={() => void handleModerate(item, 'verified')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 text-[11px] font-bold disabled:opacity-50"
                                title="Verifikasi data alumni"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Verif</span>
                              </button>
                            )}
                            {item.status !== 'rejected' && (
                              <button
                                type="button"
                                disabled={isBusy || bulkBusy}
                                onClick={() => void handleModerate(item, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2 py-1 text-[11px] font-bold disabled:opacity-50"
                                title="Tolak data alumni"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Tolak</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isBusy || bulkBusy}
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-2 py-1 text-[11px] font-semibold"
                              title="Edit data alumni"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || bulkBusy}
                              onClick={() => void handleDelete(item)}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-red-50 text-red-600 p-1.5"
                              title="Hapus permanen"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Card View */}
            <div className="lg:hidden space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    disabled={bulkBusy}
                    className="rounded border-slate-300 text-[#058fd3] focus:ring-[#058fd3]"
                  />
                  <span>Pilih Semua Tampil ({filteredItems.length})</span>
                </label>
              </div>
              {filteredItems.map((item) => {
                const waUrl = toWhatsappUrl(item.phone);
                const isBusy = busyId === item.id;
                const isCopied = copiedCodeId === item.id;
                const revealedCode = revealedCodes[item.id] || '';
                const hasCode = Boolean(revealedCode || item.hasEditCode || item.editCode);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedSet.has(item.id)}
                            onChange={() => toggleSelectOne(item.id)}
                            disabled={bulkBusy}
                            aria-label={`Pilih ${item.fullName}`}
                            className="rounded border-slate-300 text-[#058fd3] focus:ring-[#058fd3] cursor-pointer"
                          />
                          <h3 className="font-bold text-sm text-[#16163f]">{item.fullName}</h3>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                            {item.alumniType === 'pindah'
                              ? `Angkatan ${item.graduationYear} (Pindah)`
                              : `Lulusan ${item.graduationYear}`}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                              item.status === 'verified'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : item.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {item.status === 'verified'
                              ? 'Terverifikasi'
                              : item.status === 'rejected'
                                ? 'Ditolak'
                                : 'Menunggu'}
                          </span>
                          {item.duplicateWarning && (
                            <button
                              type="button"
                              onClick={() => setCompareTarget(item)}
                              title={item.duplicateWarning.reasons.join('; ')}
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                                item.duplicateWarning.severity === 'high'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-orange-50 text-orange-800 border-orange-200'
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>Bandingkan Ganda</span>
                            </button>
                          )}
                        </div>

                        <div className="text-xs text-slate-700 font-medium">
                          <span className="font-bold text-[#015F91]">
                            {getStatusShortLabel(item.currentStatus)}
                          </span>
                          {item.institutionName ? ` · ${item.institutionName}` : ''}
                          {item.majorOrRole ? ` (${item.majorOrRole})` : ''}
                          {item.currentStatus === 'kuliah_bekerja' && item.workInstitution
                            ? ` · Kerja: ${item.workInstitution}${item.workRole ? ` (${item.workRole})` : ''}`
                            : ''}
                          {item.domicileCity ? ` · ${item.domicileCity}` : ''}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                          {item.phone && (
                            <span>
                              WA:{' '}
                              {waUrl ? (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-emerald-700 hover:underline"
                                >
                                  {item.phone}
                                </a>
                              ) : (
                                item.phone
                              )}
                            </span>
                          )}
                          {item.email && <span>Email: {item.email}</span>}
                          {item.nisn && <span>NISN: {item.nisn}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Kode Pembaruan Box (Mobile) */}
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span className="font-semibold text-amber-900">Kode:</span>
                        {revealedCode ? (
                          <span className="font-mono font-bold text-[#16163f]">{revealedCode}</span>
                        ) : hasCode ? (
                          <span className="font-mono font-bold tracking-widest text-slate-600">
                            ••••••••••••
                          </span>
                        ) : (
                          <span className="italic text-slate-500">Belum tersimpan</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {revealedCode ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyEditCode(item.id, item.fullName, revealedCode)
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                            >
                              {isCopied ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => hideRevealedCode(item.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600"
                            >
                              <EyeOff className="w-3 h-3" />
                              <span>Sembunyi</span>
                            </button>
                          </>
                        ) : hasCode ? (
                          <button
                            type="button"
                            onClick={() =>
                              openRevealModal({ id: item.id, fullName: item.fullName })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-bold text-[#015F91]"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRegenerateEditCode(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-bold text-amber-900 disabled:opacity-50"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>{hasCode ? 'Reset' : 'Buat Kode'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {item.status !== 'verified' && (
                        <button
                          type="button"
                          disabled={isBusy || bulkBusy}
                          onClick={() => void handleModerate(item, 'verified')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verifikasi</span>
                        </button>
                      )}
                      {item.status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={isBusy || bulkBusy}
                          onClick={() => void handleModerate(item, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy || bulkBusy}
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || bulkBusy}
                        onClick={() => void handleDelete(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 hover:bg-red-50 text-red-600 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-base text-[#16163f]">
                {editingItem ? `Edit Data: ${editingItem.fullName}` : 'Tambah Data Alumni Manual'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-5 overflow-y-auto space-y-3.5 text-xs">
              {editingItem && (() => {
                const modalRevealedCode = revealedCodes[editingItem.id] || '';
                const modalHasCode = Boolean(
                  modalRevealedCode || editingItem.hasEditCode || editingItem.editCode
                );
                return (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900 uppercase tracking-wide">
                        <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                        <span>Kode Pembaruan Data Alumni</span>
                      </div>
                      {modalRevealedCode ? (
                        <div className="font-mono text-sm font-bold text-[#16163f]">
                          {modalRevealedCode}
                        </div>
                      ) : modalHasCode ? (
                        <div className="inline-flex items-center gap-1.5 font-mono text-sm font-bold tracking-widest text-slate-600">
                          <Lock className="w-3.5 h-3.5 text-slate-500" />
                          <span>••••••••••••</span>
                        </div>
                      ) : (
                        <div className="text-[11px] italic text-slate-500">
                          Kode belum tersimpan (data dibuat sebelum pembaruan sistem)
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {modalRevealedCode ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyEditCode(
                                editingItem.id,
                                editingItem.fullName,
                                modalRevealedCode
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Kode</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => hideRevealedCode(editingItem.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Sembunyikan</span>
                          </button>
                        </>
                      ) : modalHasCode ? (
                        <button
                          type="button"
                          onClick={() =>
                            openRevealModal({
                              id: editingItem.id,
                              fullName: editingItem.fullName,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2.5 py-1.5 text-[11px] font-bold text-[#015F91]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Kode</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busyId === editingItem.id}
                        onClick={() => void handleRegenerateEditCode(editingItem)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white hover:bg-amber-100 px-2.5 py-1.5 text-[11px] font-bold text-amber-900 disabled:opacity-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{modalHasCode ? 'Reset Kode' : 'Buat Kode Baru'}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
              {modalError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 font-semibold text-red-700">
                  {modalError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={fFullName}
                    onChange={(e) => setFFullName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Alumni</label>
                  <select
                    value={fAlumniType}
                    onChange={(e) => setFAlumniType(e.target.value as AlumniType)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="lulus">Lulusan SMAN 1 Gianyar</option>
                    <option value="pindah">Pernah Bersekolah / Pindah Keluar</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tahun Lulus *</label>
                  <select
                    value={fGraduationYear}
                    onChange={(e) => setFGraduationYear(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tahun Masuk</label>
                  <input
                    type="number"
                    value={fEntryYear}
                    onChange={(e) => setFEntryYear(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kelas Terakhir</label>
                  <input
                    type="text"
                    value={fLastClass}
                    onChange={(e) => setFLastClass(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. WhatsApp</label>
                  <input
                    type="text"
                    value={fPhone}
                    onChange={(e) => setFPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={fEmail}
                    onChange={(e) => setFEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NISN</label>
                  <input
                    type="text"
                    value={fNisn}
                    onChange={(e) => setFNisn(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Aktivitas Saat Ini</label>
                  <select
                    value={fCurrentStatus}
                    onChange={(e) => setFCurrentStatus(e.target.value as AlumniActivityStatus)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {ALUMNI_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kampus / Perusahaan / Usaha
                  </label>
                  <input
                    type="text"
                    value={fInstitutionName}
                    onChange={(e) => setFInstitutionName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Prodi / Jabatan</label>
                  <input
                    type="text"
                    value={fMajorOrRole}
                    onChange={(e) => setFMajorOrRole(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jenjang</label>
                  <select
                    value={fEducationLevel}
                    onChange={(e) => setFEducationLevel(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-</option>
                    {EDUCATION_LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jalur Masuk</label>
                  <select
                    value={fAdmissionPath}
                    onChange={(e) => setFAdmissionPath(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-</option>
                    {ADMISSION_PATH_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {fCurrentStatus === 'kuliah_bekerja' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Tempat Kerja (Perusahaan / Instansi)
                    </label>
                    <input
                      type="text"
                      value={fWorkInstitution}
                      onChange={(e) => setFWorkInstitution(e.target.value)}
                      placeholder="Nama perusahaan / instansi..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Jabatan / Posisi Kerja
                    </label>
                    <input
                      type="text"
                      value={fWorkRole}
                      onChange={(e) => setFWorkRole(e.target.value)}
                      placeholder="Jabatan / posisi..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bidang Pekerjaan</label>
                  <select
                    value={fWorkSector}
                    onChange={(e) => setFWorkSector(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-</option>
                    {WORK_SECTOR_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Wilayah</label>
                  <select
                    value={fDomicileRegion}
                    onChange={(e) => setFDomicileRegion(e.target.value as DomicileRegion)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {DOMICILE_REGION_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kota Domisili</label>
                  <input
                    type="text"
                    value={fDomicileCity}
                    onChange={(e) => setFDomicileCity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <AlumniEducationHistoryEditor
                compact
                items={fEducationHistory}
                onChange={setFEducationHistory}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Moderasi</label>
                  <select
                    value={fModStatus}
                    onChange={(e) => setFModStatus(e.target.value as TracerModerationStatus)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="verified">Terverifikasi</option>
                    <option value="pending">Menunggu Verifikasi</option>
                    <option value="rejected">Ditolak</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fShowInDirectory}
                      onChange={(e) => setFShowInDirectory(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Tampilkan di Direktori Alumni Publik</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingModal}
                  className="rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-bold px-5 py-2 disabled:opacity-60"
                >
                  {savingModal ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Verifikasi Password Admin untuk Melihat Kode */}
      {revealTarget && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!revealing) {
              setRevealTarget(null);
              setRevealPassword('');
              setRevealError('');
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#015F91]" />
                <h3 className="font-bold text-sm text-[#16163f]">
                  Verifikasi Password Admin
                </h3>
              </div>
              <button
                type="button"
                disabled={revealing}
                onClick={() => {
                  setRevealTarget(null);
                  setRevealPassword('');
                  setRevealError('');
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmReveal} className="p-5 space-y-3.5 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Untuk menjaga kerahasiaan data pribadi alumni, masukkan <strong>password akun Admin</strong> Anda
                untuk menampilkan kode pembaruan milik <strong>{revealTarget.fullName}</strong>:
              </p>

              {revealError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-semibold text-red-700">
                  {revealError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Password Admin *
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={revealPassword}
                  onChange={(e) => setRevealPassword(e.target.value)}
                  placeholder="Masukkan password akun yang sedang login"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#058fd3] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={revealing}
                  onClick={() => {
                    setRevealTarget(null);
                    setRevealPassword('');
                    setRevealError('');
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={revealing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-bold px-4 py-2 disabled:opacity-60"
                >
                  {revealing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>{revealing ? 'Memeriksa...' : 'Lihat Kode'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Bandingkan & Bersihkan Potensi Data Ganda */}
      {compareTarget && compareTarget.duplicateWarning && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCompareTarget(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-orange-50/70">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#16163f]">
                    Bandingkan &amp; Bersihkan Data Berpotensi Ganda
                  </h3>
                  <p className="text-xs text-orange-900 mt-0.5">
                    Indikasi: {compareTarget.duplicateWarning.reasons.join(' • ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCompareTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                compareTarget,
                ...items.filter((row) =>
                  compareTarget.duplicateWarning?.matchedIds.includes(row.id)
                ),
              ].map((entry, idx) => {
                const entryBusy = busyId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-4 space-y-2.5 ${
                      idx === 0
                        ? 'border-[#058fd3]/50 bg-sky-50/30'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <span className="font-bold text-sm text-[#16163f]">
                        #{entry.id} &bull; {entry.fullName}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold border ${
                          entry.status === 'verified'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : entry.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {entry.status === 'verified'
                          ? 'Terverifikasi'
                          : entry.status === 'rejected'
                            ? 'Ditolak'
                            : 'Menunggu'}
                      </span>
                    </div>

                    <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
                      <div>
                        <dt className="text-slate-400">Tahun Lulus</dt>
                        <dd className="font-semibold text-slate-800">
                          {entry.graduationYear} {entry.lastClass ? `(${entry.lastClass})` : ''}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">No. WhatsApp</dt>
                        <dd className="font-semibold text-slate-800">{entry.phone || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Email</dt>
                        <dd className="font-semibold text-slate-800 break-all">
                          {entry.email || '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">NISN</dt>
                        <dd className="font-semibold text-slate-800">{entry.nisn || '—'}</dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-slate-400">Aktivitas &amp; Kampus / Instansi</dt>
                        <dd className="font-semibold text-slate-800">
                          {getStatusShortLabel(entry.currentStatus)}
                          {entry.institutionName ? ` — ${entry.institutionName}` : ''}
                          {entry.majorOrRole ? ` (${entry.majorOrRole})` : ''}
                          {entry.workInstitution
                            ? ` | Kerja: ${entry.workInstitution}${entry.workRole ? ` (${entry.workRole})` : ''}`
                            : ''}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-slate-400">Tanggal Input</dt>
                        <dd className="text-slate-600">{formatShortDateTime(entry.createdAt)}</dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      {entry.status !== 'verified' && (
                        <button
                          type="button"
                          disabled={entryBusy}
                          onClick={async () => {
                            await handleModerate(entry, 'verified', { skipDuplicateConfirm: true });
                            setCompareTarget(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 font-bold disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verifikasi Ini</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={entryBusy}
                        onClick={async () => {
                          await handleDelete(entry);
                          setCompareTarget(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-3 py-1.5 font-bold disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Duplikat</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
