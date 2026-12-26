import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getMenuTree, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi — SMA Negeri 1 Gianyar (DOSMAN)',
  description:
    'Kebijakan privasi dan pelindungan data pribadi situs resmi SMA Negeri 1 Gianyar (DOSMAN) sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).',
  alternates: { canonical: '/kebijakan-privasi' },
};

export default async function KebijakanPrivasiPage() {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);
  const phone = settings.phone || '(0361) 943034';
  const email = settings.email || 'sman1.gianyar1963@gmail.com';
  const address = settings.address || 'Jl. Ratna, Tegal Tugu, Gianyar, Bali 80515';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FBFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-dark hover:text-brand-night transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>

          <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-br from-brand-night via-brand-deep to-brand-blue-dark text-white px-6 sm:px-10 py-8 sm:py-10 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-gold-light">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Pelindungan Data Pribadi (UU PDP)</span>
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-bold leading-tight">
                Kebijakan Privasi
              </h1>
              <p className="text-xs sm:text-sm text-slate-200">
                SMA Negeri 1 Gianyar (sman1-gianyar.sch.id) • Terakhir diperbarui: 26 Desember 2026
              </p>
            </div>

            <div className="px-6 sm:px-10 py-8 space-y-7 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
              <p>
                SMA Negeri 1 Gianyar berkomitmen melindungi privasi dan data pribadi peserta didik, orang tua/wali, pendidik, tenaga kependidikan, alumni, serta pengunjung situs resmi <strong>sman1-gianyar.sch.id</strong> sesuai ketentuan <strong>Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)</strong>.
              </p>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  1. Identitas Pengendali Data
                </h2>
                <p>
                  Pengendali data untuk situs ini adalah <strong>SMA Negeri 1 Gianyar</strong>, beralamat di {address}. Pertanyaan maupun permintaan terkait data pribadi dapat disampaikan melalui kanal kontak resmi pada bagian akhir halaman ini.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  2. Data yang Dikumpulkan dan Dipublikasikan
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Direktori &amp; Formulir Tracer Study Alumni:</strong> mencakup nama, tahun lulus, jurusan/status kegiatan, instansi/kota domisili, serta kontak (nomor WhatsApp/email) dan NISN opsional untuk keperluan verifikasi internal dan akreditasi. <strong>Nomor WhatsApp, email, dan NISN tidak pernah dipublikasikan</strong> ke direktori umum. Hanya alumni terverifikasi yang menyetujui penayangan profil ringkas yang muncul di direktori publik.
                  </li>
                  <li>
                    <strong>Pendaftaran Kegiatan/Lomba Resmi:</strong> data peserta dan lampiran pendukung yang diisi secara sukarela oleh peserta atau pendamping hanya digunakan untuk administrasi kegiatan, verifikasi keikutsertaan, dan penerbitan sertifikat.
                  </li>
                  <li>
                    <strong>Profil Publik Pendidik &amp; Tenaga Kependidikan:</strong> terbatas pada informasi kedinasan seperti nama, foto, mata pelajaran, jabatan, dan golongan ruang tanpa mempublikasikan nomor HP, email pribadi, maupun identitas kependudukan sensitif.
                  </li>
                  <li>
                    <strong>Berita, Prestasi &amp; Galeri Sekolah:</strong> dokumentasi kegiatan resmi sekolah yang telah melalui kurasi pengelola web sebelum ditayangkan.
                  </li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  3. Pelindungan Data Anak dan Publikasi Foto Siswa
                </h2>
                <p>
                  Sebagian subjek data pada lingkungan sekolah adalah anak (di bawah 18 tahun). Sekolah menerapkan prinsip kehati-hatian dalam publikasi informasi dan foto kegiatan peserta didik:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Foto dan nama yang ditampilkan pada berita atau prestasi hanya berkaitan dengan kegiatan resmi pendidikan dan capaian sekolah.</li>
                  <li>Tangkapan layar demo aplikasi pada halaman informasi publik menggunakan data simulasi atau ilustrasi non-sensitif.</li>
                  <li>Orang tua/wali atau peserta didik berhak mengajukan permintaan koreksi, penyamaran, atau penurunan (<em>takedown</em>) foto maupun informasi pribadi melalui kontak resmi sekolah.</li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  4. Cookie dan Layanan Pihak Ketiga
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Pengunjung Publik:</strong> situs utama tidak memasang cookie pelacakan iklan. Penelusuran halaman publik dapat dilakukan tanpa masuk akun.
                  </li>
                  <li>
                    <strong>Cookie Sesi Terbatas:</strong> hanya digunakan untuk pengelola dan kontributor resmi yang masuk ke portal administrasi dengan pengamanan cookie terenkripsi dan batas waktu tidak aktif otomatis.
                  </li>
                  <li>
                    <strong>Google Maps &amp; Konten Tersemat:</strong> peta lokasi sekolah di bagian footer menggunakan mekanisme <em>klik untuk memuat</em>, sehingga peramban hanya menghubungi layanan Google Maps apabila pengunjung memilih menekan tombol <em>Muat Peta Interaktif</em>.
                  </li>
                  <li>
                    <strong>Tautan Eksternal &amp; Media Sosial:</strong> situs ini memuat tautan ke kanal media sosial resmi sekolah maupun situs eksternal (termasuk situs pembelajaran pribadi guru yang diberi label terpisah). Pengolahan data di luar domain <code>sman1-gianyar.sch.id</code> tunduk pada kebijakan privasi masing-masing layanan.
                  </li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  5. Masa Retensi, Keamanan, dan Hak Subjek Data
                </h2>
                <p>
                  Data pribadi disimpan selama diperlukan untuk tujuan administrasi pendidikan, pelaporan akreditasi, arsip sejarah kegiatan sekolah, atau sesuai ketentuan peraturan perundang-undangan. Akses pengelolaan data dibatasi berdasarkan peran pengelola melalui koneksi terenkripsi (HTTPS).
                </p>
                <p>Sesuai UU PDP, subjek data (atau orang tua/wali sah bagi anak) memiliki hak untuk:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Memperoleh informasi mengenai tujuan pemrosesan data pribadinya.</li>
                  <li>Meminta koreksi atau pembaruan data yang tidak akurat.</li>
                  <li>Menarik persetujuan penayangan profil publik (misalnya direktori alumni).</li>
                  <li>Meminta penghapusan atau penurunan data/foto pribadi apabila tidak lagi relevan atau menimbulkan keberatan yang sah.</li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  6. Kontak Privasi Resmi Sekolah
                </h2>
                <p>
                  Untuk permintaan koreksi, penarikan persetujuan, atau pertanyaan terkait kebijakan privasi ini, silakan hubungi Tata Usaha / Tim IT SMA Negeri 1 Gianyar:
                </p>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-1.5 text-sm">
                  <p>
                    <strong>Alamat:</strong> {address}
                  </p>
                  <p>
                    <strong>Telepon:</strong>{' '}
                    <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="text-brand-blue-dark font-semibold hover:underline">
                      {phone}
                    </a>
                  </p>
                  <p>
                    <strong>Email:</strong>{' '}
                    <a href={`mailto:${email.trim()}`} className="text-brand-blue-dark font-semibold hover:underline">
                      {email}
                    </a>
                  </p>
                </div>
              </section>

              <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <span>Baca juga ketentuan penggunaan layanan kami.</span>
                <Link href="/syarat-ketentuan" className="font-bold text-brand-blue-dark hover:underline">
                  Lihat Syarat &amp; Ketentuan →
                </Link>
              </div>
            </div>
          </article>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
