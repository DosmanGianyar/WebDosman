'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Award, Layers, ShieldCheck, Users, ArrowRight, X } from 'lucide-react';
import type { StudentOrgData, StudentOrgMember } from '@/lib/studentOrg';

interface PembinaOsisChartProps {
  data: StudentOrgData;
  staffPhotoMap: Record<string, string>;
}

interface AdvisorPreview {
  roleTitle: string;
  name: string;
  subtitle: string;
  photoUrl: string;
}

const TITLES_REGEX =
  /\b(prof|dr|drs|dra|ir|h|hj|s\s*\.?\s*pd|m\s*\.?\s*pd|s\s*\.?\s*kom|m\s*\.?\s*kom|s\s*\.?\s*si|m\s*\.?\s*si|s\s*\.?\s*ag|m\s*\.?\s*ag|s\s*\.?\s*e|m\s*\.?\s*m|s\s*\.?\s*h|m\s*\.?\s*h|s\s*\.?\s*sn|m\s*\.?\s*sn|s\s*\.?\s*or|s\s*\.?\s*s|m\s*\.?\s*hum|s\s*\.?\s*sos|s\s*\.?\s*psi|m\s*\.?\s*psi|s\s*\.?\s*t|m\s*\.?\s*t|s\s*\.?\s*ak|a\s*\.?\s*md|gr|st|sh|se)\b/gi;

function normName(name: string): string {
  return name
    .toLowerCase()
    .replace(TITLES_REGEX, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'D';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function AdvisorCard({
  roleTitle,
  name,
  subtitle,
  photoUrl,
  highlight = false,
  onSelect,
}: {
  roleTitle: string;
  name: string;
  subtitle: string;
  photoUrl: string;
  highlight?: boolean;
  onSelect: (p: AdvisorPreview) => void;
}) {
  return (
    <div
      onClick={() => onSelect({ roleTitle, name, subtitle, photoUrl })}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect({ roleTitle, name, subtitle, photoUrl });
        }
      }}
      className={`group relative rounded-2xl bg-white border transition-all cursor-pointer flex flex-col items-center text-center overflow-hidden p-5 ${
        highlight
          ? 'border-brand-blue/45 ring-2 ring-brand-gold/40 shadow-[0_18px_40px_-14px_rgba(1,95,145,0.22)] hover:-translate-y-1 max-w-xs w-full mx-auto'
          : 'border-slate-200/90 shadow-xs hover:shadow-md hover:border-brand-blue/40 hover:-translate-y-0.5 h-full'
      }`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${
          highlight
            ? 'bg-gradient-to-r from-brand-blue-dark via-brand-gold to-brand-blue'
            : 'bg-gradient-to-r from-brand-blue to-brand-gold/80'
        }`}
      />

      <span
        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider mb-3.5 ${
          highlight
            ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow-xs'
            : 'bg-brand-blue/10 text-brand-blue-dark border border-brand-blue/20'
        }`}
      >
        {highlight && <Award className="w-3 h-3" />}
        <span>{roleTitle}</span>
      </span>

      <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-slate-200 bg-gradient-to-br from-slate-100 to-sky-50 mb-3 flex items-center justify-center shrink-0">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={name}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <span className="font-display text-lg font-bold text-brand-blue-dark">
            {getInitials(name)}
          </span>
        )}
      </div>

      <h3 className="text-sm sm:text-[15px] font-bold text-brand-night leading-snug">{name}</h3>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5 font-medium">{subtitle}</p>}
    </div>
  );
}

