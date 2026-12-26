import React from 'react';
import { ExternalLink, Newspaper, PenLine, ShieldCheck, Trophy } from 'lucide-react';

interface StudentContentSopBannerProps {
  compact?: boolean;
}

export default function StudentContentSopBanner({
  compact = false,
}: StudentContentSopBannerProps) {
  return (
    <div
      className={`rounded-xl border border-sky-200 bg-sky-50/90 text-slate-800 ${
        compact ? 'p-3 sm:p-3.5 space-y-2' : 'p-4 sm:p-5 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#06285a]">
          <ShieldCheck className="w-4 h-4 text-[#058fd3] shrink-0" />
          <span className={`font-extrabold ${compact ? 'text-xs sm:text-sm' : 'text-sm'}`}>
            SOP Publikasi Konten Siswa DOSMAN
          </span>
        </div>
        {!compact && (
          <span className="text-[11px] font-semibold text-sky-900/80">
            Foto otomatis dikompresi WebP • Disetujui Pembina / Admin Guru sebelum tayang
          </span>
        )}
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-2 ${compact ? 'gap-2' : 'gap-3'}`}>
        <div
          className={`rounded-lg border border-amber-200 bg-amber-50/90 ${
            compact ? 'p-2.5' : 'p-3.5'
          }`}
        >
          <div className="flex items-start gap-2">
            <Trophy className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-extrabold text-amber-950">
                Prestasi / Juara Lomba → Upload di SIMAK DOSMAN
              </div>
              <p className="text-[11px] leading-relaxed text-amber-900">
                Pelaporan juara/prestasi akademik maupun non-akademik <strong>wajib diunggah melalui aplikasi SIMAK DOSMAN</strong> (lengkapi foto dokumentasi &amp; deskripsi). Data yang terverifikasi akan disinkronkan oleh Admin Web ke halaman <strong>Prestasi Siswa</strong>. Jangan membuat artikel prestasi di form berita ini.
              </p>
              <a
                href="https://sims.sman1-gianyar.sch.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 underline underline-offset-2 hover:text-amber-700"
              >
                <span>Buka SIMAK DOSMAN (sims.sman1-gianyar.sch.id)</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          </div>
        </div>

        <div
          className={`rounded-lg border border-sky-200 bg-white ${
            compact ? 'p-2.5' : 'p-3.5'
          }`}
        >
          <div className="flex items-start gap-2">
            <Newspaper className="w-4 h-4 text-[#058fd3] shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-extrabold text-[#06285a]">
                Berita &amp; Kegiatan Ekstrakurikuler → Upload di Web Ini
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600">
                Gunakan halaman ini untuk liputan kegiatan ekstrakurikuler, latihan, rapat/program kerja, kegiatan OSIS/MPK, serta dokumentasi foto. Isi tanggal kegiatan berlangsung (dari–sampai), maks. 10 foto per artikel, lalu kirim untuk persetujuan <strong>Pembina / Admin Guru</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`rounded-lg border border-slate-200/90 bg-white/95 ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        <div className="flex items-start gap-2">
          <PenLine className="w-4 h-4 text-[#015F91] shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <div className="text-xs font-extrabold text-[#06285a]">
              Panduan Gaya Editorial Resmi
            </div>
            <ul className="text-[11px] leading-relaxed text-slate-700 list-disc pl-4 space-y-0.5">
              <li>
                <strong>Judul (Sentence case):</strong> huruf kapital di awal kalimat &amp; nama diri; hindari HURUF KAPITAL SEMUA (kecuali akronim resmi seperti OSIS, MPK, SPMB, PTN).
              </li>
              <li>
                <strong>Sapaan &amp; Emoji:</strong> gunakan bahasa formal yang hangat; hindari emoji dan sapaan santai (mis. &ldquo;Haloo, Sobatt!!&rdquo;) pada judul, ringkasan, dan kategori.
              </li>
              <li>
                <strong>Proofreading:</strong> baca ulang ejaan, penulisan nama &amp; gelar, serta istilah sebelum terbit.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
