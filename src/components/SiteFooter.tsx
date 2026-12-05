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
} from 'lucide-react';
import type { SiteSettingsMap } from '@/lib/data';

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
    <footer className="bg-[#f4f4f4] text-slate-700 border-t border-slate-200 mt-12">
      {/* Main Footer Grid (Section 14) */}
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Identitas & Quote */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={
                settings.latestLogoUrl ||
                settings.siteIconUrl ||
                '/uploads/2022/09/cropped-lOGO-dOSMAN-jpg-depositphotos-bgremover-1.png'
              }
              alt="Logo DOSMAN"
              className="h-14 w-auto object-contain rounded-lg"
            />
            <div>
              <h3 className="font-bold text-[#16163f] text-base">
                {settings.siteName || 'SMA Negeri 1 Gianyar'}
              </h3>
              <p className="text-xs text-[#058fd3] font-semibold">
                {settings.siteSubtitle || 'Widya Wahana Bhakti'}
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            {settings.footerQuote ||
              '"Tak kenal maka tak sayang, tiada gading yang tak retak, jikalau retak jadikanlah ukiran." Kunjungi kami di berbagai sosial media dan dapatkan informasi yang teraktual dari kegiatan Dosman.'}
          </p>
          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#058fd3] shrink-0" />
              <span>{settings.address || 'Jl. Ratna Tegal Tugu, Gianyar, Bali'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#058fd3] shrink-0" />
              <span>{settings.phone || '(0361) 943034'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#058fd3] shrink-0" />
              <span>{settings.email || 'sman1.gianyar1963@gmail.com'}</span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div>
          <h4 className="font-bold text-[#16163f] text-base mb-4 border-b-2 border-[#02d3c9] inline-block pb-1">
            Navigation
          </h4>
          <ul className="space-y-2 text-sm">
            {[
              { label: 'Padmasana & Profil', href: '/halaman/profil' },
              { label: 'Rapor Pendidikan', href: '/halaman/kurikulum' },
              { label: 'RKAS & Sarpras', href: '/halaman/sarpras' },
              { label: 'UKS & Kesiswaan', href: '/halaman/kesiswaan' },
              { label: 'Laboratorium & Prasarana', href: '/halaman/prasarana' },
              { label: 'SPMB / PPDB Dosman', href: '/halaman/sistem-penerimaan-murid-baru' },
            ].map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="hover:text-[#058fd3] transition-colors inline-flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#058fd3]" />
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Login Portal */}
        <div>
          <h4 className="font-bold text-[#16163f] text-base mb-4 border-b-2 border-[#02d3c9] inline-block pb-1">
            Portal Login
          </h4>
          <ul className="space-y-2 text-sm">
            {[
              { label: 'Login Guru (e-Learning)', href: 'https://lms.sman1-gianyar.sch.id/', ext: true },
              { label: 'Login Perpustakaan (e-Pustaka)', href: 'https://pustaka.sman1-gianyar.sch.id/', ext: true },
              { label: 'Login Bimbingan Konseling (SIMAK)', href: 'https://sims.sman1-gianyar.sch.id/', ext: true },
              { label: 'Login Bendahara / e-Rapor', href: 'https://e-rapor.sman1-gianyar.sch.id/', ext: true },
              { label: 'Login Siswa (SIMAK DOSMAN)', href: 'https://sims.sman1-gianyar.sch.id/', ext: true },
            ].map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#058fd3] transition-colors inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#058fd3]" />
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
            <li className="pt-2">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 font-semibold text-[#16163f] hover:text-[#058fd3]"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Login Admin Website (CMS)</span>
              </Link>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div>
          <h4 className="font-bold text-[#16163f] text-base mb-4 border-b-2 border-[#02d3c9] inline-block pb-1">
            Newsletter
          </h4>
          <p className="text-sm text-slate-600 mb-3">
            Dapatkan pemberitahuan berita dan pengumuman terbaru langsung dari SMA Negeri 1 Gianyar.
          </p>
          <form onSubmit={handleSubscribe} className="space-y-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Alamat Email Anda..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#c9c9c9] rounded-lg focus:outline-none focus:border-[#058fd3]"
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#058FD3] hover:bg-[#1c1c1c] text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{status === 'loading' ? 'Mengirim...' : 'Langganan Info'}</span>
            </button>
          </form>
          {feedback && (
            <p
              className={`mt-2 text-xs flex items-center gap-1 ${
                status === 'success' ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {status === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{feedback}</span>
            </p>
          )}
        </div>
      </div>

      {/* Google Maps Section (Section 15) */}
      <div className="w-full border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="rounded-xl overflow-hidden shadow-md border border-slate-200 h-64 sm:h-80">
            <iframe
              title="Lokasi SMA Negeri 1 Gianyar"
              src="https://maps.google.com/maps?q=SMA%20Negeri%201%20Gianyar&t=m&z=16&output=embed&iwloc=near"
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>

      {/* Copyright Bar (Section 16) */}
      <div className="bg-[#16163f] text-slate-300 text-xs sm:text-sm py-4">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} SMA Negeri 1 Gianyar — Widya Wahana Bhakti. All rights reserved.</p>
          <p className="text-slate-400">
            Made with ❤ Tim IT DOSMAN • Next.js Full-Stack + MariaDB
          </p>
        </div>
      </div>
    </footer>
  );
}
