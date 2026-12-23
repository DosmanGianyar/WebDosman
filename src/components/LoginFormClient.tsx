'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Lock,
  User,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Sparkles,
  Users,
} from 'lucide-react';

export default function LoginFormClient() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login gagal');
      } else {
        const target =
          typeof data?.redirectTo === 'string' && data.redirectTo.startsWith('/')
            ? data.redirectTo
            : data?.user?.role === 'admin_kegiatan' && data?.user?.managedEventSlug
              ? `/panel-kegiatan/${encodeURIComponent(data.user.managedEventSlug)}`
              : data?.user?.role === 'kontributor_siswa'
                ? '/kontributor'
                : '/admin';
        router.push(target);
        router.refresh();
      }
    } catch {
      setError('Gagal terhubung ke server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_top,#EBF7FF_0%,#F6FAFF_55%,#FFFFFF_100%)] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      {/* Latar Aurora & Patra Bali Halus */}
      <div
        aria-hidden="true"
        className="absolute -z-10 pointer-events-none -top-[18vmax] -left-[12vmax] w-[46vmax] h-[46vmax] rounded-full bg-brand-blue/15 blur-3xl animate-aurora"
      />
      <div
        aria-hidden="true"
        className="absolute -z-10 pointer-events-none -bottom-[16vmax] -right-[10vmax] w-[42vmax] h-[42vmax] rounded-full bg-brand-gold/15 blur-3xl animate-aurora [animation-delay:-8s]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 pointer-events-none bg-patra-light opacity-70"
        style={{
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)',
        }}
      />

      {/* Unified Split-Panel Card */}
      <div className="relative max-w-5xl w-full rounded-3xl bg-white border border-slate-200/85 shadow-[0_28px_70px_-15px_rgba(6,26,46,0.14)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Aksen atas mobile */}
        <div
          aria-hidden="true"
          className="lg:hidden h-1 w-full bg-gradient-to-r from-brand-blue-dark via-brand-gold to-brand-blue"
        />

        {/* Kolom Kiri: Royal Navy & Sapphire Brand Panel */}
        <div className="relative lg:col-span-5 overflow-hidden bg-gradient-to-br from-brand-night via-brand-deep to-brand-blue-dark text-white p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-patra opacity-55"
            style={{
              maskImage: 'radial-gradient(circle at 30% 25%, black 25%, transparent 85%)',
              WebkitMaskImage: 'radial-gradient(circle at 30% 25%, black 25%, transparent 85%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-brand-gold/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-brand-gold/45 to-transparent"
          />

          <div className="relative space-y-5 text-center lg:text-left">
            <div className="flex justify-center lg:justify-start">
              <img
                src="/images/logo-dosman.webp?v=2"
                alt="Logo SMA Negeri 1 Gianyar"
                width={96}
                height={96}
                className="h-20 sm:h-24 w-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.35)]"
              />
            </div>

            <div className="space-y-1.5">
              <p
                lang="ban"
                aria-label="SMA Negeri 1 Gianyar dalam Aksara Bali"
                className="font-bali text-xl sm:text-2xl text-brand-gold-light/95 leading-snug"
              >
                {'\u1B5E\u1B0F\u1B32\u1B44 \u1B0F\u1B2B\u1B44 \u1B05\u1B5E \u1B26\u1B42\u1B15\u1B42\u1B2D\u1B36 \u1B5E\u1B51\u1B5E \u1B15\u1B44\u1B2C\u1B1C\u1B03'}
              </p>
              <h2 className="font-display font-bold text-xl sm:text-2xl tracking-[0.06em] text-white">
                SMA NEGERI 1 GIANYAR
              </h2>
              <p className="font-display text-xs uppercase tracking-[0.28em] text-brand-gold-light/85">
                Widya Wahana Bhakti
              </p>
            </div>

            <div className="ornament-divider justify-center lg:justify-start pt-1">
              <span />
            </div>
          </div>

          {/* 3 Peran Portal Terintegrasi */}
          <div className="relative space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-300 mb-2">
              Hak Akses Portal CMS
            </p>

            {[
              {
                Icon: Sparkles,
                title: 'Super Admin & Tim IT',
                desc: 'Konfigurasi sistem, layanan & manajemen akun.',
              },
              {
                Icon: CheckCircle2,
                title: 'Admin Guru (Moderator)',
                desc: 'Peninjauan & persetujuan publikasi siswa.',
              },
              {
                Icon: Users,
                title: 'Kontributor Siswa & Ekskul',
                desc: 'Pengajuan konten kegiatan & dokumentasi foto.',
              },
            ].map((roleItem) => {
              const RoleIcon = roleItem.Icon;
              return (
                <div
                  key={roleItem.title}
                  className="bg-white/[0.07] border border-white/12 rounded-2xl p-3.5 flex items-start gap-3 backdrop-blur-sm"
                >
                  <span className="w-8 h-8 rounded-xl bg-brand-gold/15 border border-brand-gold/30 text-brand-gold-light flex items-center justify-center shrink-0">
                    <RoleIcon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white leading-tight">{roleItem.title}</div>
                    <div className="text-[11px] text-slate-300 leading-snug mt-0.5">{roleItem.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan: Workspace Form Login */}
        <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-blue" />
                <span>Portal Pengelola &amp; Kontributor Resmi</span>
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-brand-night tracking-tight">
                Selamat Datang
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Masuk menggunakan akun pengelola atau kontributor siswa untuk mengajukan konten kegiatan, dokumentasi, dan pengelolaan website sekolah.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm rounded-2xl px-4 py-3 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-username" className="block text-xs font-bold text-brand-night">
                  Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: admin atau osis_dosman"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-brand-night placeholder:text-slate-400 transition focus:outline-none focus:bg-white focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-xs font-bold text-brand-night">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi..."
                    className="w-full pl-10 pr-11 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-brand-night placeholder:text-slate-400 transition focus:outline-none focus:bg-white focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-brand-blue transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-blue-light text-white font-bold text-sm shadow-[0_12px_26px_-8px_rgba(1,146,220,0.45)] hover:shadow-[0_16px_32px_-8px_rgba(1,146,220,0.58)] hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 disabled:opacity-65 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi Akses...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="rounded-xl bg-[#F4F9FF] border border-brand-blue/15 px-3.5 py-2.5 text-[11px] sm:text-xs text-slate-600 text-center">
              Butuh akun ekskul atau reset kata sandi? Hubungi{' '}
              <strong className="text-brand-night">Admin Guru / Tim IT DOSMAN</strong>.
            </div>

            <div className="pt-2 border-t border-slate-100 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue-dark hover:text-brand-blue transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Halaman Utama</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
