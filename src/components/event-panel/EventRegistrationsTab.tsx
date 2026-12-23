'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Download,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Trash2,
  Loader2,
  RefreshCw,
  X,
  Users,
  FileText,
  CreditCard,
  ExternalLink,
  Image as ImageIcon,
  ShieldX,
  IdCard,
  Receipt,
  MessageCircle,
  Send,
  Copy,
  User,
  GraduationCap,
  KeyRound,
  Lock,
  Printer,
} from 'lucide-react';
import { swalConfirm, swalError, swalToast, swalWarning } from '@/lib/swal';
import { toWhatsappUrl } from '@/lib/tracerStudy';
import type {
  BranchDTO,
  CertificateTemplateDTO,
  EventDetailDTO,
  RegistrationDTO,
} from '@/components/event-panel/types';

interface PreviewDocItem {
  key: string;
  label: string;
  shortLabel: string;
  url: string;
  kind: 'student_card' | 'payment' | 'photo' | 'attachment';
}

type WaTemplateKey = 'belum_bayar' | 'lengkapi_berkas' | 'terverifikasi' | 'sertifikat' | 'kustom';
type WaRecipientTarget = 'peserta' | 'guru';

const WA_TEMPLATES: Array<{ key: WaTemplateKey; label: string }> = [
  { key: 'belum_bayar', label: 'Belum Bayar' },
  { key: 'lengkapi_berkas', label: 'Lengkapi Berkas' },
  { key: 'terverifikasi', label: 'Terverifikasi' },
  { key: 'sertifikat', label: 'Info E-Sertifikat' },
  { key: 'kustom', label: 'Pesan Manual' },
];