export default function PembinaOsisChart({ data, staffPhotoMap }: PembinaOsisChartProps) {
  const [selected, setSelected] = useState<AdvisorPreview | null>(null);

  const resolvePhoto = (member: StudentOrgMember | { name: string; photoUrl?: string }): string => {
    if (member.photoUrl) return member.photoUrl;
    return staffPhotoMap[normName(member.name)] || '';
  };

  const leadAdvisors = data.advisors.filter((a) =>
    /penanggung\s*jawab|kepala\s*sekolah|^pembina(\s+osis)?$/i.test(a.roleTitle.trim())
  );
  const viceAdvisors = data.advisors.filter((a) => /wakil\s*pembina/i.test(a.roleTitle.trim()));
  const otherAdvisors = data.advisors.filter(
    (a) => !leadAdvisors.includes(a) && !viceAdvisors.includes(a)
  );
  const sekbidAdvisors = data.divisions.filter((d) => Boolean(d.advisorName && d.advisorName.trim()));

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm text-center space-y-3">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 p-2 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.logoUrl || '/images/logo-dosman.webp?v=2'}
              alt="Pembina OSIS"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
        <span className="inline-flex items-center rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
          {data.period}
        </span>
        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-night tracking-tight">
          Pembina OSIS SMA Negeri 1 Gianyar
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-brand-blue-dark">
          Pimpinan, Pengarah &amp; Pembina Seksi Bidang OSIS • Widya Wahana Bhakti
        </p>
        <div className="pt-1 flex flex-wrap justify-center gap-2">
          <Link
            href="/halaman/pengurus-osis"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue-dark text-white px-4 py-1.5 text-xs font-bold hover:bg-brand-night transition-colors"
          >
            <span>Lihat Bagan Pengurus OSIS</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Hierarki Pembina */}
      <section className="space-y-0">
        {leadAdvisors.length > 0 && (
          <div className="space-y-0">
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                <ShieldCheck className="w-4 h-4 text-brand-blue" />
                <span>Pembina Utama</span>
              </div>
              <div className="flex flex-wrap justify-center gap-4">
                {leadAdvisors.map((adv) => (
                  <AdvisorCard
                    key={adv.id}
                    roleTitle={adv.roleTitle}
                    name={adv.name}
                    subtitle={adv.className}
                    photoUrl={resolvePhoto(adv)}
                    highlight
                    onSelect={setSelected}
                  />
                ))}
              </div>
            </div>
            {(viceAdvisors.length > 0 || otherAdvisors.length > 0 || sekbidAdvisors.length > 0) && (
              <div className="flex justify-center">
                <div className="w-0.5 h-8 bg-gradient-to-b from-brand-gold to-brand-blue/40" />
              </div>
            )}
          </div>
        )}

        {viceAdvisors.length > 0 && (
          <div className="space-y-0">
            <div className="max-w-5xl mx-auto border-t-2 border-brand-blue/25 pt-5 space-y-3">
              <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                <Users className="w-4 h-4 text-brand-blue" />
                <span>Wakil Pembina</span>
              </div>
              <div
                className={`grid gap-4 ${
                  viceAdvisors.length <= 2
                    ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {viceAdvisors.map((adv) => (
                  <AdvisorCard
                    key={adv.id}
                    roleTitle={adv.roleTitle}
                    name={adv.name}
                    subtitle={adv.className}
                    photoUrl={resolvePhoto(adv)}
                    onSelect={setSelected}
                  />
                ))}
              </div>
            </div>
            {(otherAdvisors.length > 0 || sekbidAdvisors.length > 0) && (
              <div className="flex justify-center">
                <div className="w-0.5 h-8 bg-brand-blue/35" />
              </div>
            )}
          </div>
        )}

        {otherAdvisors.length > 0 && (
          <div className="space-y-0">
            <div className="max-w-5xl mx-auto border-t-2 border-brand-blue/25 pt-5 space-y-3">
              <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                <Users className="w-4 h-4 text-brand-blue" />
                <span>Pengarah, Sekretaris &amp; Bendahara Pembina</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {otherAdvisors.map((adv) => (
                  <AdvisorCard
                    key={adv.id}
                    roleTitle={adv.roleTitle}
                    name={adv.name}
                    subtitle={adv.className}
                    photoUrl={resolvePhoto(adv)}
                    onSelect={setSelected}
                  />
                ))}
              </div>
            </div>
            {sekbidAdvisors.length > 0 && (
              <div className="flex justify-center">
                <div className="w-0.5 h-8 bg-brand-blue/35" />
              </div>
            )}
          </div>
        )}

        {sekbidAdvisors.length > 0 && (
          <div className="border-t-2 border-brand-blue/25 pt-6 space-y-5">
            <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
              <Layers className="w-4 h-4 text-brand-blue" />
              <span>Pembina Seksi Bidang OSIS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sekbidAdvisors.map((div) => {
                const advisorName = div.advisorName || '';
                const photoUrl = resolvePhoto({ name: advisorName });
                return (
                  <div
                    key={div.id}
                    onClick={() =>
                      setSelected({
                        roleTitle: `Pembina ${div.name}`,
                        name: advisorName,
                        subtitle: div.focus,
                        photoUrl,
                      })
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected({
                          roleTitle: `Pembina ${div.name}`,
                          name: advisorName,
                          subtitle: div.focus,
                          photoUrl,
                        });
                      }
                    }}
                    className="rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md hover:border-brand-blue/40 transition-all cursor-pointer overflow-hidden flex flex-col"
                  >
                    <div className="bg-gradient-to-r from-brand-night to-brand-blue-dark px-4 py-3 text-white">
                      <div className="font-display text-sm font-bold">{div.name}</div>
                      {div.focus && (
                        <p className="text-[11px] text-sky-100/90 mt-0.5 leading-snug line-clamp-2">
                          {div.focus}
                        </p>
                      )}
                    </div>
                    <div className="p-4 flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center">
                        {photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={photoUrl}
                            alt={advisorName}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <span className="text-xs font-bold text-brand-blue-dark">
                            {getInitials(advisorName)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-brand-blue-dark">
                          Pembina {div.name}
                        </div>
                        <div className="text-sm font-bold text-slate-900 leading-snug">
                          {advisorName}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-w-sm w-full bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 text-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Tutup"
              className="absolute top-4 right-4 rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-28 h-28 rounded-full mx-auto overflow-hidden border-2 border-brand-blue/30 bg-slate-100 flex items-center justify-center">
              {selected.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selected.photoUrl}
                  alt={selected.name}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <span className="font-display text-2xl font-bold text-brand-blue-dark">
                  {getInitials(selected.name)}
                </span>
              )}
            </div>
            <span className="inline-block rounded-full bg-brand-blue/10 text-brand-blue-dark px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              {selected.roleTitle}
            </span>
            <h3 className="font-display text-xl font-extrabold text-brand-night">
              {selected.name}
            </h3>
            {selected.subtitle && (
              <p className="text-sm text-slate-500 font-medium">{selected.subtitle}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
