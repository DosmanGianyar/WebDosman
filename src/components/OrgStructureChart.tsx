'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, Building2, GraduationCap, Users, X } from 'lucide-react';
import OrgPeriodHistoryBar from '@/components/OrgPeriodHistoryBar';
import type { OrgMember, OrgStructureData } from '@/lib/orgStructure';

interface OrgStructureChartProps {
  data: OrgStructureData;
}

function isGroupPhoto(member: OrgMember): boolean {
  const lower = `${member.id} ${member.roleTitle}`.toLowerCase();
  return (
    lower.includes('guru') ||
    lower.includes('staf') ||
    lower.includes('tu') ||
    lower.includes('peserta') ||
    lower.includes('siswa')
  );
}

function OrgCard({
  member,
  variant = 'default',
  onSelect,
}: {
  member: OrgMember;
  variant?: 'principal' | 'default' | 'support' | 'students';
  onSelect: (m: OrgMember) => void;
}) {
  const groupMode = variant === 'students' || (variant === 'support' && isGroupPhoto(member));

  return (
    <div
      onClick={() => onSelect(member)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(member);
        }
      }}
      className={`group relative rounded-2xl bg-white border transition-all duration-300 cursor-pointer flex flex-col items-center text-center overflow-hidden ${
        variant === 'principal'
          ? 'border-brand-blue/40 ring-2 ring-brand-gold/30 shadow-[0_20px_48px_-14px_rgba(1,95,145,0.22)] hover:-translate-y-1 p-6 sm:p-7 max-w-md w-full mx-auto'
          : 'border-slate-200/90 shadow-[0_12px_30px_-12px_rgba(6,26,46,0.10)] hover:border-brand-blue/45 hover:-translate-y-1 hover:shadow-[0_18px_40px_-12px_rgba(1,146,220,0.20)] px-3.5 py-5 sm:px-4 h-full'
      }`}
    >
      {/* Top gradient trim */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${
          variant === 'principal'
            ? 'bg-gradient-to-r from-brand-blue-dark via-brand-gold to-brand-blue'
            : 'bg-gradient-to-r from-brand-blue via-brand-blue-light to-brand-gold/70'
        }`}
      />

      {/* Role Pill */}
      <span
        className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] mb-4 ${
          variant === 'principal'
            ? 'bg-gradient-to-r from-brand-gold-dark via-brand-gold to-brand-gold-light text-brand-ink shadow-sm'
            : 'bg-brand-gold/20 text-brand-night border border-brand-gold-dark/30'
        }`}
      >
        {variant === 'principal' && <Award className="w-3.5 h-3.5" />}
        <span>{member.roleTitle || 'Jabatan'}</span>
      </span>

      {/* Photo */}
      {groupMode ? (
        <div className="w-full aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 mb-4 shadow-sm">
          <img
            src={member.photoUrl || '/images/logo-dosman.webp?v=2'}
            alt={member.name || member.roleTitle}
            className={`w-full h-full ${
              variant === 'students' ? 'object-contain bg-white p-2' : 'object-cover'
            } group-hover:scale-105 transition-transform duration-500`}
          />
        </div>
      ) : (
        <div
          className={`relative rounded-full p-1 bg-gradient-to-br from-brand-blue via-brand-gold to-brand-blue-dark shadow-md mb-4 ${
            variant === 'principal' ? 'w-28 h-28 sm:w-32 sm:h-32' : 'w-24 h-24 sm:w-28 sm:h-28'
          }`}
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-slate-100 ring-2 ring-white">
            <img
              src={member.photoUrl || '/images/logo-dosman.webp?v=2'}
              alt={member.name || member.roleTitle}
              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        </div>
      )}

      {/* Name, NIP & Detail */}
      <div className="space-y-1 flex-1 flex flex-col justify-between w-full">
        <div className="space-y-1">
          <h3
            title={member.name || undefined}
            className={`font-bold text-brand-night leading-snug group-hover:text-brand-blue transition-colors whitespace-nowrap truncate ${
              variant === 'principal'
                ? 'text-base sm:text-lg'
                : (member.name || '').length > 24
                  ? 'text-[13px] xl:text-[13.5px] tracking-tight'
                  : 'text-[13.5px] xl:text-sm'
            }`}
          >
            {member.name || '-'}
          </h3>
          {member.nip && (
            <p className="text-[11.5px] font-semibold text-brand-blue-dark tabular-nums">
              {member.nip}
            </p>
          )}
          {member.detail && (
            <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 pt-1">
              {member.detail}
            </p>
          )}
        </div>

        {member.link && (
          <div className="pt-3 mt-2 border-t border-slate-100">
            <Link
              href={member.link}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue-dark hover:text-brand-blue"
            >
              <span>Lihat Profil Lengkap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrgStructureChart({ data }: OrgStructureChartProps) {
  const [selected, setSelected] = useState<OrgMember | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('current');

  const archives = data.archives || [];
  const selectedArchive =
    selectedPeriodId !== 'current'
      ? archives.find((a) => a.id === selectedPeriodId) || null
      : null;

  const activeData: OrgStructureData = selectedArchive
    ? {
        ...data,
        title: selectedArchive.title || data.title,
        subtitle: selectedArchive.subtitle || data.subtitle,
        academicYear: selectedArchive.academicYear,
        principal: selectedArchive.principal,
        vicePrincipals: selectedArchive.vicePrincipals,
        supportUnits: selectedArchive.supportUnits,
        studentsUnit: selectedArchive.studentsUnit,
      }
    : data;

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#F4F9FF] via-white to-[#F7FBFF] border border-slate-200/90 shadow-[0_24px_60px_-18px_rgba(6,26,46,0.10)] overflow-hidden p-4 sm:p-6 lg:p-8">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-patra-light opacity-50"
        style={{
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 82%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 82%)',
        }}
      />

      {/* Watermark Logo Halus di Tengah */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.045]"
      >
        <img
          src="/images/logo-dosman.webp?v=2"
          alt=""
          className="w-[420px] max-w-[70%] h-auto object-contain"
        />
      </div>

      <div className="relative space-y-6">
        {/* Header Bagan */}
        <div className="text-center max-w-3xl mx-auto space-y-2.5 pb-2">
          <div className="flex items-center justify-center gap-3">
            <img
              src="/images/logo-dosman.webp?v=2"
              alt="Logo SMA Negeri 1 Gianyar"
              className="h-14 sm:h-16 w-auto object-contain drop-shadow-sm"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.2em] bg-brand-blue/10 text-brand-blue-dark border border-brand-blue/20">
            <Building2 className="w-3.5 h-3.5 text-brand-blue" />
            <span>{activeData.academicYear}</span>
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-brand-night tracking-tight">
            {activeData.title}
          </h1>
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-brand-blue-dark">
            {activeData.subtitle}
          </p>
          <div className="ornament-divider-light justify-center pt-1">
            <span />
          </div>
          <OrgPeriodHistoryBar
            currentLabel={data.academicYear}
            archives={archives.map((a) => ({ id: a.id, label: a.academicYear }))}
            selectedId={selectedArchive ? selectedArchive.id : 'current'}
            onSelect={(id) => {
              setSelected(null);
              setSelectedPeriodId(id);
            }}
          />
        </div>

        {/* LEVEL 1: KEPALA SEKOLAH */}
        <div className="flex flex-col items-center">
          <OrgCard member={activeData.principal} variant="principal" onSelect={setSelected} />
          {/* Garis Penghubung Vertikal ke Wakasek */}
          <div aria-hidden="true" className="w-0.5 h-8 bg-gradient-to-b from-brand-blue to-brand-gold-dark" />
        </div>

        {/* LEVEL 2: WAKIL KEPALA SEKOLAH */}
        {activeData.vicePrincipals.length > 0 && (
          <div className="relative">
            {/* Garis Horizontal Penghubung Desktop */}
            {activeData.vicePrincipals.length > 1 && (
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-0 left-[12.5%] right-[12.5%] h-0.5 bg-gradient-to-r from-brand-blue/40 via-brand-blue to-brand-blue/40"
              />
            )}
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                activeData.vicePrincipals.length === 3
                  ? 'lg:grid-cols-3'
                  : activeData.vicePrincipals.length === 2
                  ? 'lg:grid-cols-2 max-w-3xl mx-auto'
                  : 'lg:grid-cols-4'
              } gap-4 lg:pt-6`}
            >
              {activeData.vicePrincipals.map((vp) => (
                <div key={vp.id} className="relative">
                  <div
                    aria-hidden="true"
                    className="hidden lg:block absolute -top-6 left-1/2 -translate-x-1/2 w-0.5 h-6 bg-brand-blue/70"
                  />
                  <OrgCard member={vp} variant="default" onSelect={setSelected} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Garis Penghubung Vertikal ke Unit Fungsional */}
        <div className="flex justify-center">
          <div aria-hidden="true" className="w-0.5 h-8 bg-gradient-to-b from-brand-blue/70 to-brand-gold-dark" />
        </div>

        {/* LEVEL 3: KOORDINATOR BK, GURU-GURU, STAF TU */}
        {activeData.supportUnits.length > 0 && (
          <div className="relative">
            {activeData.supportUnits.length > 1 && (
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-0 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-brand-blue/40 via-brand-gold-dark to-brand-blue/40"
              />
            )}
            <div
              className={`grid grid-cols-1 ${
                activeData.supportUnits.length === 2
                  ? 'md:grid-cols-2 max-w-3xl mx-auto'
                  : 'md:grid-cols-3'
              } gap-5 md:pt-6`}
            >
              {activeData.supportUnits.map((unit) => (
                <div key={unit.id} className="relative">
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute -top-6 left-1/2 -translate-x-1/2 w-0.5 h-6 bg-brand-gold-dark/70"
                  />
                  <OrgCard member={unit} variant="support" onSelect={setSelected} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Garis Penghubung Vertikal ke Peserta Didik */}
        <div className="flex justify-center">
          <div aria-hidden="true" className="w-0.5 h-8 bg-gradient-to-b from-brand-gold-dark to-brand-blue" />
        </div>

        {/* LEVEL 4: PESERTA DIDIK */}
        <div className="max-w-sm mx-auto">
          <OrgCard member={activeData.studentsUnit} variant="students" onSelect={setSelected} />
        </div>

        <p className="text-center text-xs text-slate-500 pt-2">
          Klik kartu mana pun untuk melihat detail peran &amp; informasi lengkap.
        </p>
      </div>

      {/* Modal Detail Anggota Struktur */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-brand-night/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-w-md w-full rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-brand-blue-dark via-brand-gold to-brand-blue" />
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Tutup detail"
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-brand-night hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-7 text-center space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.16em] bg-brand-gold/20 text-brand-night border border-brand-gold-dark/30">
                {selected.id === 'peserta-didik' ? (
                  <GraduationCap className="w-3.5 h-3.5" />
                ) : (
                  <Users className="w-3.5 h-3.5" />
                )}
                <span>{selected.roleTitle}</span>
              </span>

              <div className="flex justify-center">
                {isGroupPhoto(selected) ? (
                  <img
                    src={selected.photoUrl || '/images/logo-dosman.webp?v=2'}
                    alt={selected.name}
                    className="w-full max-h-56 object-contain rounded-2xl border border-slate-200 bg-slate-50"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full p-1 bg-gradient-to-br from-brand-blue via-brand-gold to-brand-blue-dark shadow-lg">
                    <img
                      src={selected.photoUrl || '/images/logo-dosman.webp?v=2'}
                      alt={selected.name}
                      className="w-full h-full rounded-full object-cover object-top bg-slate-100 ring-2 ring-white"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <h3 className="font-display font-bold text-xl text-brand-night">
                  {selected.name}
                </h3>
                {selected.nip && (
                  <p className="text-xs font-bold text-brand-blue-dark">{selected.nip}</p>
                )}
              </div>

              {selected.detail && (
                <p className="text-sm text-slate-600 leading-relaxed bg-[#F4F9FF] border border-brand-blue/15 rounded-2xl p-4">
                  {selected.detail}
                </p>
              )}

              {selected.link && (
                <Link
                  href={selected.link}
                  onClick={() => setSelected(null)}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-brand-blue hover:bg-brand-night text-white text-sm font-bold transition-colors"
                >
                  <span>Buka Halaman Terkait</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
