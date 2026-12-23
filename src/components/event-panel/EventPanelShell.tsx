'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Trophy,
  Settings,
  Layers,
  ClipboardList,
  Users,
  Award,
  ExternalLink,
  Copy,
  Check,
  LogOut,
  KeyRound,
  Shield,
  ArrowLeft,
} from 'lucide-react';
import ChangePasswordModal from '@/components/ChangePasswordModal';
import EventSettingsTab from '@/components/event-panel/EventSettingsTab';
import EventBranchesTab from '@/components/event-panel/EventBranchesTab';
import EventFormBuilderTab from '@/components/event-panel/EventFormBuilderTab';
import EventRegistrationsTab from '@/components/event-panel/EventRegistrationsTab';
import EventWinnersTab from '@/components/event-panel/EventWinnersTab';
import EventCertificateBuilderTab from '@/components/event-panel/EventCertificateBuilderTab';
import { swalToast } from '@/lib/swal';
import type {
  BranchDTO,
  CertificateTemplateDTO,
  EventDetailDTO,
} from '@/components/event-panel/types';

type EventTabId =
  | 'settings'
  | 'branches'
  | 'form'
  | 'registrations'
  | 'winners'
  | 'certificates';

interface EventPanelShellProps {
  adminName: string;
  adminUsername: string;
  isSupervisorMode: boolean;
  initialEvent: EventDetailDTO;
  initialBranches: BranchDTO[];
  initialTemplates: CertificateTemplateDTO[];
  initialRegistrationCount: number;
}

export default function EventPanelShell({
  adminName,
  adminUsername,
  isSupervisorMode,
  initialEvent,
  initialBranches,
  initialTemplates,
  initialRegistrationCount,
}: EventPanelShellProps) {
  const router = useRouter();
  const [tab, setTab] = useState<EventTabId>('registrations');
  const [certRoleTab, setCertRoleTab] = useState<'peserta' | 'juara'>('peserta');
  const [event, setEvent] = useState<EventDetailDTO>(initialEvent);
  const [branches, setBranches] = useState<BranchDTO[]>(initialBranches);
  const [templates, setTemplates] = useState<CertificateTemplateDTO[]>(initialTemplates);
  const [regCount, setRegCount] = useState<number>(initialRegistrationCount);
  const [copied, setCopied] = useState(false);
  const [showChangePw, setShowChangePw] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const handleCopyPublicLink = () => {
    const url = `${window.location.origin}/kegiatan/${event.slug}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    swalToast('Tautan pendaftaran disalin');
    setTimeout(() => setCopied(false), 2000);
  };

  const navItems: Array<{
    id: EventTabId;
    label: string;
    icon: typeof Settings;
    badge?: number;
  }> = [
    { id: 'registrations', label: 'Data Peserta', icon: Users, badge: regCount },
    { id: 'winners', label: 'Penetapan Juara', icon: Trophy },
    { id: 'branches', label: 'Cabang Lomba', icon: Layers, badge: branches.length },
    { id: 'form', label: 'Form Builder', icon: ClipboardList, badge: event.formSchema.length },
    { id: 'certificates', label: 'E-Sertifikat', icon: Award },
    { id: 'settings', label: 'Pengaturan Kegiatan', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Portal Khusus Kegiatan */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-brand-night via-brand-deep to-brand-blue-dark text-white border-b border-white/10 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                event.logoUrl
                  ? 'bg-white/95 border border-white/40 p-1 shadow-sm'
                  : 'bg-brand-gold/20 border border-brand-gold/40'
              }`}
            >
              {event.logoUrl ? (
                <img
                  src={event.logoUrl}
                  alt={event.name}
                  className="w-full h-full object-contain rounded"
                />
              ) : (
                <Trophy className="w-5 h-5 text-brand-gold-light" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-base sm:text-lg truncate">{event.name}</h1>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    event.registrationOpen
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                  }`}
                >
                  {event.registrationOpen ? 'Pendaftaran Buka' : 'Pendaftaran Tutup'}
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate">
                Panel Khusus Panitia Kegiatan • Pengelola: <strong>{adminName}</strong> (@
                {adminUsername})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isSupervisorMode && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Admin Web
              </Link>
            )}
            <button
              type="button"
              onClick={handleCopyPublicLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Salin Link Daftar
            </button>
            <Link
              href={`/kegiatan/${event.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Lihat Publik
            </Link>
            <button
              type="button"
              onClick={() => setShowChangePw(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
            >
              <KeyRound className="w-3.5 h-3.5" /> Password
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 text-rose-100 text-xs font-bold transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {isSupervisorMode && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm text-amber-950 flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Mode Pengawas Superadmin Web:</strong> Anda masuk sebagai pengawas kegiatan{' '}
              <strong>{event.name}</strong>. Akun panitia kegiatan lain tetap terisolasi penuh dan
              tidak dapat membuka kegiatan ini maupun Admin Web.
            </span>
          </div>
        )}

        {/* Tab Navigation */}
        <nav className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm flex flex-wrap gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                  active
                    ? 'bg-brand-night text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-extrabold ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Tab Body */}
        {tab === 'registrations' && (
          <EventRegistrationsTab
            event={event}
            branches={branches}
            templates={templates}
            isSupervisorMode={isSupervisorMode}
            onCountChange={setRegCount}
          />
        )}
        {tab === 'winners' && (
          <EventWinnersTab
            event={event}
            isSupervisorMode={isSupervisorMode}
            onOpenWinnerTemplate={() => {
              setCertRoleTab('juara');
              setTab('certificates');
            }}
          />
        )}
        {tab === 'branches' && (
          <EventBranchesTab
            slug={event.slug}
            branches={branches}
            onBranchesChange={setBranches}
          />
        )}
        {tab === 'form' && (
          <EventFormBuilderTab
            event={event}
            branches={branches}
            onEventUpdated={setEvent}
          />
        )}
        {tab === 'certificates' && (
          <EventCertificateBuilderTab
            event={event}
            templates={templates}
            initialRoleTab={certRoleTab}
            onTemplatesChange={setTemplates}
            onEventUpdated={setEvent}
          />
        )}
        {tab === 'settings' && (
          <EventSettingsTab event={event} onEventUpdated={setEvent} />
        )}
      </main>

      {showChangePw && (
        <ChangePasswordModal
          username={adminUsername}
          onClose={() => setShowChangePw(false)}
          onSuccess={() => {
            setShowChangePw(false);
            swalToast('Password berhasil diperbarui');
          }}
        />
      )}
    </div>
  );
}
