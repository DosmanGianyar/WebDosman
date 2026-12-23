'use client';

import React, { useState } from 'react';
import {
  Save,
  Upload,
  Loader2,
  Calendar,
  CreditCard,
  Phone,
  FileText,
  CheckCircle2,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { swalConfirm, swalError, swalToast } from '@/lib/swal';
import type { EventDetailDTO } from '@/components/event-panel/types';

function toDatetimeLocal(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EventSettingsTab({
  event,
  onEventUpdated,
}: {
  event: EventDetailDTO;
  onEventUpdated: (next: EventDetailDTO) => void;
}) {
  const [name, setName] = useState(event.name);
  const [tagline, setTagline] = useState(event.tagline);
  const [description, setDescription] = useState(event.description);
  const [year, setYear] = useState(String(event.year));
  const [bannerUrl, setBannerUrl] = useState(event.bannerUrl);
  const [logoUrl, setLogoUrl] = useState(event.logoUrl);
  const [guidebookUrl, setGuidebookUrl] = useState(event.guidebookUrl);
  const [registrationOpen, setRegistrationOpen] = useState(event.registrationOpen);
  const [registrationStart, setRegistrationStart] = useState(
    toDatetimeLocal(event.registrationStart)
  );
  const [registrationEnd, setRegistrationEnd] = useState(toDatetimeLocal(event.registrationEnd));
  const [allowMultiBranchPerNisn, setAllowMultiBranchPerNisn] = useState(
    event.allowMultiBranchPerNisn
  );
  const [requireParticipantPhoto, setRequireParticipantPhoto] = useState(
    event.requireParticipantPhoto
  );
  const [certificateDownloadEnabled, setCertificateDownloadEnabled] = useState(
    event.certificateDownloadEnabled
  );

  // Payment config
  const [bankName, setBankName] = useState(event.paymentConfig.bankName);
  const [accountNumber, setAccountNumber] = useState(event.paymentConfig.accountNumber);
  const [accountHolder, setAccountHolder] = useState(event.paymentConfig.accountHolder);
  const [qrisImageUrl, setQrisImageUrl] = useState(event.paymentConfig.qrisImageUrl);
  const [paymentNotes, setPaymentNotes] = useState(event.paymentConfig.notes);

  // Contact info
  const [contactPerson, setContactPerson] = useState(event.contactInfo.contactPerson);
  const [whatsapp, setWhatsapp] = useState(event.contactInfo.whatsapp);
  const [email, setEmail] = useState(event.contactInfo.email);
  const [instagram, setInstagram] = useState(event.contactInfo.instagram);
  const [venue, setVenue] = useState(event.contactInfo.venue);
  const [eventDateText, setEventDateText] = useState(event.contactInfo.eventDateText);

  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const uploadAsset = async (
    file: File,
    category: 'assets' | 'guidebook' | 'qris',
    fieldKey: string,
    onDone: (url: string) => void,
    autoSaveField?: 'bannerUrl' | 'logoUrl' | 'guidebookUrl'
  ) => {
    setUploadingField(fieldKey);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', category);
      const res = await fetch(`/api/event-panel/${event.slug}/upload`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah file');
      onDone(data.url);

      if (autoSaveField) {
        const saveRes = await fetch(`/api/event-panel/${event.slug}/settings`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ [autoSaveField]: data.url }),
        });
        const saveData = await saveRes.json();
        if (saveRes.ok && saveData.event) {
          onEventUpdated(saveData.event);
          swalToast(
            autoSaveField === 'guidebookUrl'
              ? 'File Juknis PDF berhasil diunggah & langsung aktif di halaman publik!'
              : 'File berhasil diunggah & disimpan'
          );
          return;
        }
      }
      swalToast('File berhasil diunggah');
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal unggah file');
    } finally {
      setUploadingField(null);
    }
  };

  const handleRemoveGuidebook = async () => {
    const ok = await swalConfirm({
      title: 'Hapus File Juknis / Buku Panduan?',
      text: 'Tombol Unduh Juknis di halaman publik kegiatan tidak akan tampil sampai Anda mengunggah ulang.',
      icon: 'warning',
      variant: 'danger',
      confirmText: 'Ya, Hapus Juknis',
    });
    if (!ok) return;
    setUploadingField('guidebook');
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guidebookUrl: '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus Juknis');
      setGuidebookUrl('');
      if (data.event) onEventUpdated(data.event);
      swalToast('File Juknis dihapus', 'info');
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menghapus Juknis');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          tagline,
          description,
          year: Number(year),
          bannerUrl,
          logoUrl,
          guidebookUrl,
          registrationOpen,
          registrationStart: registrationStart ? new Date(registrationStart).toISOString() : '',
          registrationEnd: registrationEnd ? new Date(registrationEnd).toISOString() : '',
          allowMultiBranchPerNisn,
          requireParticipantPhoto,
          certificateDownloadEnabled,
          paymentConfig: {
            bankName,
            accountNumber,
            accountHolder,
            qrisImageUrl,
            notes: paymentNotes,
          },
          contactInfo: {
            contactPerson,
            whatsapp,
            email,
            instagram,
            venue,
            eventDateText,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan pengaturan');
      onEventUpdated(data.event);
      swalToast('Pengaturan kegiatan berhasil disimpan');
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Saklar Utama */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-brand-blue" /> Status Pendaftaran & Aturan NISN
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={registrationOpen}
              onChange={(e) => setRegistrationOpen(e.target.checked)}
              className="mt-1 rounded border-slate-300"
            />
            <div>
              <div className="font-bold text-sm text-slate-900">Buka Pendaftaran Peserta</div>
              <div className="text-xs text-slate-500">
                Aktifkan agar formulir pendaftaran di <code>/kegiatan/{event.slug}</code> dapat diisi
                peserta.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={allowMultiBranchPerNisn}
              onChange={(e) => setAllowMultiBranchPerNisn(e.target.checked)}
              className="mt-1 rounded border-slate-300"
            />
            <div>
              <div className="font-bold text-sm text-slate-900">
                Izinkan 1 NISN Daftar Banyak Cabang
              </div>
              <div className="text-xs text-slate-500">
                Jika dimatikan, 1 NISN hanya dapat mendaftar 1 cabang lomba pada kegiatan ini.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={requireParticipantPhoto}
              onChange={(e) => setRequireParticipantPhoto(e.target.checked)}
              className="mt-1 rounded border-slate-300"
            />
            <div>
              <div className="font-bold text-sm text-slate-900">Wajib Upload Pas Foto Peserta</div>
              <div className="text-xs text-slate-500">
                Pas foto otomatis ditampilkan pada Bukti Pendaftaran / Kartu Peserta PDF.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={certificateDownloadEnabled}
              onChange={(e) => setCertificateDownloadEnabled(e.target.checked)}
              className="mt-1 rounded border-slate-300"
            />
            <div>
              <div className="font-bold text-sm text-slate-900">
                Aktifkan Unduh E-Sertifikat Mandiri (via NISN)
              </div>
              <div className="text-xs text-slate-500">
                Peserta yang sertifikatnya sudah diterbitkan dapat mengunduh PDF langsung lewat NISN.
              </div>
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Jadwal Mulai Pendaftaran (Opsional)
            </label>
            <input
              type="datetime-local"
              value={registrationStart}
              onChange={(e) => setRegistrationStart(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Batas Akhir Pendaftaran (Opsional)
            </label>
            <input
              type="datetime-local"
              value={registrationEnd}
              onChange={(e) => setRegistrationEnd(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Identitas & Media Kegiatan */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-brand-blue" /> Profil, Deskripsi & Media Kegiatan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Kegiatan</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tahun</label>
            <input
              type="number"
              required
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Tagline Singkat</label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Contoh: Malini Academic Championship DOSMAN — SMA Negeri 1 Gianyar"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Deskripsi / Ketentuan Umum Pendaftaran
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan syarat peserta, alur perlombaan, dan pengumuman penting..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 p-3 space-y-2">
            <label className="block text-xs font-bold text-slate-700">Banner / Poster</label>
            {bannerUrl && (
              <img
                src={bannerUrl}
                alt="Banner"
                className="w-full h-24 object-cover rounded-lg border"
              />
            )}
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
              {uploadingField === 'banner' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {uploadingField === 'banner' ? 'Mengunggah...' : 'Unggah Banner'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={Boolean(uploadingField)}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) uploadAsset(f, 'assets', 'banner', setBannerUrl, 'bannerUrl');
                }}
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Logo Kegiatan (Hero, Kartu &amp; Watermark Sertifikat)
            </label>
            {logoUrl && (
              <img
                src={logoUrl}
                alt="Logo"
                className="h-24 w-24 object-contain rounded-lg border p-1 bg-slate-50"
              />
            )}
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
              {uploadingField === 'logo' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {uploadingField === 'logo' ? 'Mengunggah...' : 'Unggah Logo'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={Boolean(uploadingField)}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) uploadAsset(f, 'assets', 'logo', setLogoUrl, 'logoUrl');
                }}
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                File Juknis / Buku Panduan (PDF, maks. 25 MB)
              </label>
              {guidebookUrl ? (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
                    <FileText className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                    <span className="truncate" title={guidebookUrl}>
                      {guidebookUrl.split('/').pop() || 'Juknis Aktif'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={guidebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-[11px] font-bold"
                    >
                      <ExternalLink className="w-3 h-3" /> Lihat PDF
                    </a>
                    <button
                      type="button"
                      disabled={Boolean(uploadingField)}
                      onClick={handleRemoveGuidebook}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-bold disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-slate-50 border border-dashed border-slate-300 px-2.5 py-2 text-[11px] text-slate-500">
                  Belum ada file Juknis PDF. Unggah PDF agar tombol <strong>Unduh Juknis</strong>{' '}
                  muncul di halaman publik.
                </div>
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-xs font-bold cursor-pointer">
                {uploadingField === 'guidebook' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {uploadingField === 'guidebook'
                  ? 'Mengunggah PDF...'
                  : guidebookUrl
                    ? 'Ganti Juknis PDF'
                    : 'Unggah Juknis PDF'}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  disabled={Boolean(uploadingField)}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) uploadAsset(f, 'guidebook', 'guidebook', setGuidebookUrl, 'guidebookUrl');
                  }}
                />
              </label>
            </div>
            <div>
              <input
                type="text"
                value={guidebookUrl}
                onChange={(e) => setGuidebookUrl(e.target.value)}
                placeholder="Atau tempel link Google Drive / PDF..."
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-700"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Pengaturan Pembayaran & Rekening */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-brand-blue" /> Informasi Rekening / Pembayaran
          (Opsional untuk Cabang Berbayar)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Bank</label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Contoh: Bank BPD Bali / BRI / BCA"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nomor Rekening</label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="0100202..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Atas Nama</label>
            <input
              type="text"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              placeholder="Panitia MACDOS SMAN 1 Gianyar"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Catatan / Instruksi Transfer
            </label>
            <textarea
              rows={3}
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              placeholder="Contoh: Cantumkan Nama Peserta & Cabang Lomba pada berita transfer."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="rounded-xl border border-slate-200 p-3 space-y-2">
            <label className="block text-xs font-bold text-slate-700">Gambar QRIS (Opsional)</label>
            {qrisImageUrl && (
              <img
                src={qrisImageUrl}
                alt="QRIS"
                className="h-24 w-24 object-contain rounded border p-1"
              />
            )}
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
              {uploadingField === 'qris' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {uploadingField === 'qris' ? 'Mengunggah...' : 'Unggah QRIS'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={Boolean(uploadingField)}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) uploadAsset(f, 'qris', 'qris', setQrisImageUrl);
                }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Kontak & Pelaksanaan */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Phone className="w-4 h-4 text-brand-blue" /> Kontak Panitia & Info Pelaksanaan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Narahubung</label>
            <input
              type="text"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Nama CP Panitia"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Panitia</label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Panitia</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="macdos@sman1-gianyar.sch.id"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Instagram</label>
            <input
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="@macdos.official"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Lokasi Lomba</label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="SMA Negeri 1 Gianyar"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tanggal Pelaksanaan (Teks)
            </label>
            <input
              type="text"
              value={eventDateText}
              onChange={(e) => setEventDateText(e.target.value)}
              placeholder="Sabtu, 24 Oktober 2026"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || Boolean(uploadingField)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-sm font-bold shadow disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Simpan Pengaturan Kegiatan
        </button>
      </div>
    </form>
  );
}
