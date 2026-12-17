'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Award, ShieldCheck, Users, Layers, ArrowRight, X, ClipboardList, Calendar, FileText } from 'lucide-react';
import StaffPortraitAvatar from '@/components/StaffPortraitAvatar';
import OrgPeriodHistoryBar from '@/components/OrgPeriodHistoryBar';
import type { StudentOrgData, StudentOrgMember } from '@/lib/studentOrg';

interface StudentOrgChartProps {
  data: StudentOrgData;
  showAdvisors?: boolean;
  staffPhotoMap?: Record<string, string>;
}

const TITLES_REGEX =
  /\b(prof|dr|drs|dra|ir|h|hj|s\s*\.?\s*pd|m\s*\.?\s*pd|s\s*\.?\s*kom|m\s*\.?\s*kom|s\s*\.?\s*si|m\s*\.?\s*si|s\s*\.?\s*ag|m\s*\.?\s*ag|s\s*\.?\s*e|m\s*\.?\s*m|s\s*\.?\s*h|m\s*\.?\s*h|s\s*\.?\s*sn|m\s*\.?\s*sn|s\s*\.?\s*or|s\s*\.?\s*s|m\s*\.?\s*hum|s\s*\.?\s*sos|s\s*\.?\s*psi|m\s*\.?\s*psi|s\s*\.?\s*t|m\s*\.?\s*t|s\s*\.?\s*ak|a\s*\.?\s*md|gr|st|sh|se)\b/gi;

function normStaffKey(name: string): string {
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

function MemberCard({
  member,
  highlight = false,
  onSelect,
}: {
  member: StudentOrgMember;
  highlight?: boolean;
  onSelect: (m: StudentOrgMember) => void;
}) {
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
        <span>{member.roleTitle || 'Pengurus'}</span>
      </span>

      <div className="mb-3">
        <StaffPortraitAvatar name={member.name || 'D'} photoUrl={member.photoUrl} sizeClass="w-20 h-20" />
      </div>

      <h3 className="text-sm sm:text-[15px] font-bold text-brand-night leading-snug">
        {member.name || 'Belum Diisi'}
      </h3>
      {member.className && (
        <p className="text-xs text-slate-500 mt-0.5 font-medium">{member.className}</p>
      )}
    </div>
  );
}

