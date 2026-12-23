import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CheckCircle2, XCircle, Award, ArrowLeft } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getMenuTree, getSiteSettings } from '@/lib/data';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode } from '@/lib/localStore';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verifikasi Keaslian Sertifikat — SMA Negeri 1 Gianyar (DOSMAN)',
};

export default async function CertificateVerifyPage({
  params,
}: {
  params: Promise<{ slug: string; code: string }>;
}) {
  const { slug, code } = await params;
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);
  const cleanCode = decodeURIComponent(code || '').trim();
  const cleanSlug = decodeURIComponent(slug || '').trim().toLowerCase();

  let verified: {
    eventName: string;
    eventYear: number;
    eventSlug: string;
    participantName: string;
    nisnMasked: string;
    schoolName: string;
    branchName: string;
    teamName: string;
    awardLabel: string;
    certificateNumber: string;
    certificateCode: string;
    issuedAt: string;
  } | null = null;

  if (!isLocalFallbackMode() && cleanCode) {
    const reg = await prisma.competitionRegistration.findFirst({
      where: {
        certificateCode: cleanCode,
        certificateIssued: true,
        event: { slug: cleanSlug },
      },
      include: { event: true, branch: true },
    });

    if (reg) {
      verified = {
        eventName: reg.event.name,
        eventYear: reg.event.year,
        eventSlug: reg.event.slug,
        participantName: reg.fullName,
        nisnMasked: maskNisn(reg.nisn),
        schoolName: reg.schoolName,
        branchName: reg.branch.name,
        teamName: reg.teamName,
        awardLabel: reg.awardLabel,
        certificateNumber: reg.certificateNumber || reg.registrationNo,
        certificateCode: reg.certificateCode || cleanCode,
        issuedAt: reg.certificateIssuedAt
          ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(reg.certificateIssuedAt)
          : '-',
      };
    } else {
      const mem = await prisma.competitionTeamMember.findFirst({
        where: {
          certificateCode: cleanCode,
          certificateIssued: true,
          event: { slug: cleanSlug },
        },
        include: {
          event: true,
          branch: true,
          registration: true,
        },
      });
      if (mem) {
        verified = {
          eventName: mem.event.name,
          eventYear: mem.event.year,
          eventSlug: mem.event.slug,
          participantName: mem.fullName,
          nisnMasked: maskNisn(mem.nisn),
          schoolName: mem.registration.schoolName,
          branchName: mem.branch.name,
          teamName: mem.registration.teamName,
          awardLabel: mem.registration.awardLabel,
          certificateNumber: mem.certificateNumber || mem.registration.registrationNo,
          certificateCode: mem.certificateCode || cleanCode,
          issuedAt: mem.certificateIssuedAt
            ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(
                mem.certificateIssuedAt
              )
            : '-',
        };
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-12 px-4">
        <div className="max-w-xl mx-auto">
          {verified ? (
            <div className="rounded-3xl bg-white border-2 border-emerald-200 shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-brand-night to-brand-blue-dark text-white p-6 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <p className="text-xs font-bold uppercase tracking-widest text-brand-gold-light">
                  Sertifikat Resmi Terverifikasi
                </p>
                <h1 className="text-xl font-bold">{verified.eventName}</h1>
              </div>
              <div className="p-6 space-y-3 text-sm">
                <Row label="Nomor Sertifikat" value={verified.certificateNumber} mono />
                <Row label="Kode Verifikasi" value={verified.certificateCode} mono />
                <Row label="Nama Penerima" value={verified.participantName} bold />
                <Row label="NISN" value={verified.nisnMasked} mono />
                <Row label="Asal Sekolah" value={verified.schoolName || '-'} />
                <Row label="Cabang / Bidang" value={verified.branchName} />
                {verified.teamName && <Row label="Nama Tim" value={verified.teamName} />}
                <Row label="Predikat / Capaian" value={verified.awardLabel} bold />
                <Row label="Tanggal Terbit" value={verified.issuedAt} />

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
                    <Award className="w-4 h-4" /> Diterbitkan oleh SMA Negeri 1 Gianyar
                  </span>
                  <Link
                    href={`/kegiatan/${verified.eventSlug}`}
                    className="inline-flex items-center gap-1 text-brand-blue font-bold hover:underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Halaman Kegiatan
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border-2 border-rose-200 shadow-lg p-8 text-center space-y-3">
              <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
              <h1 className="text-xl font-bold text-slate-900">
                Sertifikat Tidak Ditemukan / Tidak Valid
              </h1>
              <p className="text-sm text-slate-600">
                Kode verifikasi <span className="font-mono font-bold">{cleanCode}</span> tidak
                terdaftar atau sertifikat belum diterbitkan oleh panitia kegiatan.
              </p>
              <Link
                href={`/kegiatan/${cleanSlug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-night text-white text-xs font-bold"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Halaman Kegiatan
              </Link>
            </div>
          )}
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}

function Row({
  label,
  value,
  bold,
  mono,
}: {
  label: string;
  value: string;
  bold?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 py-1.5 border-b border-slate-100">
      <span className="text-xs font-semibold text-slate-500">{label}</span>
      <span
        className={`text-slate-900 ${bold ? 'font-bold' : 'font-medium'} ${
          mono ? 'font-mono text-xs' : ''
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function maskNisn(nisn: string): string {
  const s = String(nisn || '').trim();
  if (s.length < 6) return s;
  return `${s.slice(0, 3)}****${s.slice(-3)}`;
}
