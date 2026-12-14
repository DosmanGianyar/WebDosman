'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Phone,
  Mail,
  Send,
  CheckCircle2,
  ExternalLink,
  Lock,
  Clock,
} from 'lucide-react';
import type { SiteSettingsMap } from '@/lib/data';
import SchoolSocialLinks, { SCHOOL_MAPS_URL } from '@/components/SchoolSocialLinks';

interface SiteFooterProps {
  settings: SiteSettingsMap;
}

export default function SiteFooter({ settings }: SiteFooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    setFeedback('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setFeedback(data.error || 'Gagal berlangganan');
      } else {
        setStatus('success');
        setFeedback('Terima kasih! Email Anda telah terdaftar.');
        setEmail('');
      }
    } catch {
      setStatus('error');
      setFeedback('Terjadi kesalahan jaringan.');
    }
  };

  return (
    <footer className="relative bg-gradient-to-b from-[#F4F9FF] via-[#F8FBFF] to-white text-slate-700 border-t border-slate-200/80 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-patra-light opacity-30"
      />

      {/* Main Footer Grid */}
      <div className="relative max-w-7xl mx-auto px-4 py-8 sm:py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-7 lg:gap-7">
        {/* Kolom 1: Identitas, Kontak & Newsletter Ringkas */}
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

          <p className="text-xs text-slate-600 leading-relaxed">
            {settings.footerQuote ||
              '"Tak kenal maka tak sayang, tiada gading yang tak retak, jikalau retak jadikanlah ukiran." Kunjungi kami di berbagai sosial media dan dapatkan informasi yang teraktual dari kegiatan Dosman.'}
          </p>

          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-brand-blue shrink-0" />
              <span>{settings.address || 'Jl. Ratna Tegal Tugu, Gianyar, Bali'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-brand-blue shrink-0" />
              <span>{settings.phone || '(0361) 943034'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-brand-blue shrink-0" />
              <span>{settings.email || 'sman1.gianyar1963@gmail.com'}</span>
            </div>
            <div className="flex items-start gap-2 pt-0.5">
              <Clock className="w-4 h-4 text-brand-gold-dark shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-700">Layanan TU:</strong>{' '}
                {settings.serviceHours || 'Senin–Kamis 07.30–15.30 WITA · Jumat 07.30–13.00 WITA'}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/80 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-night">
              Media Sosial Resmi
            </p>
            <SchoolSocialLinks variant="light" includeMaps={false} />
          </div>

          <div className="pt-2 border-t border-slate-200/80 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-night">
              Buletin Info Sekolah
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Alamat Email Anda..."
                className="flex-1 min-w-0 px-3 py-2.5 sm:py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-brand-blue"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="inline-flex items-center justify-center gap-1.5 bg-brand-blue hover:bg-brand-night text-white text-xs font-bold px-3.5 py-2.5 sm:py-2 rounded-xl transition-colors disabled:opacity-60 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{status === 'loading' ? '...' : 'Langganan'}</span>
              </button>
            </form>
            {feedback && (
              <p
                className={`text-xs flex items-center gap-1 ${
                  status === 'success' ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {status === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                <span>{feedback}</span>
              </p>
            )}
          </div>
        </div>

        {/* Kolom 2: Navigasi */}
        <div className="lg:col-span-2 pt-5 md:pt-0 border-t border-slate-200/70 md:border-t-0">
          <h4 className="font-display font-bold text-brand-night text-sm uppercase tracking-[0.14em]">
            Navigasi
          </h4>
          <div className="w-8 h-0.5 rounded-full bg-gradient-to-r from-brand-gold-dark to-brand-blue mt-1.5 mb-3.5 sm:mb-4" />
          <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-2 text-xs sm:text-sm">
            {[
              { label: 'Sejarah Sekolah', href: '/halaman/sejarah' },
              { label: 'Visi & Misi', href: '/halaman/visi-misi' },
              { label: 'Sarana Sekolah', href: '/halaman/sarana' },
              { label: 'Laboratorium & Prasarana', href: '/halaman/prasarana' },
              { label: 'Prestasi Siswa', href: '/berita?kategori=Prestasi' },
              { label: 'Galeri Dokumentasi', href: '/galeri' },
              { label: 'Pusat Unduhan & SPMB', href: '/unduhan' },
              { label: 'Sebaran Lulusan PTN', href: '/sebaran-ptn' },
              // Dinonaktifkan sementara sampai diperlukan kembali:
              // { label: 'Kurikulum & Intrakulikuler', href: '/halaman/intrakulikuler' },
              // { label: 'Tata Tertib & Kesiswaan', href: '/halaman/tata-tertib' },
              // { label: 'SPMB / PPDB Dosman', href: '/halaman/sistem-penerimaan-murid-baru' },
            ].map((item) => (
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

        {/* Kolom 3: Portal Login */}
        <div className="lg:col-span-3 pt-5 md:pt-0 border-t border-slate-200/70 md:border-t-0">
          <h4 className="font-display font-bold text-brand-night text-sm uppercase tracking-[0.14em]">
            Portal Login
          </h4>
          <div className="w-8 h-0.5 rounded-full bg-gradient-to-r from-brand-gold-dark to-brand-blue mt-1.5 mb-3.5 sm:mb-4" />
          <ul className="space-y-2.5 text-xs sm:text-sm">
            {[
              { label: 'Login SIMAK DOSMAN (Guru, Siswa & BK)', href: 'https://sims.sman1-gianyar.sch.id/' },
              // Dinonaktifkan sementara sampai diperlukan kembali:
              // { label: 'Login Guru (e-Learning)', href: 'https://lms.sman1-gianyar.sch.id/' },
              // { label: 'Login Perpustakaan (e-Pustaka)', href: 'https://pustaka.sman1-gianyar.sch.id/' },
              // { label: 'Login Bendahara / e-Rapor', href: 'http://36.93.15.146:8240/' },
            ].map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-brand-blue transition-colors inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-brand-blue shrink-0" />
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
            <li className="pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 font-semibold text-brand-night hover:text-brand-blue transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-brand-gold-dark shrink-0" />
                <span>Login Portal Website (Admin &amp; Siswa)</span>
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

          <div className="rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm bg-white h-40 w-full">
            <iframe
              title="Lokasi SMA Negeri 1 Gianyar"
              src="https://maps.google.com/maps?q=SMA%20Negeri%201%20Gianyar&t=m&z=15&output=embed&iwloc=near"
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          <a
            href={SCHOOL_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue-dark hover:text-brand-blue transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-brand-gold-dark shrink-0" />
            <span>Buka Peta Penuh di Google Maps</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="relative bg-brand-night text-slate-300 border-t border-brand-gold/25 text-xs py-4">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-2 text-center sm:text-left">
          <p className="leading-relaxed">
            © {new Date().getFullYear()} SMA Negeri 1 Gianyar — Widya Wahana Bhakti.
          </p>
          <p className="text-[11px] sm:text-xs text-slate-400">
            Tim IT DOSMAN • Next.js Full-Stack + MariaDB
          </p>
        </div>
      </div>
    </footer>
  );
}