export default function StudentOrgChart({
  data,
  showAdvisors = false,
  staffPhotoMap = {},
}: StudentOrgChartProps) {
  const [selected, setSelected] = useState<StudentOrgMember | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('current');
  const [rosterSearch, setRosterSearch] = useState<string>('');

  const archives = data.archives || [];
  const selectedArchive =
    selectedPeriodId !== 'current'
      ? archives.find((a) => a.id === selectedPeriodId) || null
      : null;

  const activeData: StudentOrgData = selectedArchive
    ? {
        ...data,
        title: selectedArchive.title || data.title,
        subtitle: selectedArchive.subtitle || data.subtitle,
        period: selectedArchive.period,
        description: selectedArchive.description ?? data.description,
        logoUrl: selectedArchive.logoUrl || data.logoUrl,
        advisors: selectedArchive.advisors,
        executives: selectedArchive.executives,
        divisions: selectedArchive.divisions,
        rosterMembers: selectedArchive.rosterMembers || [],
        workPrograms: selectedArchive.workPrograms || [],
        workProgramPdfUrl: selectedArchive.workProgramPdfUrl || '',
        workProgramPdfName: selectedArchive.workProgramPdfName || '',
      }
    : data;

  const rosterMembers = Array.isArray(activeData.rosterMembers) ? activeData.rosterMembers : [];
  const workPrograms = Array.isArray(activeData.workPrograms)
    ? activeData.workPrograms.filter((wp) => String(wp.title || '').trim() || String(wp.description || '').trim())
    : [];
  const filteredRoster = rosterSearch.trim()
    ? rosterMembers.filter(
        (m) =>
          m.name.toLowerCase().includes(rosterSearch.trim().toLowerCase()) ||
          (m.className || '').toLowerCase().includes(rosterSearch.trim().toLowerCase())
      )
    : rosterMembers;

  const enrichedAdvisors = activeData.advisors.map((a) => ({
    ...a,
    photoUrl: a.photoUrl || staffPhotoMap[normStaffKey(a.name)] || '',
  }));

  const ketuaList = activeData.executives.filter((e) => e.tier === 'ketua');
  const wakilList = activeData.executives.filter((e) => e.tier === 'wakil');
  const bphList = activeData.executives.filter((e) => e.tier !== 'ketua' && e.tier !== 'wakil');

  // Pisahkan Pembina Utama (Kepala Sekolah) dari Wakil Pembina / Pengarah agar bagan lebih hierarkis
  const leadAdvisors = enrichedAdvisors.filter((a) =>
    /penanggung\s*jawab|kepala\s*sekolah|^pembina(\s+osis|\s+mpk)?$/i.test(a.roleTitle.trim())
  );
  const supportAdvisors = enrichedAdvisors.filter((a) => !leadAdvisors.includes(a));

  const isMpk = data.orgType === 'mpk';
  const isEkstra = data.orgType === 'ekstra';

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm text-center space-y-3">
        <OrgPeriodHistoryBar
          currentLabel={data.period}
          archives={archives.map((a) => ({ id: a.id, label: a.period }))}
          selectedId={selectedArchive ? selectedArchive.id : 'current'}
          onSelect={(id) => {
            setSelected(null);
            setSelectedPeriodId(id);
          }}
        />
        <div className="flex justify-center pt-1">
          <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 p-2 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeData.logoUrl || '/images/logo-dosman.webp?v=2'}
              alt={activeData.title}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
        <span className="inline-flex items-center rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
          {activeData.period}
        </span>
        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-night tracking-tight">
          {activeData.title}
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-brand-blue-dark">{activeData.subtitle}</p>
        {activeData.description && (
          <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {activeData.description}
          </p>
        )}
        {!isMpk && !isEkstra && !showAdvisors && (
          <div className="pt-1 flex justify-center">
            <Link
              href="/halaman/pembina-osis"
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-blue/25 bg-brand-blue/5 text-brand-blue-dark px-4 py-1.5 text-xs font-bold hover:bg-brand-blue/15 transition-colors"
            >
              <span>Lihat Struktur Pembina OSIS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* BAGAN ORGANISASI */}
      <section className="space-y-0">
        {/* Level 1: Pembina Utama & Pengarah (hanya tampil jika showAdvisors aktif) */}
        {showAdvisors && enrichedAdvisors.length > 0 && (
          <div className="space-y-0">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                <ShieldCheck className="w-4 h-4 text-brand-blue" />
                <span>
                  {isEkstra
                    ? 'Guru Pembina Ekstrakurikuler'
                    : `Pimpinan & Pembina ${isMpk ? 'MPK' : 'OSIS'}`}
                </span>
              </div>

              {leadAdvisors.length > 0 && (
                <div className="flex flex-wrap justify-center gap-4">
                  {leadAdvisors.map((adv) => (
                    <div key={adv.id} className="w-full max-w-xs">
                      <MemberCard member={adv} onSelect={setSelected} />
                    </div>
                  ))}
                </div>
              )}

              {supportAdvisors.length > 0 && (
                <>
                  {leadAdvisors.length > 0 && (
                    <div className="flex justify-center">
                      <div className="w-0.5 h-6 bg-brand-blue/35" />
                    </div>
                  )}
                  <div className="max-w-5xl mx-auto border-t-2 border-brand-blue/20 pt-5">
                    <div
                      className={`grid gap-3.5 ${
                        supportAdvisors.length === 1
                          ? 'grid-cols-1 max-w-xs mx-auto'
                          : supportAdvisors.length === 2
                            ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto'
                            : supportAdvisors.length === 3
                              ? 'grid-cols-1 sm:grid-cols-3 max-w-4xl mx-auto'
                              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                      }`}
                    >
                      {supportAdvisors.map((adv) => (
                        <MemberCard key={adv.id} member={adv} onSelect={setSelected} />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Connector Line */}
            <div className="flex justify-center">
              <div className="w-0.5 h-8 bg-gradient-to-b from-brand-blue/50 to-brand-gold" />
            </div>
          </div>
        )}

        {/* Level 2: Ketua Umum */}
        {ketuaList.length > 0 && (
          <div className="space-y-0">
            <div className="flex flex-wrap justify-center gap-4">
              {ketuaList.map((ketua) => (
                <MemberCard key={ketua.id} member={ketua} highlight onSelect={setSelected} />
              ))}
            </div>
            {(wakilList.length > 0 || bphList.length > 0 || activeData.divisions.length > 0) && (
              <div className="flex justify-center">
                <div className="w-0.5 h-8 bg-gradient-to-b from-brand-gold to-brand-blue/50" />
              </div>
            )}
          </div>
        )}

        {/* Level 3: Wakil Ketua */}
        {wakilList.length > 0 && (
          <div className="space-y-0">
            <div className="max-w-3xl mx-auto border-t-2 border-brand-blue/25 pt-5">
              <div
                className={`grid gap-4 ${
                  wakilList.length === 1
                    ? 'grid-cols-1 max-w-xs mx-auto'
                    : wakilList.length === 2
                      ? 'grid-cols-1 sm:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-3'
                }`}
              >
                {wakilList.map((w) => (
                  <MemberCard key={w.id} member={w} onSelect={setSelected} />
                ))}
              </div>
            </div>
            {(bphList.length > 0 || activeData.divisions.length > 0) && (
              <div className="flex justify-center">
                <div className="w-0.5 h-8 bg-brand-blue/35" />
              </div>
            )}
          </div>
        )}

        {/* Level 4: Sekretaris & Bendahara (BPH) */}
        {bphList.length > 0 && (
          <div className="space-y-0">
            <div className="max-w-4xl mx-auto border-t-2 border-brand-blue/25 pt-5 space-y-3">
              <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                <Users className="w-4 h-4 text-brand-blue" />
                <span>Sekretaris &amp; Bendahara</span>
              </div>
              <div
                className={`grid gap-4 ${
                  bphList.length === 1
                    ? 'grid-cols-1 max-w-xs mx-auto'
                    : bphList.length === 2
                      ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {bphList.map((m) => (
                  <MemberCard key={m.id} member={m} onSelect={setSelected} />
                ))}
              </div>
            </div>
            {activeData.divisions.length > 0 && (
              <div className="flex justify-center">
                <div className="w-0.5 h-8 bg-brand-blue/35" />
              </div>
            )}
          </div>
        )}

        {/* Level 5: Seksi Bidang (OSIS) / Komisi (MPK) */}
        {activeData.divisions.length > 0 && (
          <div className="border-t-2 border-brand-blue/25 pt-6 space-y-5">
            <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
              <Layers className="w-4 h-4 text-brand-blue" />
              <span>
                {isMpk
                  ? 'Komisi-Komisi MPK'
                  : isEkstra
                    ? 'Divisi / Bidang & Anggota'
                    : 'Seksi Bidang OSIS'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {activeData.divisions.map((div) => (
                <div
                  key={div.id}
                  className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden flex flex-col"
                >
                  <div className="bg-gradient-to-r from-brand-night to-brand-blue-dark px-5 py-3.5 text-white">
                    <h3 className="font-display text-base font-bold">{div.name}</h3>
                    {div.focus && (
                      <p className="text-xs text-sky-100/90 mt-0.5 leading-snug">{div.focus}</p>
                    )}
                    {div.advisorName && (
                      <p className="text-[11px] text-amber-200 font-semibold mt-1.5">
                        Pembina: {div.advisorName}
                      </p>
                    )}
                  </div>

                  <div className="p-4 space-y-3 flex-1">
                    {/* Koordinator */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelected({
                          id: `${div.id}-coord`,
                          roleTitle: `${div.coordinatorRole || 'Koordinator'} • ${div.name}`,
                          name: div.coordinatorName || 'Belum Diisi',
                          className: div.coordinatorClass || '',
                          photoUrl: div.coordinatorPhoto || '',
                        })
                      }
                      className="w-full text-left flex items-center gap-3 rounded-xl bg-sky-50/80 border border-sky-100 p-3 hover:border-brand-blue/40 hover:bg-sky-50 transition-colors cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-full overflow-hidden bg-white border border-sky-200 flex items-center justify-center shrink-0">
                        {div.coordinatorPhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={div.coordinatorPhoto}
                            alt={div.coordinatorName}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <span className="text-xs font-bold text-brand-blue-dark">
                            {getInitials(div.coordinatorName || 'K')}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-brand-blue-dark">
                          {div.coordinatorRole || 'Koordinator'}
                        </div>
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {div.coordinatorName || 'Belum Diisi'}
                        </div>
                        {div.coordinatorClass && (
                          <div className="text-[11px] text-slate-500">{div.coordinatorClass}</div>
                        )}
                      </div>
                    </button>

                    {/* Anggota */}
                    {div.members.length > 0 && (
                      <ul className="divide-y divide-slate-100 text-xs">
                        {div.members.map((m) => (
                          <li key={m.id}>
                            <button
                              type="button"
                              onClick={() =>
                                setSelected({
                                  id: m.id,
                                  roleTitle: `${m.roleTitle || 'Anggota'} • ${div.name}`,
                                  name: m.name,
                                  className: m.className || '',
                                  photoUrl: m.photoUrl || '',
                                })
                              }
                              className="w-full text-left py-2 flex items-center justify-between gap-2.5 hover:bg-slate-50 rounded-lg px-1.5 -mx-1.5 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                                  {m.photoUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={m.photoUrl}
                                      alt={m.name}
                                      className="w-full h-full object-cover object-top"
                                    />
                                  ) : (
                                    <span className="text-[10px] font-bold text-slate-500">
                                      {getInitials(m.name || 'A')}
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-800 truncate">{m.name}</div>
                                  {m.roleTitle && (
                                    <div className="text-[11px] text-slate-500">{m.roleTitle}</div>
                                  )}
                                </div>
                              </div>
                              {m.className && (
                                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                  {m.className}
                                </span>
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Level 6: Daftar Anggota Ekstrakurikuler (dengan Foto Profil) */}
        {rosterMembers.length > 0 && (
          <div className="border-t-2 border-brand-blue/25 pt-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                <Users className="w-4 h-4 text-brand-blue" />
                <span>Anggota Ekstrakurikuler ({rosterMembers.length} Siswa)</span>
              </div>
              {rosterMembers.length > 10 && (
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Cari nama atau kelas anggota..."
                  className="w-full sm:w-64 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 focus:border-brand-blue focus:outline-none"
                />
              )}
            </div>

            {filteredRoster.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-4">
                Tidak ada anggota yang cocok dengan pencarian &ldquo;{rosterSearch}&rdquo;.
              </p>
            ) : (
              <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
                <ul className="grid grid-cols-1 md:grid-cols-2 divide-y divide-slate-100 md:divide-y-0">
                  {filteredRoster.map((member, idx) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-100 hover:bg-sky-50/50 transition-colors md:odd:border-r md:odd:border-slate-100"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 text-right text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                          {idx + 1}.
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelected(member)}
                          title={`Lihat foto ${member.name}`}
                          className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-blue/40 hover:scale-105 transition-transform cursor-pointer"
                        >
                          <StaffPortraitAvatar
                            name={member.name || 'A'}
                            photoUrl={member.photoUrl}
                            sizeClass="w-9 h-9"
                            textSizeClass="text-[11px]"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelected(member)}
                          className="text-left text-xs sm:text-[13px] font-semibold text-brand-night hover:text-brand-blue-dark truncate cursor-pointer"
                        >
                          {member.name}
                        </button>
                      </div>
                      {member.className && (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {member.className}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Level 7: Program Kerja Ekstrakurikuler */}
        {(isEkstra || workPrograms.length > 0 || Boolean(activeData.workProgramPdfUrl)) && (
          <div className="border-t-2 border-brand-blue/25 pt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                <ClipboardList className="w-4 h-4 text-brand-blue" />
                <span>Program Kerja {isEkstra ? 'Ekstrakurikuler' : isMpk ? 'MPK' : 'OSIS'}</span>
              </div>
              {activeData.workProgramPdfUrl && (
                <a
                  href={activeData.workProgramPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 text-xs font-bold text-brand-blue-dark transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>
                    Unduh / Lihat Dokumen Program Kerja (PDF)
                  </span>
                </a>
              )}
            </div>

            {workPrograms.length === 0 ? (
              activeData.workProgramPdfUrl ? (
                <div className="rounded-2xl bg-sky-50/50 border border-sky-200 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-blue/10 text-brand-blue-dark flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-brand-night">
                        Dokumen Program Kerja Tahunan
                      </div>
                      <div className="text-xs text-slate-600">
                        {activeData.workProgramPdfName || 'Program Kerja Ekstrakurikuler (PDF)'}
                      </div>
                    </div>
                  </div>
                  <a
                    href={activeData.workProgramPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue hover:bg-brand-night text-white px-4 py-2 text-xs font-bold transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Buka PDF</span>
                  </a>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  Program kerja ekstrakurikuler sedang disusun oleh pengurus. Pengelola Web dapat menambahkannya melalui portal Kontributor / Admin.
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {workPrograms.map((wp, idx) => (
                  <div
                    key={wp.id}
                    className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs hover:shadow-md hover:border-brand-blue/35 transition-all flex gap-4 items-start"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-blue-dark to-brand-blue text-white font-display font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-[15px] font-bold text-brand-night leading-snug">
                          {wp.title || `Program Kerja ${idx + 1}`}
                        </h3>
                        {wp.schedule && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                            <Calendar className="w-3 h-3" />
                            <span>{wp.schedule}</span>
                          </span>
                        )}
                      </div>
                      {wp.description && (
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                          {wp.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Modal Foto Utuh Pengurus / Pembina / Anggota */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-w-lg w-full bg-white rounded-3xl shadow-2xl border border-slate-200 p-5 sm:p-6 text-center space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Tutup"
              className="absolute top-3.5 right-3.5 z-10 rounded-full bg-slate-100/95 p-2 text-slate-600 hover:bg-slate-200 shadow-xs cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex justify-center pt-1">
              {selected.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selected.photoUrl}
                  alt={selected.name}
                  className="max-h-[62vh] w-auto max-w-full rounded-2xl object-contain bg-slate-50 border border-slate-200 shadow-sm"
                />
              ) : (
                <StaffPortraitAvatar
                  name={selected.name}
                  photoUrl=""
                  sizeClass="w-28 h-28"
                  textSizeClass="text-2xl"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <span className="inline-block rounded-full bg-brand-blue/10 text-brand-blue-dark px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                {selected.roleTitle}
              </span>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-brand-night">
                {selected.name}
              </h3>
              {selected.className && (
                <p className="text-sm text-slate-500 font-medium">{selected.className}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