export default function EventRegistrationsTab({
  event,
  branches,
  templates,
  isSupervisorMode = false,
  onCountChange,
}: {
  event: EventDetailDTO;
  branches: BranchDTO[];
  templates: CertificateTemplateDTO[];
  isSupervisorMode?: boolean;
  onCountChange: (count: number) => void;
}) {
  const [rows, setRows] = useState<RegistrationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [issuingAll, setIssuingAll] = useState(false);

  // Detail & edit modal
  const [selected, setSelected] = useState<RegistrationDTO | null>(null);
  const [editStatus, setEditStatus] = useState<'pending' | 'verified' | 'rejected'>('pending');
  const [editPayStatus, setEditPayStatus] = useState<
    'free' | 'unpaid' | 'pending' | 'verified' | 'rejected'
  >('free');
  const [editAward, setEditAward] = useState('Peserta');
  const [editBirthDate, setEditBirthDate] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editCertIssued, setEditCertIssued] = useState(false);
  const [editTplId, setEditTplId] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);

  // Modal pratinjau berkas (Kartu Pelajar, Bukti Bayar, Pas Foto, lampiran lain)
  const [docPreview, setDocPreview] = useState<{
    reg: RegistrationDTO;
    docs: PreviewDocItem[];
    activeKey: string;
  } | null>(null);

  // Modal kirim pesan WhatsApp (Peserta & Guru Pembina)
  const [waModal, setWaModal] = useState<{
    reg: RegistrationDTO;
    target: WaRecipientTarget;
    templateKey: WaTemplateKey;
    participantPhone: string;
    teacherName: string;
    teacherPhone: string;
    message: string;
  } | null>(null);

  // Modal cetak daftar hadir / absensi (PDF)
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [attBranchId, setAttBranchId] = useState('');
  const [attStatus, setAttStatus] = useState<'verified' | 'all' | 'pending'>('verified');
  const [attSortBy, setAttSortBy] = useState<'regNo' | 'name' | 'school'>('regNo');
  const [attTitle, setAttTitle] = useState('DAFTAR HADIR PESERTA LOMBA');
  const [attRoom, setAttRoom] = useState('');
  const [attIncludeMembers, setAttIncludeMembers] = useState(true);

  const openAttendanceModal = () => {
    setAttBranchId(branchFilter);
    setAttendanceModalOpen(true);
  };

  const handleOpenAttendancePdf = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (attBranchId) qs.set('branchId', attBranchId);
    qs.set('status', attStatus);
    qs.set('sortBy', attSortBy);
    if (attTitle.trim()) qs.set('title', attTitle.trim());
    if (attRoom.trim()) qs.set('room', attRoom.trim());
    qs.set('includeMembers', attIncludeMembers ? '1' : '0');
    window.open(
      `/api/event-panel/${event.slug}/registrations/attendance?${qs.toString()}`,
      '_blank',
      'noopener,noreferrer'
    );
    setAttendanceModalOpen(false);
  };

  const extractTeacherContact = useCallback(
    (r: RegistrationDTO): { name: string; phone: string } => {
      let name = '';
      let phone = '';

      for (const f of event.formSchema) {
        const raw = r.answers?.[f.id];
        const val = typeof raw === 'string' ? raw.trim() : '';
        if (!val) continue;
        const idLow = f.id.toLowerCase();
        const labelLow = f.label.toLowerCase();
        const isMentor =
          /pembina|pendamping|guru/.test(idLow) || /pembina|pendamping|guru/.test(labelLow);
        if (!isMentor) continue;
        const isPhone = /wa|whatsapp|hp|telp|telepon|nomor|no\./.test(idLow + ' ' + labelLow);
        if (isPhone && !phone) phone = val;
        else if (!isPhone && !name) name = val;
      }

      if (!phone && typeof r.answers?.wa_pembina === 'string') {
        phone = r.answers.wa_pembina.trim();
      }
      if (!name && typeof r.answers?.nama_pembina === 'string') {
        name = r.answers.nama_pembina.trim();
      }
      return { name, phone };
    },
    [event.formSchema]
  );

  const buildWaMessage = useCallback(
    (
      r: RegistrationDTO,
      target: WaRecipientTarget,
      templateKey: WaTemplateKey,
      teacherName: string
    ): string => {
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'https://sman1-gianyar.sch.id';
      const statusUrl = `${origin}/kegiatan/${encodeURIComponent(event.slug)}?tab=cek&nisn=${encodeURIComponent(r.nisn)}`;
      const greeting =
        target === 'guru'
          ? `Om Swastyastu / Selamat Pagi/Siang,\nYth. Bapak/Ibu Guru Pembina${teacherName ? ` (${teacherName})` : ''}${r.schoolName ? ` - ${r.schoolName}` : ''},`
          : `Om Swastyastu / Halo *${r.fullName}*,`;

      const identityBlock = [
        `• Nama Peserta : ${r.fullName}`,
        `• NISN : ${r.nisn}`,
        `• No. Peserta : ${r.registrationNo}`,
        `• Asal Sekolah : ${r.schoolName || '-'}`,
        `• Cabang Lomba : ${r.branch.name} (${r.branch.level})`,
        ...(r.teamName ? [`• Nama Tim : ${r.teamName}`] : []),
      ].join('\n');

      const bankLines: string[] = [];
      if (event.paymentConfig.bankName) bankLines.push(`Bank : ${event.paymentConfig.bankName}`);
      if (event.paymentConfig.accountNumber) {
        bankLines.push(`No. Rekening : ${event.paymentConfig.accountNumber}`);
      }
      if (event.paymentConfig.accountHolder) {
        bankLines.push(`Atas Nama : ${event.paymentConfig.accountHolder}`);
      }
      const bankBlock =
        bankLines.length > 0 ? `\n\n*Informasi Pembayaran:*\n${bankLines.join('\n')}` : '';

      const footer = `\n\nHormat kami,\n*Panitia ${event.name} ${event.year}*\nSMA Negeri 1 Gianyar`;

      if (templateKey === 'belum_bayar') {
        const feeText =
          r.branch.feeAmount > 0
            ? ` sebesar *Rp ${r.branch.feeAmount.toLocaleString('id-ID')}*`
            : '';
        const intro =
          target === 'guru'
            ? `Kami dari Panitia *${event.name} ${event.year}* SMA Negeri 1 Gianyar menginformasikan bahwa pendaftaran peserta binaan Bapak/Ibu berikut *belum menyelesaikan pembayaran / belum mengunggah bukti pembayaran*${feeText}:`
            : `Kami dari Panitia *${event.name} ${event.year}* SMA Negeri 1 Gianyar mengingatkan bahwa pendaftaran Anda *belum menyelesaikan pembayaran / belum mengunggah bukti pembayaran*${feeText}:`;
        return `${greeting}\n\n${intro}\n\n${identityBlock}${bankBlock}\n\nSilakan mengunggah bukti pembayaran melalui tautan Cek Status berikut agar Kartu Peserta dapat diunduh:\n${statusUrl}${footer}`;
      }

      if (templateKey === 'lengkapi_berkas') {
        const intro =
          target === 'guru'
            ? `Kami dari Panitia *${event.name} ${event.year}* SMA Negeri 1 Gianyar memohon bantuan Bapak/Ibu agar peserta binaan berikut segera melengkapi berkas pendaftaran (Kartu Pelajar / Pas Foto):`
            : `Kami dari Panitia *${event.name} ${event.year}* SMA Negeri 1 Gianyar menginformasikan bahwa berkas pendaftaran Anda (Kartu Pelajar / Pas Foto) masih perlu dilengkapi:`;
        return `${greeting}\n\n${intro}\n\n${identityBlock}\n\nSilakan hubungi panitia atau cek status pendaftaran di:\n${statusUrl}${footer}`;
      }

      if (templateKey === 'terverifikasi') {
        const scheduleInfo = [
          event.contactInfo.venue ? `• Lokasi : ${event.contactInfo.venue}` : '',
          event.contactInfo.eventDateText ? `• Jadwal : ${event.contactInfo.eventDateText}` : '',
        ]
          .filter(Boolean)
          .join('\n');
        const intro =
          target === 'guru'
            ? `Selamat! Pendaftaran peserta binaan Bapak/Ibu pada kegiatan *${event.name} ${event.year}* telah *TERVERIFIKASI*:`
            : `Selamat! Pendaftaran Anda pada kegiatan *${event.name} ${event.year}* telah *TERVERIFIKASI*:`;
        return `${greeting}\n\n${intro}\n\n${identityBlock}${scheduleInfo ? `\n\n*Informasi Pelaksanaan:*\n${scheduleInfo}` : ''}\n\nKartu Tanda Peserta & Bukti Pendaftaran (PDF) sudah dapat diunduh melalui:\n${statusUrl}${footer}`;
      }

      if (templateKey === 'sertifikat') {
        const intro =
          target === 'guru'
            ? `Kami informasikan bahwa *E-Sertifikat / Piagam Penghargaan* (${r.awardLabel || 'Peserta'}) untuk peserta binaan Bapak/Ibu pada kegiatan *${event.name} ${event.year}* sudah diterbitkan:`
            : `Selamat! *E-Sertifikat / Piagam Penghargaan* (${r.awardLabel || 'Peserta'}) Anda pada kegiatan *${event.name} ${event.year}* sudah diterbitkan:`;
        return `${greeting}\n\n${intro}\n\n${identityBlock}\n\nSilakan unduh Piagam Penghargaan PDF resmi melalui tautan berikut:\n${statusUrl}${footer}`;
      }

      return `${greeting}\n\nTerkait pendaftaran kegiatan *${event.name} ${event.year}* SMA Negeri 1 Gianyar:\n\n${identityBlock}\n\n[Tulis pesan Anda di sini]${footer}`;
    },
    [event]
  );

  const openWaModal = (r: RegistrationDTO, initialTarget: WaRecipientTarget = 'peserta') => {
    const teacher = extractTeacherContact(r);
    const hasAttachment = event.formSchema.some(
      (f) => f.type === 'file' && typeof r.answers?.[f.id] === 'string' && String(r.answers[f.id]).startsWith('/uploads/')
    );
    const hasRequiredFile = event.formSchema.some((f) => f.type === 'file' && f.required);

    // Pilih template awal paling relevan secara otomatis
    let defaultTpl: WaTemplateKey = 'kustom';
    if (r.branch.feeAmount > 0 && (r.paymentStatus === 'unpaid' || r.paymentStatus === 'rejected')) {
      defaultTpl = 'belum_bayar';
    } else if (r.certificateIssued) {
      defaultTpl = 'sertifikat';
    } else if (r.status === 'verified') {
      defaultTpl = 'terverifikasi';
    } else if (hasRequiredFile && !hasAttachment) {
      defaultTpl = 'lengkapi_berkas';
    } else if (r.branch.feeAmount > 0 && r.paymentStatus === 'pending') {
      defaultTpl = 'belum_bayar';
    }

    setWaModal({
      reg: r,
      target: initialTarget,
      templateKey: defaultTpl,
      participantPhone: r.phone || '',
      teacherName: teacher.name,
      teacherPhone: teacher.phone,
      message: buildWaMessage(r, initialTarget, defaultTpl, teacher.name),
    });
  };

  const handleSendWhatsApp = (sendTo: WaRecipientTarget) => {
    if (!waModal) return;
    const rawPhone = sendTo === 'guru' ? waModal.teacherPhone : waModal.participantPhone;
    const cleanText = waModal.message.trim();
    if (!cleanText) {
      swalWarning('Isi pesan tidak boleh kosong.', 'Pesan Kosong');
      return;
    }
    const baseWa = toWhatsappUrl(rawPhone);
    if (!baseWa) {
      swalWarning(
        sendTo === 'guru'
          ? 'Nomor WhatsApp Guru Pembina belum diisi atau tidak valid. Silakan ketik nomor WA Guru Pembina pada kolom di atas terlebih dahulu.'
          : 'Nomor WhatsApp Peserta belum diisi atau tidak valid. Silakan periksa nomor WA peserta.',
        'Nomor WhatsApp Tidak Valid'
      );
      return;
    }
    const fullUrl = `${baseWa}?text=${encodeURIComponent(cleanText)}`;
    window.open(fullUrl, '_blank', 'noopener,noreferrer');
    swalToast(
      sendTo === 'guru'
        ? 'Membuka WhatsApp untuk Guru Pembina'
        : `Membuka WhatsApp untuk ${waModal.reg.fullName}`
    );
  };

  const handleCopyWaMessage = async () => {
    if (!waModal?.message.trim()) return;
    try {
      await navigator.clipboard.writeText(waModal.message);
      swalToast('Teks pesan berhasil disalin');
    } catch {
      swalError('Gagal menyalin teks pesan.');
    }
  };

  const collectPreviewDocs = useCallback(
    (r: RegistrationDTO): PreviewDocItem[] => {
      const docs: PreviewDocItem[] = [];
      const seenKeys = new Set<string>();

      for (const f of event.formSchema) {
        if (f.type !== 'file') continue;
        const raw = r.answers[f.id];
        const url = typeof raw === 'string' ? raw.trim() : '';
        if (!url.startsWith('/uploads/')) continue;
        const isStudentCard =
          f.id.toLowerCase().includes('kartu') || /kartu|pelajar|siswa/i.test(f.label);
        docs.push({
          key: f.id,
          label: f.label,
          shortLabel: isStudentCard ? 'Kartu Siswa' : f.label.slice(0, 22),
          url,
          kind: isStudentCard ? 'student_card' : 'attachment',
        });
        seenKeys.add(f.id);
      }

      // Fallback bila ada file di answers (mis. kartu_pelajar) meski field sempat diubah
      for (const [k, raw] of Object.entries(r.answers || {})) {
        if (seenKeys.has(k)) continue;
        const url = typeof raw === 'string' ? raw.trim() : '';
        if (!url.startsWith('/uploads/')) continue;
        const isStudentCard = k.toLowerCase().includes('kartu');
        docs.push({
          key: k,
          label: isStudentCard ? 'Bukti Kartu Pelajar / Siswa' : k,
          shortLabel: isStudentCard ? 'Kartu Siswa' : k.slice(0, 22),
          url,
          kind: isStudentCard ? 'student_card' : 'attachment',
        });
      }

      if (r.paymentProofUrl) {
        docs.push({
          key: '__payment__',
          label: 'Bukti Transfer Pembayaran',
          shortLabel: 'Bukti Bayar',
          url: r.paymentProofUrl,
          kind: 'payment',
        });
      }

      if (r.photoUrl) {
        docs.push({
          key: '__photo__',
          label: 'Pas Foto Peserta',
          shortLabel: 'Pas Foto',
          url: r.photoUrl,
          kind: 'photo',
        });
      }

      return docs;
    },
    [event.formSchema]
  );

  const openDocPreview = (r: RegistrationDTO, preferredKey?: string) => {
    const docs = collectPreviewDocs(r);
    if (docs.length === 0) return;
    const matched = preferredKey ? docs.find((d) => d.key === preferredKey) : undefined;
    setDocPreview({
      reg: r,
      docs,
      activeKey: matched ? matched.key : docs[0].key,
    });
  };

  useEffect(() => {
    if (!docPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDocPreview(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docPreview]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (branchFilter) qs.set('branchId', branchFilter);
      if (statusFilter) qs.set('status', statusFilter);
      if (search.trim()) qs.set('q', search.trim());
      const res = await fetch(
        `/api/event-panel/${event.slug}/registrations?${qs.toString()}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat pendaftar');
      const list: RegistrationDTO[] = data.registrations || [];
      setRows(list);
      if (!branchFilter && !statusFilter && !search.trim()) {
        onCountChange(list.length);
      }
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal memuat pendaftar');
    } finally {
      setLoading(false);
    }
  }, [event.slug, branchFilter, statusFilter, search, onCountChange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openDetail = (r: RegistrationDTO) => {
    setSelected(r);
    setEditStatus(r.status);
    setEditPayStatus(r.paymentStatus);
    setEditAward(r.awardLabel || 'Peserta');
    setEditBirthDate(r.birthDate || '');
    setEditNote(r.reviewNote || '');
    setEditCertIssued(r.certificateIssued);
    setEditTplId(r.certificateTemplateId ? String(r.certificateTemplateId) : '');
  };

  const handleSaveDetail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    if (selected.status === 'verified' && editStatus !== 'verified') {
      const ok = await swalConfirm({
        title: `Ubah status verifikasi "${selected.fullName}"?`,
        text:
          editStatus === 'pending'
            ? 'Status pendaftaran akan dikembalikan ke Menunggu Verifikasi (Pending).'
            : 'Status pendaftaran akan diubah menjadi Ditolak.',
        icon: 'warning',
        variant: 'warning',
        confirmText: 'Ya, Ubah Status',
      });
      if (!ok) return;
    } else if (selected.status !== 'rejected' && editStatus === 'rejected') {
      const ok = await swalConfirm({
        title: `Tolak pendaftaran "${selected.fullName}"?`,
        text: 'Peserta akan melihat status Ditolak beserta catatan panitia saat memeriksa NISN.',
        icon: 'warning',
        variant: 'danger',
        confirmText: 'Ya, Tolak Pendaftaran',
      });
      if (!ok) return;
    }

    setSavingDetail(true);
    try {
      const res = await fetch(
        `/api/event-panel/${event.slug}/registrations/${selected.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: editStatus,
            paymentStatus: editPayStatus,
            awardLabel: editAward,
            birthDate: editBirthDate || undefined,
            reviewNote: editNote,
            certificateIssued: editCertIssued,
            certificateTemplateId: editTplId ? Number(editTplId) : null,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan perubahan');
      swalToast('Data peserta berhasil diperbarui');
      setSelected(null);
      await loadData();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menyimpan');
    } finally {
      setSavingDetail(false);
    }
  };

  const handleCancelVerification = async (r: RegistrationDTO) => {
    const resetPayment = r.branch.feeAmount > 0 && r.paymentStatus === 'verified';
    const ok = await swalConfirm({
      title: `Batalkan verifikasi "${r.fullName}"?`,
      text: resetPayment
        ? 'Status pendaftaran akan dikembalikan ke Menunggu Verifikasi (Pending) dan status pembayaran dikembalikan ke Menunggu Cek Bukti.'
        : 'Status pendaftaran akan dikembalikan ke Menunggu Verifikasi (Pending). Anda dapat memverifikasi ulang kapan saja.',
      icon: 'warning',
      variant: 'warning',
      confirmText: 'Ya, Batalkan Verifikasi',
      cancelText: 'Tidak',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/registrations/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'pending',
          ...(resetPayment
            ? { paymentStatus: r.paymentProofUrl ? 'pending' : 'unpaid' }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membatalkan verifikasi');
      swalToast('Verifikasi peserta berhasil dibatalkan', 'info');
      if (selected?.id === r.id) {
        setSelected(null);
      }
      await loadData();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal membatalkan verifikasi');
    }
  };

  const handleDelete = async (r: RegistrationDTO) => {
    const ok = await swalConfirm({
      title: `Hapus data peserta "${r.fullName}" (${r.nisn})?`,
      text: 'Data pendaftaran beserta anggota timnya akan dihapus permanen.',
      variant: 'danger',
      confirmText: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/registrations/${r.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus pendaftar');
      swalToast('Pendaftar dihapus');
      await loadData();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menghapus');
    }
  };

  const handleIssueAllVerified = async () => {
    const ok = await swalConfirm({
      title: 'Terbitkan E-Sertifikat untuk semua peserta terverifikasi?',
      text: 'Nomor sertifikat dan kode verifikasi QR akan otomatis dibuatkan untuk seluruh peserta (termasuk setiap anggota tim) yang berstatus Terverifikasi.',
      variant: 'success',
      confirmText: 'Ya, Terbitkan',
    });
    if (!ok) return;
    setIssuingAll(true);
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'issue_all_verified' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menerbitkan sertifikat');
      swalToast(
        `Sertifikat terbit: ${data.issuedRegistrations} peserta utama + ${data.issuedMembers} anggota tim`
      );
      await loadData();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menerbitkan sertifikat');
    } finally {
      setIssuingAll(false);
    }
  };

  const verifiedCount = rows.filter((r) => r.status === 'verified').length;
  const pendingCount = rows.filter((r) => r.status === 'pending').length;
  const certCount = rows.filter((r) => r.certificateIssued).length;

  return (
    <div className="space-y-5">
      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-semibold">Total Pendaftar</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{rows.length}</div>
        </div>
        <div className="rounded-2xl bg-white border border-amber-200 p-4">
          <div className="text-xs text-amber-700 font-semibold">Menunggu Verifikasi</div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{pendingCount}</div>
        </div>
        <div className="rounded-2xl bg-white border border-emerald-200 p-4">
          <div className="text-xs text-emerald-700 font-semibold">Terverifikasi</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{verifiedCount}</div>
        </div>
        <div className="rounded-2xl bg-white border border-sky-200 p-4">
          <div className="text-xs text-brand-blue font-semibold">Sertifikat Terbit</div>
          <div className="text-2xl font-extrabold text-brand-blue mt-1">{certCount}</div>
        </div>
      </div>

      {/* Filter & Aksi Massal */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari NISN, nama, sekolah, tim, no peserta..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm"
            />
          </div>
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="">Semua Cabang</option>
            {branches.map((b) => (
              <option key={b.id} value={String(b.id)}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="">Semua Status</option>
            <option value="pending">Pending</option>
            <option value="verified">Terverifikasi</option>
            <option value="rejected">Ditolak</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Segarkan
          </button>
          <button
            type="button"
            disabled={issuingAll || verifiedCount === 0}
            onClick={handleIssueAllVerified}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold disabled:opacity-50"
          >
            {issuingAll ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Award className="w-3.5 h-3.5" />
            )}
            Terbitkan Sertifikat Massal
          </button>
          <button
            type="button"
            onClick={openAttendanceModal}
            title="Cetak Daftar Hadir / Absensi Peserta resmi ber-Kop SMAN 1 Gianyar (PDF)"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-night hover:bg-brand-blue-dark text-white text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak Absensi (PDF)
          </button>
          <a
            href={`/api/event-panel/${event.slug}/registrations/export-moodle${branchFilter ? `?branchId=${encodeURIComponent(branchFilter)}` : ''}`}
            title="Unduh CSV akun peserta Terverifikasi siap upload ke Moodle lengkap dengan Cohort per cabang lomba"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
          >
            <KeyRound className="w-3.5 h-3.5" /> Export Akun Moodle (CSV)
          </a>
          <a
            href={`/api/event-panel/${event.slug}/registrations/export`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </a>
        </div>
      </div>

      {/* Tabel Peserta */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-brand-blue" />
            Memuat data pendaftar...
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Belum ada peserta yang terdaftar sesuai filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Peserta &amp; NISN</th>
                  <th className="px-4 py-3">Cabang Lomba</th>
                  <th className="px-4 py-3">Sekolah</th>
                  <th className="px-4 py-3 text-center">Berkas</th>
                  <th className="px-4 py-3 text-center">Pembayaran</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3">Predikat &amp; Sertifikat</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const rowDocs = collectPreviewDocs(r);
                  const attachmentDocs = rowDocs.filter(
                    (d) => d.kind === 'student_card' || d.kind === 'attachment'
                  );
                  return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {r.photoUrl ? (
                          <button
                            type="button"
                            onClick={() => openDocPreview(r, '__photo__')}
                            title="Klik untuk memperbesar pas foto"
                            className="shrink-0 rounded-lg overflow-hidden border border-slate-200 hover:ring-2 hover:ring-brand-blue transition"
                          >
                            <img
                              src={r.photoUrl}
                              alt={r.fullName}
                              className="w-10 h-12 object-cover block"
                            />
                          </button>
                        ) : (
                          <div className="w-10 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0">
                            FOTO
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">{r.fullName}</div>
                          <div className="text-xs font-mono text-brand-blue whitespace-nowrap">
                            NISN: {r.nisn}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono whitespace-nowrap">
                            {r.registrationNo}
                          </div>
                          {r.teamName && (
                            <div className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                              <Users className="w-3 h-3" /> Tim: {r.teamName} (+{r.members.length}{' '}
                              anggota)
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{r.branch.name}</div>
                      <div className="text-xs text-slate-500">
                        {r.branch.code} • {r.branch.level}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{r.schoolName || '-'}</div>
                      <div className="text-xs text-slate-500">{r.gradeLevel || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {attachmentDocs.length > 0 ? (
                        <div className="flex flex-col items-center gap-1">
                          {attachmentDocs.map((doc) => (
                            <button
                              key={doc.key}
                              type="button"
                              onClick={() => openDocPreview(r, doc.key)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-brand-blue-dark text-[11px] font-bold transition whitespace-nowrap"
                              title={`Klik untuk melihat ${doc.label}`}
                            >
                              {doc.kind === 'student_card' ? (
                                <IdCard className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <FileText className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{doc.shortLabel}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-400">
                          Belum Ada
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {r.branch.feeAmount <= 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                          Gratis
                        </span>
                      ) : (
                        <div className="flex flex-col items-center gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                              r.paymentStatus === 'verified'
                                ? 'bg-emerald-100 text-emerald-800'
                                : r.paymentStatus === 'rejected'
                                  ? 'bg-rose-100 text-rose-800'
                                  : r.paymentStatus === 'unpaid'
                                    ? 'bg-slate-200 text-slate-700'
                                    : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {r.paymentStatus === 'verified'
                              ? 'Lunas'
                              : r.paymentStatus === 'rejected'
                                ? 'Ditolak'
                                : r.paymentStatus === 'unpaid'
                                  ? 'Belum Bayar'
                                  : 'Cek Bukti'}
                          </span>
                          {r.paymentProofUrl && (
                            <button
                              type="button"
                              onClick={() => openDocPreview(r, '__payment__')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-bold transition whitespace-nowrap"
                              title="Klik untuk melihat bukti pembayaran"
                            >
                              <Receipt className="w-3.5 h-3.5 shrink-0" />
                              <span>Bukti Bayar</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {r.status === 'verified' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" /> Terverifikasi
                        </span>
                      ) : r.status === 'rejected' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                          <XCircle className="w-3 h-3" /> Ditolak
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1 font-bold text-xs text-slate-800">
                        <span>{r.awardLabel}</span>
                        {r.branch.winnersLocked &&
                          r.awardLabel.trim().toLowerCase() !== 'peserta' && (
                            <span
                              title="Perolehan juara cabang ini telah dikunci"
                              className="inline-flex items-center text-amber-700"
                            >
                              <Lock className="w-3 h-3" />
                            </span>
                          )}
                      </div>
                      <div>
                        {r.certificateIssued ? (
                          <a
                            href={`/api/event-panel/${event.slug}/registrations/${r.id}/certificate`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue hover:underline mt-0.5"
                          >
                            <Award className="w-3.5 h-3.5" /> Unduh PDF
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">Belum terbit</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {(() => {
                        const isLockedWinner =
                          Boolean(r.branch.winnersLocked) &&
                          r.awardLabel.trim().toLowerCase() !== 'peserta' &&
                          !isSupervisorMode;
                        return (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openWaModal(r, 'peserta')}
                          title="Kirim Pesan WhatsApp ke Peserta / Guru Pembina"
                          aria-label="Kirim Pesan WhatsApp"
                          className="p-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        {r.status === 'verified' && !isLockedWinner && (
                          <button
                            type="button"
                            onClick={() => handleCancelVerification(r)}
                            title="Batalkan Verifikasi (Kembalikan ke Pending)"
                            aria-label="Batalkan Verifikasi"
                            className="p-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 transition"
                          >
                            <ShieldX className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openDetail(r)}
                          title="Detail, Verifikasi, Nilai Juara & Sertifikat"
                          aria-label="Detail Peserta"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {!isLockedWinner ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            title="Hapus Peserta"
                            aria-label="Hapus Peserta"
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span
                            title="Pemenang pada cabang terkunci tidak dapat dihapus oleh Admin Kegiatan"
                            className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 inline-flex items-center justify-center"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                        );
                      })()}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail & Verifikasi Peserta */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-brand-night text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-mono text-brand-gold-light">
                  {selected.registrationNo} • NISN {selected.nisn}
                </p>
                <h3 className="text-lg font-bold">{selected.fullName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveDetail}
              className="p-6 space-y-5 max-h-[80vh] overflow-y-auto"
            >
              {/* Foto + Info Dasar + Bukti Transfer */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 border border-slate-200 p-3">
                  {selected.photoUrl ? (
                    <button
                      type="button"
                      onClick={() => openDocPreview(selected, '__photo__')}
                      title="Klik untuk perbesar pas foto"
                      className="rounded-lg overflow-hidden border hover:ring-2 hover:ring-brand-blue transition"
                    >
                      <img
                        src={selected.photoUrl}
                        alt={selected.fullName}
                        className="w-28 h-36 object-cover block"
                      />
                    </button>
                  ) : (
                    <div className="text-xs text-slate-400">Tanpa Pas Foto</div>
                  )}
                </div>
                <div className="sm:col-span-2 space-y-1.5 text-sm">
                  <div>
                    <span className="text-slate-500">Cabang:</span>{' '}
                    <strong>{selected.branch.name}</strong> ({selected.branch.level})
                  </div>
                  {selected.teamName && (
                    <div>
                      <span className="text-slate-500">Nama Tim:</span>{' '}
                      <strong>{selected.teamName}</strong>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-500">Sekolah:</span>{' '}
                    <strong>{selected.schoolName || '-'}</strong> ({selected.gradeLevel || '-'})
                  </div>
                  <div>
                    <span className="text-slate-500">Tanggal Lahir:</span>{' '}
                    <strong className="font-mono">{selected.birthDate || 'Belum diisi'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Kontak:</span> {selected.phone || '-'} /{' '}
                    {selected.email || '-'}
                  </div>
                  {selected.paymentProofUrl && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => openDocPreview(selected, '__payment__')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Lihat Bukti Transfer Pembayaran
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Akun CBT / Moodle Peserta (otomatis terbit saat terverifikasi) */}
              {selected.status === 'verified' && selected.moodleUsername && (
                <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-indigo-600" /> Akun CBT Moodle / EXAM
                      DOSMAN (Tercetak di Kartu Peserta)
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `Username: ${selected.moodleUsername}\nPassword: ${selected.moodlePassword}\nCohort: ${selected.moodleCohort}`
                        );
                        swalToast('Kredensial Moodle disalin');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
                    >
                      <Copy className="w-3 h-3" /> Salin Akun
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-white rounded-lg p-2.5 border border-indigo-100">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">
                        Username Moodle
                      </div>
                      <div className="font-mono font-bold text-slate-900 mt-0.5 break-all">
                        {selected.moodleUsername}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-indigo-100">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">
                        Password Moodle
                      </div>
                      <div className="font-mono font-bold text-emerald-700 mt-0.5">
                        {selected.moodlePassword}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-indigo-100">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">
                        Cohort Kategori
                      </div>
                      <div className="font-mono font-bold text-indigo-800 mt-0.5 break-all">
                        {selected.moodleCohort || '-'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Anggota Tim */}
              {selected.members.length > 0 && (
                <div className="rounded-xl bg-indigo-50/60 border border-indigo-200 p-4 space-y-2">
                  <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                    <Users className="w-4 h-4" /> Anggota Tim ({selected.members.length} anggota
                    tambahan)
                  </div>
                  <div className="space-y-1.5">
                    {selected.members.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 bg-white rounded-lg px-3 py-2 text-xs border border-indigo-100"
                      >
                        <div>
                          <strong>{m.fullName}</strong> • NISN{' '}
                          <span className="font-mono">{m.nisn}</span> ({m.gradeLevel || '-'})
                        </div>
                        {m.certificateIssued && (
                          <a
                            href={`/api/event-panel/${event.slug}/registrations/${selected.id}/certificate?memberId=${m.id}`}
                            className="font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
                          >
                            <Award className="w-3.5 h-3.5" /> Sertifikat PDF
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Jawaban Form Kustom */}
              {event.formSchema.filter((f) => f.type !== 'section').length > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Jawaban Form Kustom
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {event.formSchema
                      .filter((f) => f.type !== 'section')
                      .map((f) => {
                        const val = selected.answers[f.id];
                        const str = Array.isArray(val) ? val.join(', ') : String(val || '-');
                        return (
                          <div key={f.id} className="bg-white rounded-lg p-2.5 border border-slate-200">
                            <div className="text-slate-500 font-semibold">{f.label}</div>
                            {f.type === 'file' && str.startsWith('/uploads/') ? (
                              <button
                                type="button"
                                onClick={() => openDocPreview(selected, f.id)}
                                className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-brand-blue-dark font-bold"
                              >
                                <Eye className="w-3.5 h-3.5" /> Lihat Berkas (Modal)
                              </button>
                            ) : (
                              <div className="text-slate-900 font-medium mt-0.5 break-words">
                                {str}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Kontrol Verifikasi, Predikat & Sertifikat */}
              {(() => {
                const branchWinnersLockedForNonSuper =
                  Boolean(selected.branch.winnersLocked) && !isSupervisorMode;
                const isLockedWinnerDetail =
                  branchWinnersLockedForNonSuper &&
                  selected.awardLabel.trim().toLowerCase() !== 'peserta';
                return (
              <>
              {branchWinnersLockedForNonSuper && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    Perolehan juara pada cabang <strong>{selected.branch.name}</strong> telah dikunci.
                    Predikat juara{isLockedWinnerDetail ? ', status verifikasi, dan piagam pemenang' : ''} hanya dapat diubah oleh{' '}
                    <strong>Super Admin Web</strong>.
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Verifikasi Pendaftaran
                  </label>
                  <select
                    value={editStatus}
                    disabled={isLockedWinnerDetail}
                    onChange={(e) =>
                      setEditStatus(e.target.value as 'pending' | 'verified' | 'rejected')
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    <option value="pending">Pending (Menunggu)</option>
                    <option value="verified">Terverifikasi</option>
                    <option value="rejected">Ditolak</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Pembayaran
                  </label>
                  <select
                    value={editPayStatus}
                    onChange={(e) =>
                      setEditPayStatus(
                        e.target.value as 'free' | 'unpaid' | 'pending' | 'verified' | 'rejected'
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="free">Gratis</option>
                    <option value="unpaid">Belum Bayar / Belum Upload Bukti</option>
                    <option value="pending">Menunggu Cek Bukti</option>
                    <option value="verified">Lunas / Terverifikasi</option>
                    <option value="rejected">Bukti Ditolak</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <span>Predikat / Gelar di Sertifikat</span>
                    {branchWinnersLockedForNonSuper && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                        <Lock className="w-2.5 h-2.5" /> Terkunci
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={editAward}
                    disabled={branchWinnersLockedForNonSuper}
                    onChange={(e) => setEditAward(e.target.value)}
                    placeholder="Peserta / Finalis / Juara I / Juara II / Juara III"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Lahir Peserta (Verifikasi Cek Status)
                  </label>
                  <input
                    type="date"
                    value={editBirthDate}
                    onChange={(e) => setEditBirthDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Template Sertifikat
                  </label>
                  <select
                    value={editTplId}
                    disabled={isLockedWinnerDetail}
                    onChange={(e) => setEditTplId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    <option value="">Template Default Kegiatan</option>
                    {templates.map((t) => (
                      <option key={t.id} value={String(t.id)}>
                        {t.name} ({t.targetType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Panitia (Tampil saat peserta cek status via NISN)
                </label>
                <textarea
                  rows={2}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Contoh: Berkas lengkap, hadir 30 menit sebelum lomba / Bukti transfer buram."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label
                className={`flex items-center gap-2.5 p-3 rounded-xl bg-sky-50 border border-sky-200 ${
                  isLockedWinnerDetail ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={editCertIssued}
                  disabled={isLockedWinnerDetail}
                  onChange={(e) => setEditCertIssued(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="text-xs font-bold text-sky-950">
                  Terbitkan E-Sertifikat untuk peserta ini (dan seluruh anggota timnya)
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingDetail}
                    onClick={() => openWaModal(selected, 'peserta')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs sm:text-sm font-bold whitespace-nowrap disabled:opacity-60"
                  >
                    <MessageCircle className="w-4 h-4" /> Kirim WA
                  </button>
                  {selected.status === 'verified' && !isLockedWinnerDetail && (
                    <button
                      type="button"
                      disabled={savingDetail}
                      onClick={() => handleCancelVerification(selected)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs sm:text-sm font-bold whitespace-nowrap disabled:opacity-60"
                    >
                      <ShieldX className="w-4 h-4" /> Batalkan Verifikasi
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={savingDetail}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-sm font-bold disabled:opacity-60"
                  >
                    {savingDetail && <Loader2 className="w-4 h-4 animate-spin" />}
                    Simpan Perubahan
                  </button>
                </div>
              </div>
              </>
                );
              })()}
            </form>
          </div>
        </div>
      )}

      {/* Modal Pratinjau Berkas (Kartu Pelajar, Bukti Pembayaran, Pas Foto) */}
      {docPreview && (() => {
        const activeDoc =
          docPreview.docs.find((d) => d.key === docPreview.activeKey) || docPreview.docs[0];
        if (!activeDoc) return null;
        const isPdf = activeDoc.url.toLowerCase().split('?')[0].endsWith('.pdf');
        return (
          <div
            className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
            onClick={() => setDocPreview(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-brand-night text-white px-5 py-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-brand-gold-light">
                    <span>{docPreview.reg.registrationNo}</span>
                    <span>•</span>
                    <span>NISN {docPreview.reg.nisn}</span>
                    {activeDoc.kind === 'payment' && docPreview.reg.branch.feeAmount > 0 && (
                      <>
                        <span>•</span>
                        <span>
                          Biaya Rp {docPreview.reg.branch.feeAmount.toLocaleString('id-ID')}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold truncate mt-0.5">
                    {activeDoc.label} — {docPreview.reg.fullName}
                  </h3>
                  <p className="text-xs text-slate-300 truncate">
                    {docPreview.reg.branch.name} ({docPreview.reg.branch.level}) •{' '}
                    {docPreview.reg.schoolName || '-'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDocPreview(null)}
                  aria-label="Tutup pratinjau berkas"
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tab Switcher antar berkas peserta */}
              {docPreview.docs.length > 1 && (
                <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
                  {docPreview.docs.map((doc) => {
                    const isActive = doc.key === activeDoc.key;
                    return (
                      <button
                        key={doc.key}
                        type="button"
                        onClick={() =>
                          setDocPreview((prev) =>
                            prev ? { ...prev, activeKey: doc.key } : null
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                          isActive
                            ? 'bg-brand-night text-white border-brand-night shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-brand-blue'
                        }`}
                      >
                        {doc.kind === 'payment' ? (
                          <Receipt className="w-3.5 h-3.5" />
                        ) : doc.kind === 'student_card' ? (
                          <IdCard className="w-3.5 h-3.5" />
                        ) : doc.kind === 'photo' ? (
                          <ImageIcon className="w-3.5 h-3.5" />
                        ) : (
                          <FileText className="w-3.5 h-3.5" />
                        )}
                        <span>{doc.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Konten Pratinjau (Gambar atau PDF) */}
              <div className="flex-1 overflow-auto p-4 bg-slate-900 flex items-center justify-center min-h-[300px]">
                {isPdf ? (
                  <iframe
                    src={activeDoc.url}
                    title={activeDoc.label}
                    className="w-full h-[64vh] rounded-xl border border-slate-700 bg-white"
                  />
                ) : (
                  <img
                    src={activeDoc.url}
                    alt={`${activeDoc.label} - ${docPreview.reg.fullName}`}
                    className="max-w-full max-h-[64vh] w-auto h-auto object-contain rounded-xl shadow-lg bg-white"
                  />
                )}
              </div>

              {/* Footer Aksi */}
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={activeDoc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Buka Tab Baru
                  </a>
                  <a
                    href={activeDoc.url}
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  {!selected && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = docPreview.reg;
                        setDocPreview(null);
                        openDetail(target);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-xs font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Detail &amp; Verifikasi
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDocPreview(null)}
                    className="px-4 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {/* Modal Cetak Daftar Hadir / Absensi Peserta (PDF) */}
      {attendanceModalOpen && (
        <div
          className="fixed inset-0 z-[65] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setAttendanceModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-brand-night text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-brand-gold-light" />
                <div>
                  <h3 className="text-sm sm:text-base font-bold">
                    Cetak Daftar Hadir / Absensi (PDF)
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Format A4 formal dengan Kop Surat SMA Negeri 1 Gianyar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttendanceModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOpenAttendancePdf} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Cabang Lomba</label>
                <select
                  value={attBranchId}
                  onChange={(e) => setAttBranchId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">
                    Semua Cabang (Otomatis dipisah halaman per cabang lomba)
                  </option>
                  {branches.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.name} ({b.code} • {b.level})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Peserta
                  </label>
                  <select
                    value={attStatus}
                    onChange={(e) =>
                      setAttStatus(e.target.value as 'verified' | 'all' | 'pending')
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="verified">Hanya Terverifikasi (Disarankan)</option>
                    <option value="all">Semua Aktif (Terverifikasi &amp; Pending)</option>
                    <option value="pending">Hanya Pending</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Urutkan Daftar
                  </label>
                  <select
                    value={attSortBy}
                    onChange={(e) =>
                      setAttSortBy(e.target.value as 'regNo' | 'name' | 'school')
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="regNo">Nomor Peserta</option>
                    <option value="name">Nama Peserta (A–Z)</option>
                    <option value="school">Asal Sekolah (A–Z)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Judul Daftar Hadir
                </label>
                <input
                  type="text"
                  value={attTitle}
                  onChange={(e) => setAttTitle(e.target.value)}
                  placeholder="DAFTAR HADIR PESERTA LOMBA"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {[
                    'DAFTAR HADIR PESERTA LOMBA',
                    'DAFTAR HADIR REGISTRASI ULANG',
                    'DAFTAR HADIR TECHNICAL MEETING',
                    'DAFTAR HADIR BABAK FINAL',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAttTitle(preset)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        attTitle === preset
                          ? 'bg-brand-night text-white border-brand-night'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-brand-blue'
                      }`}
                    >
                      {preset.replace('DAFTAR HADIR ', '')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Ruangan / Lokasi (Opsional)
                </label>
                <input
                  type="text"
                  value={attRoom}
                  onChange={(e) => setAttRoom(e.target.value)}
                  placeholder="Kosongkan untuk pakai lokasi kegiatan (mis. Ruang Lab Komputer 1)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={attIncludeMembers}
                  onChange={(e) => setAttIncludeMembers(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Sertakan baris tanda tangan untuk seluruh anggota tim (khusus cabang beregu)
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setAttendanceModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-xs sm:text-sm font-bold shadow-sm"
                >
                  <Printer className="w-4 h-4" /> Buka &amp; Cetak PDF Absensi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kirim Pesan WhatsApp (Peserta & Guru Pembina) */}
      {waModal && (
        <div
          className="fixed inset-0 z-[65] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setWaModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-emerald-700 text-white px-5 py-3.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100">
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Kirim Pesan WhatsApp Otomatis</span>
                </div>
                <h3 className="text-base font-bold truncate mt-0.5">
                  {waModal.reg.fullName} ({waModal.reg.registrationNo})
                </h3>
                <p className="text-xs text-emerald-100 truncate">
                  {waModal.reg.branch.name} • {waModal.reg.schoolName || '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWaModal(null)}
                aria-label="Tutup modal pesan WhatsApp"
                className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Pilih Tujuan & Nomor WA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`rounded-xl border-2 p-3 space-y-2 transition ${
                    waModal.target === 'peserta'
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setWaModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              target: 'peserta',
                              message: buildWaMessage(
                                prev.reg,
                                'peserta',
                                prev.templateKey,
                                prev.teacherName
                              ),
                            }
                          : null
                      )
                    }
                    className="w-full flex items-center justify-between text-left"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <User className="w-3.5 h-3.5 text-emerald-700" /> Peserta
                    </span>
                    {waModal.target === 'peserta' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                        Sapaan Aktif
                      </span>
                    )}
                  </button>
                  <input
                    type="text"
                    value={waModal.participantPhone}
                    onChange={(e) =>
                      setWaModal((prev) =>
                        prev ? { ...prev, participantPhone: e.target.value } : null
                      )
                    }
                    placeholder="No. WA Peserta (08xxx)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>

                <div
                  className={`rounded-xl border-2 p-3 space-y-2 transition ${
                    waModal.target === 'guru'
                      ? 'border-brand-blue bg-sky-50/50'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setWaModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              target: 'guru',
                              message: buildWaMessage(
                                prev.reg,
                                'guru',
                                prev.templateKey,
                                prev.teacherName
                              ),
                            }
                          : null
                      )
                    }
                    className="w-full flex items-center justify-between text-left"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <GraduationCap className="w-3.5 h-3.5 text-brand-blue" /> Guru Pembina
                      {waModal.teacherName ? ` (${waModal.teacherName})` : ''}
                    </span>
                    {waModal.target === 'guru' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-blue text-white">
                        Sapaan Aktif
                      </span>
                    )}
                  </button>
                  <input
                    type="text"
                    value={waModal.teacherPhone}
                    onChange={(e) =>
                      setWaModal((prev) =>
                        prev ? { ...prev, teacherPhone: e.target.value } : null
                      )
                    }
                    placeholder="No. WA Guru Pembina (08xxx)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Pilihan Template Pesan Cepat */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-700">Template Pesan Cepat:</div>
                <div className="flex flex-wrap gap-1.5">
                  {WA_TEMPLATES.map((tpl) => {
                    const active = waModal.templateKey === tpl.key;
                    return (
                      <button
                        key={tpl.key}
                        type="button"
                        onClick={() =>
                          setWaModal((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  templateKey: tpl.key,
                                  message: buildWaMessage(
                                    prev.reg,
                                    prev.target,
                                    tpl.key,
                                    prev.teacherName
                                  ),
                                }
                              : null
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                          active
                            ? 'bg-brand-night text-white border-brand-night shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-brand-blue'
                        }`}
                      >
                        {tpl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editor Pesan Manual */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    Isi Pesan (dapat diedit manual sebelum dikirim):
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyWaMessage}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin Teks
                  </button>
                </div>
                <textarea
                  rows={10}
                  value={waModal.message}
                  onChange={(e) =>
                    setWaModal((prev) => (prev ? { ...prev, message: e.target.value } : null))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed font-sans focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Footer Tombol Kirim */}
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setWaModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
              >
                Tutup
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSendWhatsApp('peserta')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" /> Kirim ke Peserta
                </button>
                <button
                  type="button"
                  onClick={() => handleSendWhatsApp('guru')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-xs font-bold shadow-sm"
                >
                  <GraduationCap className="w-3.5 h-3.5" /> Kirim ke Guru Pembina
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
