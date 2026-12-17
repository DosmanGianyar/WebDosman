import React from 'react';
import ArticleHtmlContent from '@/components/ArticleHtmlContent';
import {
  Award,
  Building2,
  CheckCircle2,
  Compass,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';

interface AchievementArticleViewProps {
  html: string;
}

interface ParsedAchievement {
  introHtml: string;
  details: Array<{ label: string; value: string }>;
  notesHtml: string;
  closingText: string;
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(input: string): string {
  return decodeBasicEntities(input.replace(/<[^>]+>/g, '')).trim();
}

function parseSimakAchievementHtml(html: string): ParsedAchievement | null {
  const match = html.match(
    /([\s\S]*?)<h3>\s*Detail Prestasi\s*<\/h3>\s*<ul>([\s\S]*?)<\/ul>([\s\S]*)/i
  );
  if (!match) return null;

  const introHtml = match[1].trim();
  const ulInner = match[2];
  let rest = match[3].trim();

  const details: Array<{ label: string; value: string }> = [];
  const liRegex = /<li>\s*<strong>([^<:]+):?<\/strong>\s*([\s\S]*?)<\/li>/gi;
  let liMatch: RegExpExecArray | null;
  while ((liMatch = liRegex.exec(ulInner)) !== null) {
    const label = stripTags(liMatch[1]);
    const value = stripTags(liMatch[2]);
    if (label && value) {
      details.push({ label, value });
    }
  }

  if (details.length === 0) return null;

  let closingText = '';
  const closingRegex =
    /<p>\s*(Capaian ini merupakan bagian dari dokumentasi prestasi terverifikasi[\s\S]*?)<\/p>\s*$/i;
  const closingMatch = rest.match(closingRegex);
  if (closingMatch) {
    closingText = stripTags(closingMatch[1]);
    rest = rest.replace(closingRegex, '').trim();
  }

  return {
    introHtml,
    details,
    notesHtml: rest,
    closingText,
  };
}

function getDetailIcon(label: string) {
  const l = label.toLowerCase();
  if (l.includes('peraih')) return GraduationCap;
  if (l.includes('peringkat') || l.includes('capaian')) return Trophy;
  if (l.includes('tingkat')) return Compass;
  if (l.includes('bidang')) return Sparkles;
  if (l.includes('kepesertaan')) return Users;
  if (l.includes('penyelenggara')) return Building2;
  if (l.includes('ekstrakurikuler')) return Layers;
  if (l.includes('pembina')) return UserCheck;
  return Award;
}

export default function AchievementArticleView({ html }: AchievementArticleViewProps) {
  const parsed = parseSimakAchievementHtml(html);

  if (!parsed) {
    return (
      <ArticleHtmlContent
        html={html}
        className="wp-content dosman-page-content"
      />
    );
  }

  const findDetail = (keyword: string) =>
    parsed.details.find((d) => d.label.toLowerCase().includes(keyword))?.value || '';

  const rank = findDetail('peringkat') || findDetail('capaian');
  const level = findDetail('tingkat');
  const field = findDetail('bidang');
  const winner = findDetail('peraih');
  const pembina = findDetail('pembina');

  const otherDetails = parsed.details.filter((d) => {
    const l = d.label.toLowerCase();
    return (
      !l.includes('peraih') &&
      !l.includes('pembina') &&
      !l.includes('peringkat') &&
      !l.includes('tingkat') &&
      !l.includes('bidang')
    );
  });

  const pembinaList = pembina
    ? pembina
        .split(/,\s*/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="space-y-6">
      {/* Highlight Pills: Peringkat, Tingkat, Bidang */}
      {(rank || level || field) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {rank && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 px-3.5 py-1.5 text-xs font-extrabold shadow-xs">
              <Trophy className="w-3.5 h-3.5" />
              <span>{rank}</span>
            </span>
          )}
          {level && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 text-brand-blue-dark px-3.5 py-1.5 text-xs font-bold">
              <Compass className="w-3.5 h-3.5 text-brand-blue" />
              <span>Tingkat {level}</span>
            </span>
          )}
          {field && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 px-3.5 py-1.5 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>{field}</span>
            </span>
          )}
        </div>
      )}

      {/* Editorial Lead Paragraph */}
      {parsed.introHtml && (
        <ArticleHtmlContent
          html={parsed.introHtml}
          className="rounded-2xl border-l-4 border-brand-blue bg-gradient-to-r from-sky-50/70 via-white to-white px-5 py-4 text-[15.5px] leading-relaxed text-slate-700 text-justify [&_strong]:text-brand-night [&_strong]:font-bold [&_p]:m-0"
        />
      )}

      {/* Elegant Detail Prestasi Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
        <div className="bg-gradient-to-r from-brand-night to-brand-blue-dark px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-white">
            <Award className="w-4 h-4 text-amber-300" />
            <h2 className="font-display text-sm sm:text-base font-bold tracking-wide">
              Ringkasan &amp; Detail Prestasi
            </h2>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-100">
            <ShieldCheck className="w-3 h-3 text-emerald-300" />
            Terverifikasi
          </span>
        </div>

        <div className="p-5 space-y-4">
          {/* Peraih Prestasi */}
          {winner && (
            <div className="rounded-xl bg-amber-50/60 border border-amber-200/70 p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800/80">
                  Peraih Prestasi
                </div>
                <div className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug">
                  {winner}
                </div>
              </div>
            </div>
          )}

          {/* Metadata Grid */}
          {otherDetails.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {otherDetails.map((d) => {
                const Icon = getDetailIcon(d.label);
                return (
                  <div
                    key={d.label}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 text-brand-blue-dark flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {d.label}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-800 leading-snug">
                        {d.value}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Guru Pembina Chips */}
          {pembinaList.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <UserCheck className="w-3.5 h-3.5 text-brand-blue" />
                <span>Guru Pembina</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pembinaList.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200/80 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Catatan Kegiatan (jika ada) */}
      {parsed.notesHtml && (
        <ArticleHtmlContent
          html={parsed.notesHtml}
          className="wp-content dosman-page-content rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5"
        />
      )}

      {/* Footer Verified Notice */}
      {parsed.closingText && (
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{parsed.closingText}</span>
        </div>
      )}
    </div>
  );
}
