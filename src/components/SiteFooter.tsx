import React from 'react';
import Link from 'next/link';
import {
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  Lock,
  Clock,
  Smartphone,
  ShieldCheck,
  Vote,
} from 'lucide-react';
import type { SiteSettingsMap } from '@/lib/data';
import SchoolSocialLinks, { SCHOOL_MAPS_URL } from '@/components/SchoolSocialLinks';
import FooterMapEmbed from '@/components/FooterMapEmbed';

interface SiteFooterProps {
  settings: SiteSettingsMap;
}

export default function SiteFooter({ settings }: SiteFooterProps) {
  const phoneDisplay = settings.phone || '(0361) 943034';
  const phoneHref = `tel:${phoneDisplay.replace(/[^+\d]/g, '')}`;
  const emailDisplay = settings.email || 'sman1.gianyar1963@gmail.com';
  const emailHref = `mailto:${emailDisplay.trim()}`;

  const navLinks = [
    { label: 'Sejarah Sekolah', href: '/halaman/sejarah' },
    { label: 'Visi & Misi', href: '/halaman/visi-misi' },
    { label: 'Profil Guru & Pegawai', href: '/halaman/profil-guru-pegawai' },
    { label: 'Ekstrakurikuler', href: '/halaman/ekstrakulikuler' },
    { label: 'Dosman Ter-Update', href: '/berita' },
    { label: 'Prestasi Siswa', href: '/berita?kategori=Prestasi' },
    { label: 'Galeri Dokumentasi', href: '/galeri' },
    { label: 'Pusat Unduhan & SPMB', href: '/unduhan' },
    { label: 'Sebaran Lulusan PTN', href: '/sebaran-ptn' },
    { label: 'Tracer Study Alumni', href: '/tracer-study' },
  ];

  return (
    <footer className="relative bg-gradient-to-b from-[#F4F9FF] via-[#F8FBFF] to-white text-slate-700 border-t border-slate-200/80 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-patra-light opacity-30"
      />

      {/* Main Footer Grid */}
      <div className="relative max-w-7xl mx-auto px-4 py-9 sm:py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-7 lg:gap-8">
        {/* Kolom 1: Identitas, Kontak Interaktif & Media Sosial */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={
                !settings.logoUrl || settings.logoUrl.includes('logo-dosman.webp')
                  ? '/images/logo-dosman.webp?v=3'
                  : settings.logoUrl
              }
              alt="Logo DOSMAN"
              className="h-12 w-auto object-contain"
            />
            <div>
              <h3 className="font-display font-bold text-brand-night text-base leading-tight">
                {settings.siteName || 'SMA Negeri 1 Gianyar'}
              </h3>
              <p className="text-xs text-brand-blue-dark font-semibold">
                {settings.siteSubtitle || 'Widya Wahana Bhakti'}
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            {settings.footerQuote ||
              '"Tak kenal maka tak sayang, tiada gading yang tak retak, jikalau retak jadikanlah ukiran." Kunjungi kami di berbagai sosial media dan dapatkan informasi yang teraktual dari kegiatan Dosman.'}
          </p>

          <div className="space-y-2 text-xs sm:text-sm text-slate-700">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-brand-blue-dark shrink-0 mt-0.5" />
              <span>{settings.address || 'Jl. Ratna Tegal Tugu, Gianyar, Bali'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-brand-blue-dark shrink-0" />
              <a
                href={phoneHref}
                className="hover:text-brand-blue-dark transition-colors underline-offset-2 hover:underline"
              >
                {phoneDisplay}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-brand-blue-dark shrink-0" />
              <a
                href={emailHref}
                className="hover:text-brand-blue-dark transition-colors underline-offset-2 hover:underline break-all"
              >
                {emailDisplay}
              </a>
            </div>
            <div className="flex items-start gap-2 pt-0.5">
              <Clock className="w-4 h-4 text-brand-gold-text shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-800">Layanan TU:</strong>{' '}
                {settings.serviceHours || 'Senin–Kamis 07.30–15.30 WITA · Jumat 07.30–13.00 WITA'}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-night">
              Media Sosial Resmi
            </p>
            <SchoolSocialLinks variant="light" includeMaps={false} />
          </div>
        </div>

        {/* Kolom 2: Navigasi Utama */}
        <div className="lg:col-span-2 pt-5 md:pt-0 border-t border-slate-200/70 md:border-t-0">
          <h4 className="font-display font-bold text-brand-night text-sm uppercase tracking-[0.14em]">
            Navigasi
          </h4>
          <div className="w-8 h-0.5 rounded-full bg-gradient-to-r from-brand-gold-dark to-brand-blue mt-1.5 mb-3.5 sm:mb-4" />
          <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-2 text-xs sm:text-sm">
            {navLinks.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="hover:text-brand-blue transition-colors inline-flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-blue shrink-0" />
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Kolom 3: Aplikasi & Portal Digital */}
        <div className="lg:col-span-3 pt-5 md:pt-0 border-t border-slate-200/70 md:border-t-0">
          <h4 className="font-display font-bold text-brand-night text-sm uppercase tracking-[0.14em]">
            Aplikasi &amp; Portal
          </h4>
          <div className="w-8 h-0.5 rounded-full bg-gradient-to-r from-brand-gold-dark to-brand-blue mt-1.5 mb-3.5 sm:mb-4" />
          <ul className="space-y-2.5 text-xs sm:text-sm">
            <li>
              <Link
                href="/aplikasi/simak-dosman"
                className="hover:text-brand-blue transition-colors inline-flex items-center gap-2"
              >
                <Smartphone className="w-4 h-4 text-brand-blue shrink-0" />
                <span>Aplikasi SIMAK DOSMAN</span>
              </Link>
            </li>
            <li>
              <a
                href="https://sims.sman1-gianyar.sch.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-brand-blue transition-colors inline-flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4 text-brand-blue shrink-0" />
                <span>Login SIMAK (Guru, Siswa &amp; BK)</span>
              </a>
            </li>
            <li>
              <Link
                href="/aplikasi/exam-dosman"
                className="hover:text-brand-blue transition-colors inline-flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-brand-blue shrink-0" />
                <span>EXAM DOSMAN (Ujian Sekolah)</span>
              </Link>
            </li>
            <li>
              <Link
                href="/aplikasi/evoting-osis"
                className="hover:text-brand-blue transition-colors inline-flex items-center gap-2"
              >
                <Vote className="w-4 h-4 text-brand-blue shrink-0" />
                <span>E-Voting OSIS DOSMAN</span>
              </Link>
            </li>
            <li className="pt-2.5">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:border-brand-blue hover:text-brand-blue px-3.5 py-2.5 text-xs font-bold text-brand-night shadow-2xs transition-all"
              >
                <Lock className="w-3.5 h-3.5 text-brand-gold-dark shrink-0" />
                <span>Login Portal Website (Admin &amp; Pengelola)</span>
              </Link>
            </li>
          </ul>
        </div>

        {/* Kolom 4: Lokasi Sekolah (Mini Map Tersemat) */}
        <div className="lg:col-span-3 space-y-3 pt-5 md:pt-0 border-t border-slate-200/70 md:border-t-0">
          <div>
            <h4 className="font-display font-bold text-brand-night text-sm uppercase tracking-[0.14em]">
              Lokasi Sekolah
            </h4>
            <div className="w-8 h-0.5 rounded-full bg-gradient-to-r from-brand-gold-dark to-brand-blue mt-1.5 mb-4" />
          </div>

          <FooterMapEmbed
            address={settings.address || 'Jl. Ratna Tegal Tugu, Gianyar, Bali'}
          />

          <a
            href={SCHOOL_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue-dark hover:text-brand-blue transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-brand-gold-text shrink-0" />
            <span>Buka Peta Penuh di Google Maps</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        </div>
      </div>

      {/* Copyright & Legal Bar */}
      <div className="relative bg-brand-night text-slate-200 border-t border-brand-gold/25 text-xs py-4">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p className="leading-relaxed">
            © {new Date().getFullYear()} SMA Negeri 1 Gianyar — Widya Wahana Bhakti.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
            <Link
              href="/kebijakan-privasi"
              className="text-slate-200 hover:text-brand-gold-light underline-offset-2 hover:underline transition-colors"
            >
              Kebijakan Privasi
            </Link>
            <Link
              href="/syarat-ketentuan"
              className="text-slate-200 hover:text-brand-gold-light underline-offset-2 hover:underline transition-colors"
            >
              Syarat &amp; Ketentuan
            </Link>
            <span className="hidden sm:inline text-slate-400" aria-hidden="true">•</span>
            <span className="text-slate-300">
              Dikelola oleh Tim IT SMA Negeri 1 Gianyar
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
