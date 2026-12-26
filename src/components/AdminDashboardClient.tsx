'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { swalConfirm, swalError, swalToast, swalWarning } from '@/lib/swal';
import {
  Newspaper,
  Image as ImageIcon,
  Settings,
  Mail,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Upload,
  ExternalLink,
  CheckCircle2,
  Save,
  ShieldCheck,
  Clock,
  XCircle,
  Users,
  UserPlus,
  AlertCircle,
  Check,
  Send,
  Network,
  RefreshCw,
  GraduationCap,
  Search,
  Tag,
  X,
  RotateCcw,
  Lock,
  Calendar,
  Link2,
  FileText,
  Trophy,
  Building2,
  Camera,
  Crop,
  KeyRound,
} from 'lucide-react';
import RichTextEditor from '@/components/RichTextEditor';
import PostSocialLinksEditor from '@/components/PostSocialLinksEditor';
import GalleryApprovalTab from '@/components/GalleryApprovalTab';
import AdminGalleryFoldersList from '@/components/AdminGalleryFoldersList';
import GalleryEditModal from '@/components/GalleryEditModal';
import ImageCropRotateModal, { type CropAspectPreset } from '@/components/ImageCropRotateModal';
import ChangePasswordModal from '@/components/ChangePasswordModal';
import StudentContentSopBanner from '@/components/StudentContentSopBanner';
import StudentArticleReviewPanel from '@/components/StudentArticleReviewPanel';
import OrgStructureAdminTab from '@/components/OrgStructureAdminTab';
import NavPagesAdminTab from '@/components/NavPagesAdminTab';
import StaffAdminTab from '@/components/StaffAdminTab';
import ExtracurricularAdminTab from '@/components/ExtracurricularAdminTab';
import StudentOrgAdminTab from '@/components/StudentOrgAdminTab';
import ExtraOrgAdminTab from '@/components/ExtraOrgAdminTab';
import TracerStudyAdminTab from '@/components/TracerStudyAdminTab';
import EventsAdminTab from '@/components/EventsAdminTab';
import SimakSyncCenterButton, { type SimakSyncCompletePayload } from '@/components/SimakSyncCenterButton';
import { parseOrgStructure, type OrgStructureData } from '@/lib/orgStructure';
import {
  parsePostSocialLinks,
  sanitizePostSocialLinks,
  type PostSocialLink,
} from '@/lib/postSocialLinks';
import { parseStudentOrg } from '@/lib/studentOrg';
import { parseAgendas, type SchoolAgendaItem } from '@/lib/agendas';
import {
  DOWNLOAD_CATEGORIES,
  parseDownloadDocs,
  type DownloadDocumentItem,
} from '@/lib/downloads';
import {
  parseCampusLines,
  parsePtnRecords,
  type PtnYearRecord,
} from '@/lib/ptnStats';
import {
  DEFAULT_POST_CATEGORIES,
  POST_CATEGORIES_SETTING_KEY,
  isAchievementCategory,
  parsePostCategories,
  sanitizeCategoryList,
} from '@/lib/categories';
import {
  comparePostsByEventDate,
  formatEventDateRange,
  getTodayDateInput,
  toDateInputValue,
} from '@/lib/eventDate';
import type { UserRole } from '@/lib/auth';
import {
  canManageAchievementPosts,
  canManageEditorialAndOrgs,
  canManageGlobalAdmin,
  getAllowedPostCategories,
  getMaxArticlePhotos,
  isArticleAdmin,
  isOsisOrMpkUnit,
  isOsisUnit,
  isScopedPembina,
  resolvePostUnit as resolveScopedPostUnit,
} from '@/lib/roles';
import { countArticlePhotos } from '@/lib/slideshow';
import type { GalleryDTO, PostDTO, SiteSettingsMap } from '@/lib/data';
import { matchesAnyUnit, parseUnits } from '@/lib/simak';
import { compressImageForUpload } from '@/lib/imageClient';
import { DEFAULT_POST_COVER_IMAGE } from '@/lib/postDefaults';

const MAX_GALLERY_PHOTOS = 25;

interface SubscriberDTO {
  id: number;
  email: string;
  name: string;
  message: string;
  createdAt: string;
}

export interface AdminUserDTO {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  unit: string;
  isActive: boolean;
  createdAt: string;
  externalSource?: string;
  externalId?: string;
  externalRole?: string;
  lastSyncedAt?: string;
}

interface SyncLogDTO {
  id: number;
  status: string;
  created: number;
  updated: number;
  deactivated: number;
  extras: number;
  syncedAt: string;
  error: string;
  createdAt: string;
}

interface AdminDashboardClientProps {
  adminName: string;
  adminUsername?: string;
  adminRole: UserRole;
  adminUnit: string;
  adminExternalRole?: string;
  adminExternalSource?: string;
  adminUserId: number;
  initialPosts: PostDTO[];
  initialGalleries: GalleryDTO[];
  initialSettings: SiteSettingsMap;
  initialSubscribers: SubscriberDTO[];
  initialUsers: AdminUserDTO[];
}

const DEFAULT_EKSKUL_OPTIONS = [
  'OSIS',
  'Jurnalistik',
  'TGM',
  'SISPALA',
  'Paskibra',
  'PRISMA',
  'Kegiatan Sekolah',
  'Prestasi',
];

function StatusBadge({ status }: { status: string }) {
  if (status === 'published') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" />
        Tayang
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3 h-3" />
        Menunggu Guru
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
        <XCircle className="w-3 h-3" />
        Perlu Revisi
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
      Draf
    </span>
  );
}

function ExpandableReviewNote({ reviewedBy, note }: { reviewedBy?: string; note: string }) {
  const [expanded, setExpanded] = useState(false);
  const canExpand = note.length > 120;

  return (
    <div>
      <strong>Catatan Revisi dari Admin ({reviewedBy || 'Admin'}):</strong>
      <p className={`mt-1 whitespace-pre-line ${canExpand && !expanded ? 'line-clamp-3' : ''}`}>
        {note}
      </p>
      {canExpand && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="mt-1 text-[11px] font-bold text-amber-800 underline underline-offset-2 hover:text-amber-950"
        >
          {expanded ? 'Ringkas' : 'Baca selengkapnya'}
        </button>
      )}
    </div>
  );
}

export default function AdminDashboardClient({
  adminName,
  adminUsername,
  adminRole,
  adminUnit,
  adminExternalRole,
  adminExternalSource,
  adminUserId,
  initialPosts,
  initialGalleries,
  initialSettings,
  initialSubscribers,
  initialUsers,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const canApprove = adminRole === 'superadmin' || adminRole === 'admin_guru';
  const isSuperAdmin = adminRole === 'superadmin';
  const isStudent = adminRole === 'kontributor_siswa';
  const isPembina = isScopedPembina(adminRole, adminUnit, adminExternalRole);
  const isGlobalAdmin = canManageGlobalAdmin(adminRole, adminUnit, adminExternalRole);
  const isArticleAdminUser = isArticleAdmin(adminRole, adminExternalRole);
  const canEditEditorial = canManageEditorialAndOrgs(adminRole, adminUnit, adminExternalRole);
  const canCreateAchievement = canManageAchievementPosts(adminRole, adminUnit, adminExternalRole);
  const maxArticlePhotos = getMaxArticlePhotos(adminRole, adminUnit, adminExternalRole);
  const canEditOsisScoped = !canEditEditorial && matchesAnyUnit(adminUnit, 'OSIS');
  const canEditMpkScoped = !canEditEditorial && matchesAnyUnit(adminUnit, 'MPK');
  const canEditEkstraScoped =
    !canEditEditorial &&
    parseUnits(adminUnit).some((u) => !['osis', 'mpk'].includes(u.trim().toLowerCase()));
  const basePath = isStudent ? '/kontributor' : '/admin';
  const canChangeOwnPassword =
    String(adminExternalSource || '').trim().toLowerCase() !== 'simak';
  const [unitFilter, setUnitFilter] = useState<string>('Semua');

  const [tab, setTab] = useState<
    'moderation' | 'gallery_moderation' | 'returned' | 'posts' | 'achievements' | 'gallery' | 'pages' | 'staff' | 'ekstra' | 'struktur' | 'tracer' | 'events' | 'my_osis' | 'my_mpk' | 'my_ekstra' | 'users_guru' | 'users_siswa' | 'settings' | 'newsletter'
  >(canApprove ? 'moderation' : 'posts');
  const [postSearch, setPostSearch] = useState('');
  const [achievementSearch, setAchievementSearch] = useState('');
  const [syncingAchievements, setSyncingAchievements] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [strukturSubTab, setStrukturSubTab] = useState<'sekolah' | 'osis' | 'mpk'>('sekolah');
  const [syncVersion, setSyncVersion] = useState(0);
  const [tabHydrated, setTabHydrated] = useState(false);
  const [editingGallery, setEditingGallery] = useState<GalleryDTO | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    title: string;
    postId?: number;
    currentCover?: string;
    photos?: string[];
  } | null>(null);
  const [updatingCover, setUpdatingCover] = useState(false);
  const [cropTarget, setCropTarget] = useState<{
    src: string;
    title: string;
    defaultAspect?: CropAspectPreset;
    onApplied: (uploadedUrl: string) => Promise<void> | void;
  } | null>(null);
  const [newAgendaTitle, setNewAgendaTitle] = useState('');
  const [newAgendaDate, setNewAgendaDate] = useState('');
  const [newAgendaLocation, setNewAgendaLocation] = useState('');
  const [newAgendaCategory, setNewAgendaCategory] = useState('Akademik');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<string>('SPMB / PPDB');
  const [newDocYear, setNewDocYear] = useState(String(new Date().getFullYear()));
  const [newDocDesc, setNewDocDesc] = useState('');
  const [newDocUrl, setNewDocUrl] = useState('');
  const [newPtnYear, setNewPtnYear] = useState(String(new Date().getFullYear()));
  const [newPtnSnbp, setNewPtnSnbp] = useState('');
  const [newPtnSnbt, setNewPtnSnbt] = useState('');
  const [newPtnMandiri, setNewPtnMandiri] = useState('');
  const [newPtnKedinasan, setNewPtnKedinasan] = useState('');
  const [newPtnNote, setNewPtnNote] = useState('');
  const [newPtnCampusesText, setNewPtnCampusesText] = useState('');
  const [posts, setPosts] = useState<PostDTO[]>(initialPosts);
  const [galleries, setGalleries] = useState<GalleryDTO[]>(initialGalleries);

  const postPhotosMap = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const p of posts) {
      const urls: string[] = [];
      if (p.coverImage) urls.push(p.coverImage);
      map.set(p.id, urls);
    }
    for (const g of galleries) {
      if (!g.postId || !g.imageUrl) continue;
      const list = map.get(g.postId);
      if (list && !list.includes(g.imageUrl)) {
        list.push(g.imageUrl);
      }
    }
    return map;
  }, [posts, galleries]);

  const handleSetPostCover = async (postId: number, postTitle: string, newCoverUrl: string) => {
    setUpdatingCover(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: postTitle, coverImage: newCoverUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(data.error || 'Gagal mengganti cover prestasi');
        return;
      }
      setPosts((prev) =>
        prev.map((item) => (item.id === postId ? { ...item, coverImage: newCoverUrl } : item))
      );
      if (editingPostId === postId) {
        setPostCover(newCoverUrl);
      }
      setPreviewImage((prev) =>
        prev && prev.postId === postId ? { ...prev, currentCover: newCoverUrl } : prev
      );
      notify('Cover artikel berhasil diperbarui');
    } finally {
      setUpdatingCover(false);
    }
  };
  const [settings, setSettings] = useState<SiteSettingsMap>(initialSettings);
  const [subscribers] = useState<SubscriberDTO[]>(initialSubscribers);
  const [users, setUsers] = useState<AdminUserDTO[]>(initialUsers);
  const [userSearch, setUserSearch] = useState('');

  const guruUsers = useMemo(
    () => users.filter((u) => u.role === 'superadmin' || u.role === 'admin_guru'),
    [users]
  );
  const siswaUsers = useMemo(
    () => users.filter((u) => u.role === 'kontributor_siswa'),
    [users]
  );
  const filteredGuruUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return guruUsers;
    return guruUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.unit || '').toLowerCase().includes(q)
    );
  }, [guruUsers, userSearch]);
  const filteredSiswaUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return siswaUsers;
    return siswaUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.unit || '').toLowerCase().includes(q)
    );
  }, [siswaUsers, userSearch]);

  const studentUnits = useMemo(() => parseUnits(adminUnit), [adminUnit]);
  const dynamicAlbumOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    const pushUnique = (val?: string | null) => {
      for (const item of parseUnits(val)) {
        const key = item.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        list.push(item);
      }
    };
    DEFAULT_EKSKUL_OPTIONS.forEach(pushUnique);
    users.forEach((u) => pushUnique(u.unit));
    galleries.forEach((g) => pushUnique(g.album));
    return list;
  }, [users, galleries]);

  const defaultRegularCategory = canEditEditorial
    ? 'Berita'
    : isOsisOrMpkUnit(adminUnit)
      ? 'OSIS'
      : 'Ekstrakurikuler';

  // Post Form State
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState(defaultRegularCategory);
  const [showInlineAddCategory, setShowInlineAddCategory] = useState(false);
  const [inlineCategoryInput, setInlineCategoryInput] = useState('');
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [savingCategories, setSavingCategories] = useState(false);

  const managedCategories = useMemo(
    () => parsePostCategories(settings[POST_CATEGORIES_SETTING_KEY]),
    [settings]
  );

  const postCategoryOptions = useMemo(() => {
    const list = getAllowedPostCategories({
      role: adminRole,
      unit: adminUnit,
      externalRole: adminExternalRole,
      allCategories: managedCategories,
      includeAchievement: false,
    });
    const current = postCategory.trim();
    if (
      canEditEditorial &&
      current &&
      !isAchievementCategory(current) &&
      !list.some((c) => c.toLowerCase() === current.toLowerCase())
    ) {
      return [...list, current];
    }
    return list;
  }, [managedCategories, postCategory, adminRole, adminUnit, adminExternalRole, canEditEditorial]);
  const [postUnit, setPostUnit] = useState(() => parseUnits(adminUnit)[0] || '');
  const [postEventStartDate, setPostEventStartDate] = useState(() => getTodayDateInput());
  const [postEventEndDate, setPostEventEndDate] = useState('');
  const [postCover, setPostCover] = useState(DEFAULT_POST_COVER_IMAGE);
  const [postStatus, setPostStatus] = useState<'published' | 'pending' | 'draft'>(
    canApprove ? 'published' : 'pending'
  );
  const [postContent, setPostContent] = useState('');
  const [postSocialLinks, setPostSocialLinks] = useState<PostSocialLink[]>([]);
  const [editorKey, setEditorKey] = useState(0);
  const [savingPost, setSavingPost] = useState(false);

  // Gallery Form State
  const [galAlbum, setGalAlbum] = useState(() => {
    const units = parseUnits(adminUnit);
    if ((adminRole === 'kontributor_siswa' || isPembina) && units.length > 0) return units[0];
    if (units.length > 0 && DEFAULT_EKSKUL_OPTIONS.includes(units[0])) return units[0];
    return 'OSIS';
  });
  const [galCustomAlbum, setGalCustomAlbum] = useState('');
  const [galYear, setGalYear] = useState<number>(new Date().getFullYear());
  const [galPostId, setGalPostId] = useState('');
  const [galTitle, setGalTitle] = useState('');
  const [galUrls, setGalUrls] = useState<string[]>([]);
  const [galUrlInput, setGalUrlInput] = useState('');
  const [savingGal, setSavingGal] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  // Moderation Notes State
  const [moderatingKey, setModeratingKey] = useState<string | null>(null);
  const [returnPostId, setReturnPostId] = useState<number | null>(null);
  const [returnPostNote, setReturnPostNote] = useState('');
  const [reviewingPost, setReviewingPost] = useState<PostDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PostDTO | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // User Form State
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newUnit, setNewUnit] = useState('OSIS');
  const [newUserRole, setNewUserRole] = useState<UserRole>('admin_guru');
  const [newPassword, setNewPassword] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  // Settings Save State
  const [savingSettings, setSavingSettings] = useState(false);
  const [syncingSimak, setSyncingSimak] = useState(false);
  const [syncResult, setSyncResult] = useState<{created:number;updated:number;deactivated:number;extras:number;syncedAt:string}|null>(null);
  const [syncLogs, setSyncLogs] = useState<SyncLogDTO[]>([]);

  const notify = (msg: string) => {
    void swalToast(msg, 'success');
  };

  const uploadSingleFile = async (file: File): Promise<string | null> => {
    const preparedFile = await compressImageForUpload(file);
    const fd = new FormData();
    fd.append('file', preparedFile);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) {
      void swalError(data.error || `Gagal mengunggah ${file.name}`);
      return null;
    }
    return data.url as string;
  };

  const handleUpload = async (file: File, onUrl: (url: string) => void) => {
    setUploadingFiles(true);
    try {
      const url = await uploadSingleFile(file);
      if (url) {
        onUrl(url);
        notify('Foto otomatis dikompresi WebP & berhasil diunggah');
      }
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleMultiGalleryUpload = async (files: FileList) => {
    const remaining = MAX_GALLERY_PHOTOS - galUrls.length;
    if (remaining <= 0) {
      void swalWarning(`Maksimal ${MAX_GALLERY_PHOTOS} foto dalam sekali pengiriman.`);
      return;
    }
    const chosen = Array.from(files).slice(0, remaining);
    if (files.length > remaining) {
      notify(`Hanya ${remaining} foto pertama yang diambil (batas maksimal ${MAX_GALLERY_PHOTOS} foto per kegiatan).`);
    }
    setUploadingFiles(true);
    try {
      const uploaded: string[] = [];
      for (const f of chosen) {
        const url = await uploadSingleFile(f);
        if (url) uploaded.push(url);
      }
      if (uploaded.length > 0) {
        setGalUrls((prev) => [...prev, ...uploaded]);
        notify(`${uploaded.length} foto dikompresi ke WebP & siap dikirim`);
      }
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const osisUnits = useMemo(
    () => studentUnits.filter((u) => isOsisUnit(u)),
    [studentUnits]
  );

  const resetPostForm = (targetTab: typeof tab = tab) => {
    const forAchievement = targetTab === 'achievements' && canCreateAchievement;
    setEditingPostId(null);
    setPostTitle('');
    setPostCategory(forAchievement ? 'Prestasi' : postCategoryOptions[0] || defaultRegularCategory);
    setPostUnit(forAchievement ? osisUnits[0] || studentUnits[0] || '' : studentUnits[0] || '');
    setPostEventStartDate(getTodayDateInput());
    setPostEventEndDate('');
    setPostCover(DEFAULT_POST_COVER_IMAGE);
    setPostStatus(canApprove ? 'published' : 'pending');
    setPostContent('');
    setPostSocialLinks([]);
    setEditorKey((k) => k + 1);
  };

  const startEditPost = (p: PostDTO) => {
    const isAch = isAchievementCategory(p.category) && canCreateAchievement;
    const matchedCategory = postCategoryOptions.find(
      (c) => c.toLowerCase() === String(p.category || '').trim().toLowerCase()
    );
    setTab(isAch ? 'achievements' : 'posts');
    setEditingPostId(p.id);
    setPostTitle(p.title);
    setPostCategory(
      isAch
        ? 'Prestasi'
        : canEditEditorial
          ? p.category
          : matchedCategory || postCategoryOptions[0] || defaultRegularCategory
    );
    setPostUnit(p.unit || (isAch ? osisUnits[0] : studentUnits[0]) || '');
    setPostEventStartDate(
      toDateInputValue(p.eventStartDate || p.publishedAt) || getTodayDateInput()
    );
    setPostEventEndDate(toDateInputValue(p.eventEndDate));
    setPostCover(p.coverImage);
    setPostStatus(
      p.status === 'draft'
        ? 'draft'
        : p.status === 'published' && canApprove
          ? 'published'
          : 'pending'
    );
    setPostContent(p.content);
    setPostSocialLinks(parsePostSocialLinks(p.socialLinksJson));
    setEditorKey((k) => k + 1);
  };

  const refreshPostsList = async () => {
    const res = await fetch('/api/posts?all=1&limit=200').catch(() => null);
    if (res && res.ok) {
      const data = await res.json();
      setPosts((data.posts || []).sort(comparePostsByEventDate));
    }
  };

  const syncAchievementsFromSimak = async () => {
    if (syncingAchievements) return;
    setSyncingAchievements(true);
    try {
      const res = await fetch('/api/sync/simak-achievements', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(data.error || 'Gagal menarik data prestasi dari SIMAK');
        return;
      }
      await refreshPostsList();
      notify(
        `Prestasi SIMAK tersinkron: ${Number(data.created || 0)} baru, ${Number(data.updated || 0)} diperbarui, ${Number(data.photosUpdated || 0)} foto dokumentasi`
      );
    } finally {
      setSyncingAchievements(false);
    }
  };

  const savePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const isAchievementMode = tab === 'achievements' && canCreateAchievement;
    const effectiveCategory = isAchievementMode ? 'Prestasi' : postCategory;
    const resolvedUnit = isAchievementMode
      ? isOsisUnit(postUnit)
        ? postUnit
        : osisUnits[0] || postUnit || studentUnits[0] || ''
      : postUnit || studentUnits[0] || '';

    if (!postEventStartDate) {
      void swalWarning('Tanggal mulai kegiatan wajib diisi.');
      return;
    }
    if (postEventEndDate && postEventStartDate && postEventEndDate < postEventStartDate) {
      void swalWarning('Tanggal selesai kegiatan tidak boleh sebelum tanggal mulai.');
      return;
    }
    if (!postContent.replace(/<[^>]+>/g, '').trim() && !/<img\b/i.test(postContent)) {
      void swalWarning(isAchievementMode ? 'Deskripsi prestasi wajib diisi.' : 'Isi berita wajib diisi.');
      return;
    }
    if (maxArticlePhotos !== null) {
      const photoCount = countArticlePhotos(postContent);
      if (photoCount > maxArticlePhotos) {
        void swalWarning(
          `Maksimal ${maxArticlePhotos} foto per artikel untuk akun ekstrakurikuler/kontributor (termasuk foto di dalam slideshow). Saat ini terdapat ${photoCount} foto.`
        );
        return;
      }
    }
    setSavingPost(true);
    try {
      const editingExisting = editingPostId ? posts.find((p) => p.id === editingPostId) : undefined;
      const forceStudentResubmit = isStudent && editingExisting?.status === 'rejected';
      const url = editingPostId ? `/api/posts/${editingPostId}` : '/api/posts';
      const method = editingPostId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: postTitle,
          category: effectiveCategory,
          eventStartDate: postEventStartDate,
          eventEndDate: postEventEndDate || null,
          coverImage: postCover,
          status: forceStudentResubmit ? 'pending' : postStatus,
          content: postContent,
          socialLinks: sanitizePostSocialLinks(postSocialLinks),
          ...(isStudent || isPembina ? { unit: resolvedUnit } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        void swalError(data.error || 'Gagal menyimpan konten');
      } else {
        if (editingPostId) {
          setPosts((prev) =>
            prev
              .map((p) => (p.id === editingPostId ? data.post : p))
              .sort(comparePostsByEventDate)
          );
          notify(
            data.post.status === 'pending'
              ? 'Konten dikirim ulang untuk persetujuan Admin Guru'
              : 'Konten berhasil diperbarui'
          );
        } else {
          setPosts((prev) => [data.post, ...prev].sort(comparePostsByEventDate));
          notify(
            data.post.status === 'pending'
              ? 'Konten diajukan ke antrean persetujuan Admin Guru'
              : isAchievementMode
                ? 'Prestasi siswa berhasil diterbitkan'
                : 'Konten baru berhasil diterbitkan'
          );
        }
        resetPostForm(tab);
      }
    } finally {
      setSavingPost(false);
    }
  };

  const performDeletePost = async (id: number, confirmText?: string) => {
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(confirmText ? { confirmText } : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(data.error || 'Gagal menghapus berita');
        return;
      }
      setPosts((prev) => prev.filter((p) => p.id !== id));
      if (editingPostId === id) {
        resetPostForm(tab);
      }
      setDeleteTarget(null);
      setDeleteConfirmText('');
      setReviewingPost((current) => (current?.id === id ? null : current));
      notify('Artikel dihapus permanen');
    } catch (error) {
      void swalError(error instanceof Error ? `Gagal menghapus berita: ${error.message}` : 'Gagal menghapus berita');
    }
  };

  const deletePost = async (id: number) => {
    if (canApprove) {
      const target = posts.find((p) => p.id === id);
      if (!target) return;
      setDeleteConfirmText('');
      setDeleteTarget(target);
      return;
    }
    const target = posts.find((p) => p.id === id);
    const label = target?.title ? `"${target.title}"` : 'ini';
    const confirmed = await swalConfirm({
      title: 'Hapus Permanen Artikel?',
      text: `Yakin ingin menghapus artikel ${label} secara permanen? Artikel yang dihapus tidak dapat dikembalikan.`,
      confirmText: 'Ya, Hapus Permanen',
      icon: 'warning',
      variant: 'danger',
    });
    if (!confirmed) {
      return;
    }
    await performDeletePost(id);
  };

  const addGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStudent && !galPostId) {
      void swalWarning('Siswa wajib membuat dan memilih artikel kegiatan terlebih dahulu sebelum mengajukan foto galeri.');
      return;
    }
    const albumName = galAlbum === '__custom__' ? galCustomAlbum.trim() || 'Kegiatan Sekolah' : galAlbum;
    const combinedUrls = [
      ...galUrls,
      ...(galUrlInput.trim() ? [galUrlInput.trim()] : []),
    ];
    if (combinedUrls.length === 0) {
      void swalWarning('Silakan unggah atau masukkan minimal 1 foto terlebih dahulu.');
      return;
    }
    setSavingGal(true);
    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          album: albumName,
          title: galTitle,
          year: galYear,
          postId: galPostId ? Number(galPostId) : null,
          imageUrls: combinedUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        void swalError(data.error || 'Gagal menambah galeri');
      } else {
        const added: GalleryDTO[] = Array.isArray(data.items)
          ? data.items
          : data.item
            ? [data.item]
            : [];
        setGalleries((prev) => [...added, ...prev]);
        setGalTitle('');
        setGalPostId('');
        setGalUrls([]);
        setGalUrlInput('');
        notify(
          canApprove
            ? `${added.length} foto berhasil diterbitkan ke galeri`
            : `${added.length} foto dikirim ke antrean persetujuan Admin Guru`
        );
      }
    } finally {
      setSavingGal(false);
    }
  };

  const deleteGallery = async (id: number) => {
    const confirmed = await swalConfirm({
      title: 'Hapus Foto Galeri?',
      text: 'Foto akan dihapus dari galeri.',
      confirmText: 'Ya, Hapus',
      icon: 'warning',
      variant: 'danger',
    });
    if (!confirmed) return;
    const res = await fetch(`/api/gallery/${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setGalleries((prev) => prev.filter((g) => g.id !== id));
      notify('Foto dihapus');
    } else {
      void swalError(data.error || 'Gagal menghapus foto');
    }
  };

  const moderatePost = async (
    post: PostDTO,
    status: 'published' | 'draft' | 'rejected',
    note = ''
  ) => {
    const key = `post-${post.id}`;
    setModeratingKey(key);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          reviewNote: status === 'rejected' ? note : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        void swalError(data.error || 'Gagal memproses moderasi berita');
      } else {
        setPosts((prev) => prev.map((p) => (p.id === post.id ? data.post : p)));
        notify(
          status === 'published'
            ? 'Artikel berhasil dipublikasikan (Tayang)'
            : status === 'draft'
              ? 'Artikel dipindahkan ke Draf (disembunyikan dari publik)'
              : 'Artikel dikembalikan ke siswa dengan catatan masukan'
        );
      }
    } finally {
      setModeratingKey(null);
    }
  };

  const moderateGallery = async (item: GalleryDTO, status: 'published' | 'rejected', note = '') => {
    const key = `gal-${item.id}`;
    setModeratingKey(key);
    try {
      const res = await fetch(`/api/gallery/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          reviewNote: status === 'rejected' ? note : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        void swalError(data.error || 'Gagal memproses moderasi foto');
      } else {
        setGalleries((prev) => prev.map((g) => (g.id === item.id ? data.item : g)));
        notify(status === 'published' ? 'Foto disetujui & tayang di galeri' : 'Foto dikembalikan untuk revisi');
      }
    } finally {
      setModeratingKey(null);
    }
  };

  const bulkApproveGalleries = async (items: GalleryDTO[]) => {
    if (items.length === 0) return;
    const updatedMap = new Map<number, GalleryDTO>();
    let failedCount = 0;

    for (let i = 0; i < items.length; i += 4) {
      const batch = items.slice(i, i + 4);
      const results = await Promise.all(
        batch.map(async (item) => {
          try {
            const res = await fetch(`/api/gallery/${item.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'published', reviewNote: '' }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.item) {
              return data.item as GalleryDTO;
            }
          } catch {
            // handled via failedCount below
          }
          return null;
        })
      );
      for (const updated of results) {
        if (updated) {
          updatedMap.set(updated.id, updated);
        } else {
          failedCount += 1;
        }
      }
    }

    if (updatedMap.size > 0) {
      setGalleries((prev) => prev.map((g) => updatedMap.get(g.id) ?? g));
    }
    if (failedCount > 0) {
      void swalWarning(`${updatedMap.size} foto berhasil disetujui, namun ${failedCount} foto gagal diproses.`);
    } else {
      notify(`${updatedMap.size} foto galeri disetujui & tayang ke publik`);
    }
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const isGuruTab = tab === 'users_guru';
    if (isGuruTab && !isSuperAdmin) {
      void swalWarning('Hanya Super Admin yang dapat membuat akun Pengelola Guru.');
      return;
    }
    const targetRole: UserRole = isGuruTab
      ? isSuperAdmin && newUserRole === 'superadmin'
        ? 'superadmin'
        : 'admin_guru'
      : 'kontributor_siswa';

    setSavingUser(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: newUsername,
          name: newFullName,
          unit: newUnit,
          role: targetRole,
          password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        void swalError(data.error || 'Gagal membuat akun');
      } else {
        setUsers((prev) => [data.user, ...prev]);
        setNewUsername('');
        setNewFullName('');
        setNewPassword('');
        notify(`Akun ${data.user.username} berhasil dibuat`);
      }
    } finally {
      setSavingUser(false);
    }
  };

  const toggleUserActive = async (u: AdminUserDTO) => {
    const res = await fetch(`/api/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      void swalError(data.error || 'Gagal mengubah status akun');
    } else {
      setUsers((prev) => prev.map((x) => (x.id === u.id ? data.user : x)));
      notify(data.user.isActive ? `Akun ${u.username} diaktifkan` : `Akun ${u.username} dinonaktifkan`);
    }
  };

  const revokeUserSessions = async (u: AdminUserDTO) => {
    const confirmed = await swalConfirm({
      title: 'Keluarkan Semua Sesi?',
      text: `Keluarkan semua sesi login aktif untuk akun ${u.username}?`,
      confirmText: 'Ya, Keluarkan',
      icon: 'warning',
      variant: 'warning',
    });
    if (!confirmed) return;
    const res = await fetch(`/api/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revokeSessions: true }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      void swalError(data.error || 'Gagal mencabut sesi akun');
    } else {
      const count = Number(data.revokedSessionsCount || 0);
      notify(
        count > 0
          ? `${count} sesi aktif ${u.username} berhasil dikeluarkan`
          : `Tidak ada sesi aktif untuk ${u.username}`
      );
    }
  };

  const deleteUser = async (u: AdminUserDTO) => {
    const confirmed = await swalConfirm({
      title: 'Hapus Permanen Akun?',
      text: `Hapus permanen akun ${u.username}?`,
      confirmText: 'Ya, Hapus Akun',
      icon: 'warning',
      variant: 'danger',
    });
    if (!confirmed) return;
    const res = await fetch(`/api/users/${u.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      void swalError(data.error || 'Gagal menghapus akun');
    } else {
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      notify(`Akun ${u.username} dihapus`);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (res.ok) {
        notify('Pengaturan beranda tersimpan');
      } else {
        const data = await res.json().catch(() => ({}));
        void swalError(data.error || 'Gagal menyimpan pengaturan');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const saveManagedCategories = async (nextList: string[], successMsg?: string) => {
    const cleaned = sanitizeCategoryList(nextList);
    setSavingCategories(true);
    try {
      const serialized = JSON.stringify(cleaned);
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: { [POST_CATEGORIES_SETTING_KEY]: serialized } }),
      });
      if (res.ok) {
        setSettings((s) => ({ ...s, [POST_CATEGORIES_SETTING_KEY]: serialized }));
        if (successMsg) notify(successMsg);
        return cleaned;
      } else {
        const data = await res.json().catch(() => ({}));
        void swalError(data.error || 'Gagal menyimpan daftar kategori');
        return null;
      }
    } finally {
      setSavingCategories(false);
    }
  };

  const handleAddCategory = async (rawName: string, selectAfter = false) => {
    const cleanName = rawName.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!cleanName) return;
    const existing = managedCategories.find((c) => c.toLowerCase() === cleanName.toLowerCase());
    if (existing) {
      if (selectAfter) {
        setPostCategory(existing);
        setShowInlineAddCategory(false);
        setInlineCategoryInput('');
      }
      notify(`Kategori "${existing}" sudah ada`);
      return;
    }
    const saved = await saveManagedCategories(
      [...managedCategories, cleanName],
      `Kategori "${cleanName}" ditambahkan`
    );
    if (saved) {
      if (selectAfter) {
        setPostCategory(cleanName);
        setShowInlineAddCategory(false);
        setInlineCategoryInput('');
      } else {
        setNewCategoryInput('');
      }
    }
  };

  const handleRemoveCategory = async (catName: string) => {
    if (managedCategories.length <= 1) {
      void swalWarning('Minimal harus ada 1 kategori berita.');
      return;
    }
    const nextList = managedCategories.filter((c) => c.toLowerCase() !== catName.toLowerCase());
    const saved = await saveManagedCategories(nextList, `Kategori "${catName}" dihapus`);
    if (saved && postCategory.toLowerCase() === catName.toLowerCase()) {
      setPostCategory(saved[0] || 'Berita');
    }
  };

  const syncSimak = async () => {
    const confirmed = await swalConfirm({
      title: 'Sinkronisasi Akun SIMAK?',
      text: 'Sinkronkan akun ketua, pengelola konten, dan pembina ekstrakurikuler dari SIMAK?',
      confirmText: 'Ya, Sinkronkan',
      icon: 'question',
      variant: 'primary',
    });
    if (!confirmed) return;
    setSyncingSimak(true);
    try {
      const res = await fetch('/api/sync/simak', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        void swalError(data.error || 'Sinkronisasi SIMAK gagal');
        return;
      }

      const usersRes = await fetch('/api/users');
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.users || []);
      }

      setSyncResult({
        created: Number(data.created || 0),
        updated: Number(data.updated || 0),
        deactivated: Number(data.deactivated || 0),
        extras: Number(data.extras || 0),
        syncedAt: String(data.syncedAt || new Date().toISOString()),
      });
      notify(`Sinkron SIMAK selesai: ${data.created} akun baru, ${data.updated} diperbarui, ${data.deactivated} dinonaktifkan`);

      const logsRes = await fetch('/api/sync/simak');
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setSyncLogs(logsData.logs || []);
      }
    } finally {
      setSyncingSimak(false);
    }
  };

  const resolvePostUnit = (p: PostDTO) => resolveScopedPostUnit(p);

  const scopedPosts = isGlobalAdmin
    ? posts
    : posts.filter((p) => {
        const pUnit = resolvePostUnit(p);
        return p.authorId === adminUserId || (Boolean(pUnit) && matchesAnyUnit(adminUnit, pUnit));
      });
  const scopedGalleries = isGlobalAdmin
    ? galleries
    : galleries.filter((g) => {
        const gUnit = String(g.unit || g.album || '').trim();
        return g.authorId === adminUserId || (Boolean(gUnit) && matchesAnyUnit(adminUnit, gUnit));
      });

  const activeUnitScope = isPembina && unitFilter !== 'Semua' ? unitFilter : '';
  const visiblePosts = activeUnitScope
    ? scopedPosts.filter((p) => matchesAnyUnit(activeUnitScope, resolvePostUnit(p)))
    : scopedPosts;
  const nonSimakAchievementGalleries = scopedGalleries.filter(
    (g) => !(g.album === 'Prestasi Siswa' && g.authorName === 'SIMAK DOSMAN')
  );
  const visibleGalleries = activeUnitScope
    ? nonSimakAchievementGalleries.filter((g) => matchesAnyUnit(activeUnitScope, g.unit || g.album))
    : nonSimakAchievementGalleries;

  const regularPosts = useMemo(
    () => visiblePosts.filter((p) => !isAchievementCategory(p.category)),
    [visiblePosts]
  );
  const achievementPosts = useMemo(
    () => visiblePosts.filter((p) => isAchievementCategory(p.category)),
    [visiblePosts]
  );

  const pendingPosts = visiblePosts.filter((p) => p.status === 'pending');
  const returnedPosts = visiblePosts.filter(
    (p) => p.status === 'rejected' && p.authorName !== 'SIMAK DOSMAN'
  );
  const pendingGalleries = visibleGalleries.filter((g) => g.status === 'pending');
  const pendingTotal = pendingPosts.length + pendingGalleries.length;

  const roleBadgeLabel =
    adminRole === 'superadmin'
      ? 'Super Admin • Tim IT'
      : isPembina
        ? `Pembina Ekstra & OSIS${adminUnit ? ` (${adminUnit})` : ''}`
        : adminRole === 'admin_guru'
          ? `Admin Guru • Moderator${adminUnit ? ` (${adminUnit})` : ''}`
          : `Kontributor Siswa${adminUnit ? ` • ${adminUnit}` : ''}`;

  const saveOrgStructure = async (nextOrg: OrgStructureData): Promise<boolean> => {
    const serialized = JSON.stringify(nextOrg);
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: {
          orgStructureJson: serialized,
        },
      }),
    });
    if (res.ok) {
      setSettings((prev) => ({ ...prev, orgStructureJson: serialized }));
      notify('Struktur organisasi sekolah berhasil disimpan');
      return true;
    }
    const data = await res.json().catch(() => ({}));
    void swalError(data.error || 'Gagal menyimpan struktur organisasi');
    return false;
  };

  const adminNavGroups = useMemo(
    () => [
      {
        id: 'publikasi' as const,
        label: 'Publikasi',
        icon: Newspaper,
        badgeCount: pendingTotal,
        tabs: [
          {
            id: 'moderation' as const,
            label: `Persetujuan Artikel (${pendingPosts.length})`,
            icon: ShieldCheck,
          },
          {
            id: 'gallery_moderation' as const,
            label: `Persetujuan Galeri (${pendingGalleries.length})`,
            icon: Camera,
          },
          {
            id: 'returned' as const,
            label: `Dikembalikan (${returnedPosts.length})`,
            icon: RotateCcw,
          },
          {
            id: 'posts' as const,
            label: `Berita & Konten (${regularPosts.length})`,
            icon: Newspaper,
          },
          {
            id: 'achievements' as const,
            label: `Prestasi Siswa (${achievementPosts.length})`,
            icon: Trophy,
          },
          {
            id: 'gallery' as const,
            label: `Galeri Dokumentasi (${visibleGalleries.length})`,
            icon: ImageIcon,
          },
        ],
      },
      {
        id: 'profil' as const,
        label: 'Profil & Organisasi',
        icon: Building2,
        badgeCount: 0,
        tabs: [
          { id: 'pages' as const, label: 'Halaman Navigasi', icon: FileText },
          ...(isGlobalAdmin
            ? [{ id: 'staff' as const, label: 'Guru & Pegawai', icon: Users }]
            : []),
          { id: 'ekstra' as const, label: 'Ekstrakurikuler', icon: Tag },
          { id: 'struktur' as const, label: 'Struktur Organisasi', icon: Network },
          { id: 'tracer' as const, label: 'Tracer Study Alumni', icon: GraduationCap },
          ...(isGlobalAdmin
            ? [{ id: 'events' as const, label: 'Kegiatan & Lomba', icon: Trophy }]
            : []),
        ],
      },
      ...(isGlobalAdmin
        ? [
          {
            id: 'pengguna' as const,
            label: 'Pengguna',
            icon: Users,
            badgeCount: 0,
            tabs: [
              { id: 'users_guru' as const, label: `Akun Guru & Pembina (${guruUsers.length})`, icon: Users },
              { id: 'users_siswa' as const, label: `Akun Siswa (${siswaUsers.length})`, icon: GraduationCap },
            ],
          },
          {
            id: 'pengaturan' as const,
            label: 'Pengaturan',
            icon: Settings,
            badgeCount: 0,
            tabs: [
              { id: 'settings' as const, label: 'Beranda & Popup', icon: Settings },
              { id: 'newsletter' as const, label: `Newsletter (${subscribers.length})`, icon: Mail },
            ],
          },
        ]
        : []),
    ],
    [
      isGlobalAdmin,
      pendingTotal,
      pendingPosts.length,
      pendingGalleries.length,
      returnedPosts.length,
      regularPosts.length,
      achievementPosts.length,
      visibleGalleries.length,
      guruUsers.length,
      siswaUsers.length,
      subscribers.length,
    ]
  );

  const activeNavGroup = useMemo(
    () =>
      adminNavGroups.find((g) => g.tabs.some((item) => item.id === tab)) ||
      adminNavGroups[0],
    [adminNavGroups, tab]
  );

  const tabsList = [
    ...(canApprove
      ? [
        {
          id: 'moderation' as const,
          label: `Persetujuan Artikel (${pendingPosts.length})`,
          icon: ShieldCheck,
        },
        {
          id: 'gallery_moderation' as const,
          label: `Persetujuan Galeri (${pendingGalleries.length})`,
          icon: Camera,
        },
        {
          id: 'returned' as const,
          label: `Dikembalikan (${returnedPosts.length})`,
          icon: RotateCcw,
        },
      ]
      : []),
    { id: 'posts' as const, label: `Berita & Konten (${regularPosts.length})`, icon: Newspaper },
    ...(canCreateAchievement
      ? [
        {
          id: 'achievements' as const,
          label: `Prestasi Siswa (${achievementPosts.length})`,
          icon: Trophy,
        },
      ]
      : []),
    { id: 'gallery' as const, label: `Galeri Dokumentasi (${visibleGalleries.length})`, icon: ImageIcon },
    ...(!isGlobalAdmin
      ? [
        ...(canEditOsisScoped
          ? [{ id: 'my_osis' as const, label: 'Bagan & Foto OSIS', icon: Network }]
          : []),
        ...(canEditMpkScoped
          ? [{ id: 'my_mpk' as const, label: 'Bagan & Foto MPK', icon: Network }]
          : []),
        ...(canEditEkstraScoped
          ? [{ id: 'my_ekstra' as const, label: 'Bagan Pengurus Ekstra', icon: Network }]
          : []),
        ...(isPembina
          ? [{ id: 'users_siswa' as const, label: `Siswa Binaan (${siswaUsers.length})`, icon: GraduationCap }]
          : []),
      ]
      : []),
  ];

  const allowedTabIds = useMemo(() => {
    const ids: Array<typeof tab> = ['posts', 'gallery'];
    if (canCreateAchievement) ids.push('achievements');
    if (canApprove) ids.push('moderation', 'gallery_moderation', 'returned');
    if (isGlobalAdmin) {
      ids.push('pages', 'staff', 'ekstra', 'struktur', 'tracer', 'events', 'users_guru', 'users_siswa', 'settings', 'newsletter');
    } else if (isArticleAdminUser) {
      ids.push('pages', 'ekstra', 'struktur', 'tracer');
    } else {
      if (canEditOsisScoped) ids.push('my_osis');
      if (canEditMpkScoped) ids.push('my_mpk');
      if (canEditEkstraScoped) ids.push('my_ekstra');
      if (isPembina) ids.push('users_siswa');
    }
    return ids;
  }, [canApprove, canCreateAchievement, isGlobalAdmin, isArticleAdminUser, isPembina, canEditOsisScoped, canEditMpkScoped, canEditEkstraScoped]);

  const switchTab = (nextTab: typeof tab) => {
    if (nextTab === 'posts' || nextTab === 'achievements') {
      const editingDifferentKind =
        editingPostId !== null &&
        ((nextTab === 'achievements' && !isAchievementCategory(postCategory)) ||
          (nextTab === 'posts' && isAchievementCategory(postCategory)));
      if (editingDifferentKind || editingPostId === null) {
        resetPostForm(nextTab);
      }
    }
    if (nextTab === 'users_guru' || nextTab === 'users_siswa') {
      setUserSearch('');
    }
    setTab(nextTab);
  };

  const isAchievementTab = tab === 'achievements' && canCreateAchievement;
  const tabBasePosts = isAchievementTab ? achievementPosts : regularPosts;
  const activeTabSearch = isAchievementTab ? achievementSearch : postSearch;
  const filteredTabPosts = useMemo(() => {
    const q = activeTabSearch.trim().toLowerCase();
    if (!q) return tabBasePosts;
    return tabBasePosts.filter((p) => {
      const unitStr = resolveScopedPostUnit(p).toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.authorName || '').toLowerCase().includes(q) ||
        unitStr.includes(q)
      );
    });
  }, [activeTabSearch, tabBasePosts]);

  useEffect(() => {
    const storageKey = `dosman_admin_tab_${basePath}`;
    const resolveTabFromBrowser = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const fromUrl = params.get('tab') as typeof tab | null;
        if (fromUrl && allowedTabIds.includes(fromUrl)) {
          setTab(fromUrl);
          return;
        }
        const fromStorage = window.sessionStorage.getItem(storageKey) as typeof tab | null;
        if (fromStorage && allowedTabIds.includes(fromStorage)) {
          setTab(fromStorage);
        }
      } catch {
        // ignore storage/URL errors
      }
    };

    resolveTabFromBrowser();
    setTabHydrated(true);

    window.addEventListener('popstate', resolveTabFromBrowser);
    return () => window.removeEventListener('popstate', resolveTabFromBrowser);
  }, [allowedTabIds, basePath]);

  useEffect(() => {
    if (!tabHydrated) return;
    const storageKey = `dosman_admin_tab_${basePath}`;
    try {
      window.sessionStorage.setItem(storageKey, tab);
      const url = new URL(window.location.href);
      if (url.searchParams.get('tab') !== tab) {
        url.searchParams.set('tab', tab);
        window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      // ignore history/storage errors
    }
  }, [tab, tabHydrated, basePath]);

  useEffect(() => {
    if (!previewImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewImage]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    fetch('/api/sync/simak')
      .then((res) => res.ok ? res.json() : { logs: [] })
      .then((data) => setSyncLogs(data.logs || []))
      .catch(() => setSyncLogs([]));
  }, [isSuperAdmin]);

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 overflow-x-clip">
      {/* Top Bar */}
      <header className="bg-[#16163f] text-white sticky top-0 z-30 shadow">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-0 sm:min-h-16 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <img
                src="/images/logo-dosman.webp?v=2"
                alt="Logo DOSMAN"
                className="h-8 sm:h-9 w-auto object-contain shrink-0"
              />
              <div className="min-w-0">
                <div className="font-bold text-xs sm:text-base truncate">
                  {isStudent
                    ? 'Portal Kontributor Siswa DOSMAN'
                    : isPembina
                      ? 'Portal Pembina Ekstra & OSIS'
                      : isArticleAdminUser
                        ? 'Admin Artikel Web DOSMAN'
                        : 'Admin CMS DOSMAN'}
                </div>
                <div className="text-[11px] text-[#d3b574] flex items-center gap-1.5 truncate">
                  <span className="truncate">{adminName}</span>
                  <span className="shrink-0">•</span>
                  <span className="shrink-0">{roleBadgeLabel}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              aria-label="Keluar"
              className="sm:hidden inline-flex items-center gap-1 text-[11px] font-semibold bg-red-600/85 hover:bg-red-600 px-2.5 py-1.5 rounded-lg transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto sm:overflow-visible pb-0.5 sm:pb-0">
            {isGlobalAdmin && (
              <SimakSyncCenterButton
                onComplete={async (payload: SimakSyncCompletePayload) => {
                  if (payload.accountsResult) {
                    setSyncResult(payload.accountsResult);
                  }
                  if (payload.osisSerialized || payload.mpkSerialized) {
                    setSettings((prev) => ({
                      ...prev,
                      ...(payload.osisSerialized ? { osisStructureJson: payload.osisSerialized } : {}),
                      ...(payload.mpkSerialized ? { mpkStructureJson: payload.mpkSerialized } : {}),
                    }));
                  }
                  await Promise.all([
                    (async () => {
                      const usersRes = await fetch('/api/users').catch(() => null);
                      if (usersRes && usersRes.ok) {
                        const usersData = await usersRes.json();
                        setUsers(usersData.users || []);
                      }
                    })(),
                    (async () => {
                      if (!isSuperAdmin) return;
                      const logsRes = await fetch('/api/sync/simak').catch(() => null);
                      if (logsRes && logsRes.ok) {
                        const logsData = await logsRes.json();
                        setSyncLogs(logsData.logs || []);
                      }
                    })(),
                    refreshPostsList(),
                  ]);
                  setSyncVersion((v) => v + 1);
                  notify('Sinkronisasi terpadu SIMAK selesai');
                }}
              />
            )}
            <Link
              href={tab === 'achievements' ? `${basePath}/konten/baru?kategori=Prestasi` : `${basePath}/konten/baru`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#058fd3] px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold transition-colors hover:bg-[#0877ad] shrink-0 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>{tab === 'achievements' ? 'Prestasi Baru' : 'Konten Baru'}</span>
            </Link>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 hover:bg-[#058fd3] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg transition-colors shrink-0 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Lihat Web</span>
            </Link>
            {canChangeOwnPassword && (
              <button
                type="button"
                onClick={() => setShowChangePasswordModal(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 hover:bg-[#058fd3] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg transition-colors shrink-0 whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Ganti Password</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold bg-red-600/80 hover:bg-red-600 px-3 py-2 rounded-lg transition-colors shrink-0 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {isStudent && <StudentContentSopBanner />}

        {isPembina && (
          <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3.5 text-xs sm:text-sm text-sky-900 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#058fd3] shrink-0 mt-0.5" />
              <div>
                <strong>Akses Pembina Ekstrakurikuler &amp; OSIS:</strong> Bapak/Ibu dapat meninjau, menyetujui, atau mengembalikan artikel dan dokumentasi foto siswa dari seluruh unit binaan di bawah ini.
              </div>
            </div>
            {studentUnits.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pl-6">
                {studentUnits.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setUnitFilter('Semua')}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        unitFilter === 'Semua'
                          ? 'bg-[#16163f] text-white border-[#16163f]'
                          : 'bg-white text-sky-900 border-sky-200 hover:border-[#058fd3]'
                      }`}
                    >
                      Semua Binaan ({studentUnits.length})
                    </button>
                    {studentUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnitFilter(u)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                          unitFilter === u
                            ? 'bg-[#058fd3] text-white border-[#058fd3]'
                            : 'bg-white text-sky-900 border-sky-200 hover:border-[#058fd3]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white text-sky-900 border border-sky-200">
                    Unit Binaan: {studentUnits[0]}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {isArticleAdminUser && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>Akses Admin Artikel Web (Guru):</strong> Bapak/Ibu dapat memverifikasi dan mengelola seluruh artikel, prestasi, galeri semua ekstrakurikuler, Halaman Navigasi, serta semua Struktur Organisasi (Sekolah, OSIS, MPK, dan Ekstrakurikuler). Sinkronisasi data SIMAK dan pengaturan sistem tetap khusus Super Admin.
            </div>
          </div>
        )}

        {/* Tabs Navigation */}
        {canEditEditorial ? (
          <nav
            aria-label="Navigasi CMS Admin"
            className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-sm space-y-2.5"
          >
            <div className="space-y-1.5 rounded-xl border border-sky-300 bg-sky-100 p-2 sm:p-3 shadow-inner">
              <p className="px-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                Menu Utama: Pilih Grup
              </p>
              <div className={`grid grid-cols-2 ${isGlobalAdmin ? 'sm:grid-cols-4' : 'sm:grid-cols-2'} gap-1.5 sm:gap-2`}>
                {adminNavGroups.map((group) => {
                  const GroupIcon = group.icon;
                  const isGroupActive = activeNavGroup.id === group.id;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => {
                        if (!isGroupActive) {
                          const defaultTab =
                            group.id === 'publikasi' && pendingTotal === 0
                              ? 'posts'
                              : group.tabs[0].id;
                          switchTab(defaultTab);
                        }
                      }}
                      className={`flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-sm font-bold transition-all border ${
                        isGroupActive
                          ? 'bg-[#16163f] text-white border-[#16163f] shadow-sm'
                          : 'bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0 truncate">
                        <GroupIcon
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                            isGroupActive ? 'text-[#d3b574]' : 'text-[#058fd3]'
                          }`}
                        />
                        <span className="truncate">{group.label}</span>
                      </span>
                      {group.badgeCount > 0 && (
                        <span
                          className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold shrink-0 ${
                            isGroupActive
                              ? 'bg-amber-400 text-[#16163f]'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          {group.badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-[#058fd3]" />
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#058fd3]">
                    Submenu
                  </span>
                  <span className="text-[10px] text-slate-400">dari</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {activeNavGroup.label}
                  </span>
                </div>
                <span className="sm:hidden text-[10px] text-slate-400">Geser →</span>
              </div>
              <div className="sm:ml-1 flex items-center gap-1.5 overflow-x-auto sm:flex-wrap rounded-xl border-l-2 border-[#058fd3]/40 bg-slate-50/80 p-1.5 sm:p-2">
                {activeNavGroup.tabs.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  const highlightPending =
                    (item.id === 'moderation' && pendingPosts.length > 0) ||
                    (item.id === 'gallery_moderation' && pendingGalleries.length > 0);
                  const isAch = item.id === 'achievements';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => switchTab(item.id)}
                      className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors shrink-0 whitespace-nowrap ${
                        active
                          ? isAch
                            ? 'bg-amber-50 text-amber-900 border border-amber-300 shadow-xs'
                            : 'bg-sky-50 text-[#015F91] border border-sky-200 shadow-xs'
                          : highlightPending
                            ? 'bg-amber-50/70 text-amber-900 border border-amber-200 hover:bg-amber-100'
                            : 'text-slate-600 hover:bg-white border border-transparent'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                          active
                            ? isAch
                              ? 'text-amber-700'
                              : 'text-[#058fd3]'
                            : isAch
                              ? 'text-amber-600'
                              : 'text-slate-400'
                        }`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        ) : (
          <div className="bg-white p-1.5 sm:p-2 rounded-xl border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between px-1 sm:hidden">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Menu Navigasi</span>
              <span className="text-[10px] text-slate-400">Geser →</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto sm:flex-wrap pb-0.5 sm:pb-0">
              {tabsList.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                const highlightPending =
                  (item.id === 'moderation' && pendingPosts.length > 0) ||
                  (item.id === 'gallery_moderation' && pendingGalleries.length > 0);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors shrink-0 whitespace-nowrap ${
                      active
                        ? 'bg-[#16163f] text-white shadow-xs'
                        : highlightPending
                          ? 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
                          : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 0: MODERATION QUEUE ARTIKEL (GURU / SUPERADMIN) */}
        {tab === 'moderation' && canApprove && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <h2 className="font-bold text-base sm:text-lg text-[#16163f]">
                    {isPembina
                      ? 'Persetujuan Artikel Siswa Binaan'
                      : 'Persetujuan Artikel Kiriman Siswa'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isPembina
                      ? `Menampilkan seluruh kiriman artikel siswa dari unit binaan: ${studentUnits.join(', ') || '-'}.`
                      : 'Periksa judul, ejaan, kesesuaian isi, dan foto cover artikel sebelum menayangkan ke halaman publik website sekolah.'}
                  </p>
                </div>
                <span className="self-start sm:self-auto shrink-0 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  Menunggu Review ({pendingPosts.length})
                </span>
              </div>

              {pendingPosts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center space-y-2.5">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="font-semibold text-sm text-[#16163f]">
                    Semua artikel siswa sudah diperiksa
                  </p>
                  <p className="text-xs text-slate-500">
                    Belum ada artikel atau berita baru yang menunggu persetujuan.
                  </p>
                  {pendingGalleries.length > 0 && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => switchTab('gallery_moderation')}
                        className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 hover:bg-[#058fd3] text-[#015F91] hover:text-white border border-sky-200 px-4 py-1.5 text-xs font-bold transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>
                          Ada {pendingGalleries.length} foto galeri menunggu persetujuan → Buka Persetujuan Galeri
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Pending Posts */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#16163f] uppercase tracking-wider">
                      Menunggu Review ({pendingPosts.length})
                    </h3>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {pendingPosts.map((p) => {
                        return (
                          <div key={p.id} className="p-4 bg-white space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex items-start gap-3 min-w-0">
                                <img
                                  src={p.coverImage}
                                  alt={p.title}
                                  className="w-20 h-14 rounded-lg object-cover bg-slate-100 shrink-0"
                                />
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-[#058fd3]">{p.category}</span>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                                      <Calendar className="w-3 h-3 text-[#058fd3]" />
                                      {formatEventDateRange(p.eventStartDate, p.eventEndDate, p.publishedAt)}
                                    </span>
                                    <StatusBadge status={p.status} />
                                  </div>
                                  <div className="font-bold text-sm text-[#16163f]">{p.title}</div>
                                  <div className="text-xs text-slate-500">
                                    Pengirim: <strong>{p.authorName || 'Kontributor'}</strong>
                                    {p.unit ? <> • Unit: <strong>{p.unit}</strong></> : null}
                                  </div>
                                  <p className="text-xs text-slate-600 line-clamp-2">{p.excerpt}</p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setReviewingPost(p)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16163f] hover:bg-[#058fd3] text-white text-xs font-bold transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Review &amp; Edit</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 0B: PERSETUJUAN GALERI FOTO (TERPISAH DARI ARTIKEL) */}
        {tab === 'gallery_moderation' && canApprove && (
          <GalleryApprovalTab
            galleries={visibleGalleries}
            isPembina={isPembina}
            studentUnits={studentUnits}
            moderatingKey={moderatingKey}
            onModerate={moderateGallery}
            onBulkApprove={bulkApproveGalleries}
            onEdit={(g) => setEditingGallery(g)}
            onDelete={deleteGallery}
            onZoomImage={(url, title) => setPreviewImage({ url, title })}
          />
        )}

        {tab === 'returned' && canApprove && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#16163f]">
                  Artikel Dikembalikan ke Siswa ({returnedPosts.length})
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Artikel dengan catatan revisi yang menunggu diperbaiki dan diajukan ulang oleh siswa.
                </p>
              </div>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                Perlu Revisi: {returnedPosts.length}
              </span>
            </div>

            {returnedPosts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  Belum ada artikel yang dikembalikan ke siswa.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {returnedPosts.map((post) => (
                  <article key={post.id} className="space-y-3 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        {post.coverImage && (
                          <img
                            src={post.coverImage}
                            alt=""
                            className="h-14 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
                          />
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#058fd3]">{post.category}</span>
                            <StatusBadge status={post.status} />
                          </div>
                          <h3 className="font-bold text-sm text-[#16163f]">{post.title}</h3>
                          <p className="text-xs text-slate-500">
                            Pengirim: <strong>{post.authorName || 'Kontributor'}</strong>
                            {post.unit ? <> | Unit: <strong>{post.unit}</strong></> : null}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReviewingPost(post)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#16163f] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#058fd3]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Review &amp; Edit
                      </button>
                    </div>
                    {post.reviewNote && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-950">
                        <ExpandableReviewNote reviewedBy={post.reviewedBy} note={post.reviewNote} />
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 1 & ACHIEVEMENTS: BERITA & KONTEN / PRESTASI SISWA */}
        {(tab === 'posts' || (tab === 'achievements' && canCreateAchievement)) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={savePost}
              className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  {isAchievementTab ? (
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                      <Trophy className="w-4 h-4" />
                    </span>
                  ) : (
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-[#058fd3] border border-sky-200">
                      <Newspaper className="w-4 h-4" />
                    </span>
                  )}
                  <div>
                    <h2 className="font-bold text-lg text-[#16163f]">
                      {isAchievementTab
                        ? editingPostId
                          ? 'Edit Prestasi Siswa'
                          : isStudent
                            ? 'Ajukan Prestasi Siswa Baru'
                            : 'Input Prestasi Siswa Baru'
                        : editingPostId
                          ? 'Edit Konten Berita'
                          : isStudent
                            ? 'Ajukan Konten Baru'
                            : 'Tambah Konten Berita Baru'}
                    </h2>
                    {isAchievementTab && (
                      <p className="text-[11px] text-slate-500">
                        Khusus Admin Sekolah &amp; OSIS • Tampil di section Prestasi Siswa halaman depan.
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`${basePath}/konten/baru${isAchievementTab ? '?kategori=Prestasi' : ''}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:border-[#058fd3] hover:text-[#058fd3]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Editor Lengkap</span>
                  </Link>
                  {editingPostId && (
                    <button
                      type="button"
                      onClick={() => resetPostForm(tab)}
                      className="text-xs text-[#058fd3] font-semibold px-2 py-1"
                    >
                      + Buat Baru
                    </button>
                  )}
                </div>
              </div>

              {isStudent && !isAchievementTab && <StudentContentSopBanner compact />}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isAchievementTab ? 'Judul Prestasi / Kejuaraan' : 'Judul Konten'}
                </label>
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  placeholder={
                    isAchievementTab
                      ? 'Contoh: Juara 1 Lomba Karya Tulis Ilmiah Tingkat Nasional 2026...'
                      : 'Judul konten atau laporan kegiatan...'
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kategori</label>
                  {isAchievementTab ? (
                    <div className="px-3 py-2 rounded-lg border border-amber-200 bg-amber-50/70 text-xs font-bold text-amber-900 inline-flex items-center gap-2 w-full">
                      <Trophy className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>Prestasi (Terkait Section Prestasi Siswa)</span>
                    </div>
                  ) : (
                    <>
                      <select
                        value={postCategory}
                        onChange={(e) => setPostCategory(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      >
                        {postCategoryOptions.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      {!canEditEditorial && (
                        <p className="mt-1.5 rounded-lg border border-sky-200/80 bg-sky-50/70 px-2.5 py-1.5 text-[11px] leading-snug text-slate-600">
                          Kategori dibatasi untuk menjaga kerapian publikasi. Laporan prestasi / juara lomba silakan diajukan siswa melalui aplikasi <strong>SIMAK DOSMAN</strong>.
                        </p>
                      )}
                      {isGlobalAdmin && !showInlineAddCategory && (
                        <button
                          type="button"
                          onClick={() => setShowInlineAddCategory(true)}
                          className="mt-1.5 text-[11px] font-semibold text-[#058fd3] hover:text-[#16163f]"
                        >
                          + Tambah kategori baru
                        </button>
                      )}
                      {isGlobalAdmin && showInlineAddCategory && (
                        <div className="mt-2 flex items-center gap-1.5">
                          <input
                            type="text"
                            value={inlineCategoryInput}
                            onChange={(e) => setInlineCategoryInput(e.target.value)}
                            maxLength={40}
                            placeholder="Nama kategori baru..."
                            className="flex-1 min-w-0 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#058fd3]"
                          />
                          <button
                            type="button"
                            disabled={savingCategories || !inlineCategoryInput.trim()}
                            onClick={() => handleAddCategory(inlineCategoryInput, true)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#058fd3] text-white text-xs font-semibold disabled:opacity-50"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowInlineAddCategory(false);
                              setInlineCategoryInput('');
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                            title="Batal"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status Pengiriman</label>
                  {isStudent &&
                  editingPostId &&
                  posts.find((item) => item.id === editingPostId)?.status === 'rejected' ? (
                    <div className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900">
                      Menyimpan akan mengajukan ulang ke Menunggu Review.
                    </div>
                  ) : (
                    <select
                      value={postStatus}
                      onChange={(e) =>
                        setPostStatus(e.target.value as 'published' | 'pending' | 'draft')
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    >
                      {canApprove && <option value="published">Langsung Tayangkan</option>}
                      <option value="pending">Ajukan Persetujuan Guru</option>
                      <option value="draft">Simpan sebagai Draf</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isAchievementTab ? 'Tanggal Capaian / Lomba (Dari)' : 'Tanggal Kegiatan (Dari)'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={postEventStartDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPostEventStartDate(val);
                      if (postEventEndDate && val && postEventEndDate < val) {
                        setPostEventEndDate('');
                      }
                    }}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tanggal Selesai (Sampai — opsional)
                  </label>
                  <input
                    type="date"
                    min={postEventStartDate || undefined}
                    value={postEventEndDate}
                    onChange={(e) => setPostEventEndDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Urutan tampilan di website mengikuti tanggal kegiatan berlangsung.
                  </p>
                </div>
              </div>

              {(isStudent || isPembina) && (isAchievementTab ? osisUnits : studentUnits).length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isAchievementTab
                      ? 'Unit Pengirim Prestasi (Khusus OSIS)'
                      : isPembina
                        ? 'Unit Ekstrakurikuler / OSIS Binaan'
                        : 'Unit Organisasi / Ekstrakurikuler Pengirim'}
                  </label>
                  {(isAchievementTab ? osisUnits : studentUnits).length > 1 ? (
                    <select
                      value={postUnit || (isAchievementTab ? osisUnits[0] : studentUnits[0])}
                      onChange={(e) => setPostUnit(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-sky-50/50"
                    >
                      {(isAchievementTab ? osisUnits : studentUnits).map((unitOpt) => (
                        <option key={unitOpt} value={unitOpt}>
                          {unitOpt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="px-3 py-2 rounded-lg border border-sky-200 bg-sky-50 text-xs font-semibold text-sky-800">
                      {(isAchievementTab ? osisUnits : studentUnits)[0]}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isAchievementTab
                    ? 'Foto Dokumentasi / Cover Prestasi (otomatis WebP)'
                    : 'Gambar Cover (otomatis dikompresi WebP)'}
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  {postCover && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={postCover}
                      alt="Pratinjau cover"
                      className="w-20 h-12 rounded-lg object-cover border border-slate-200 bg-slate-50 shrink-0"
                    />
                  )}
                  <input
                    type="text"
                    value={postCover}
                    onChange={(e) => setPostCover(e.target.value)}
                    className="min-w-0 flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <label className="cursor-pointer inline-flex items-center justify-center gap-1 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingFiles ? '...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) handleUpload(f, setPostCover);
                        }}
                      />
                    </label>
                    {canApprove && postCover && (
                      <button
                        type="button"
                        onClick={() =>
                          setCropTarget({
                            src: postCover,
                            title: postTitle || 'Rotate & Crop Cover',
                            defaultAspect: '16:9',
                            onApplied: (url) => {
                              setPostCover(url);
                              notify('Cover berhasil di-rotate/crop & diperbarui');
                            },
                          })
                        }
                        className="inline-flex items-center justify-center gap-1 bg-sky-50 hover:bg-sky-100 text-[#015F91] px-3 py-2 rounded-lg text-xs font-bold border border-sky-200"
                        title="Rotate, zoom, dan crop gambar cover"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        <span>Rotate &amp; Crop</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    {isAchievementTab ? 'Rincian & Deskripsi Prestasi' : 'Isi Konten'}
                  </label>
                  {isAchievementTab && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (postContent.replace(/<[^>]+>/g, '').trim()) {
                          const confirmed = await swalConfirm({
                            title: 'Tambahkan Template Prestasi?',
                            text: 'Tambahkan template prestasi ke isi konten saat ini?',
                            confirmText: 'Ya, Tambahkan',
                            icon: 'question',
                            variant: 'primary',
                          });
                          if (!confirmed) {
                            return;
                          }
                        }
                        const tpl = `<p><strong>Gianyar</strong> — Peserta didik SMA Negeri 1 Gianyar kembali menorehkan prestasi membanggakan pada ajang <em>[Nama Lomba / Kejuaraan]</em> yang diselenggarakan oleh <em>[Penyelenggara]</em>.</p><h3>Detail Prestasi</h3><ul><li><strong>Peraih Prestasi:</strong> [Nama Siswa &amp; Kelas / Tim]</li><li><strong>Peringkat / Capaian:</strong> [Juara 1 / Medali Emas]</li><li><strong>Tingkat:</strong> [Kabupaten / Provinsi / Nasional / Internasional]</li><li><strong>Pembina:</strong> [Nama Guru Pembina]</li></ul>`;
                        setPostContent((prev) => (prev.trim() ? `${prev}\n${tpl}` : tpl));
                        setEditorKey((k) => k + 1);
                      }}
                      className="text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-md transition-colors"
                    >
                      + Isi Template Prestasi
                    </button>
                  )}
                </div>
                <RichTextEditor
                  value={postContent}
                  onChange={setPostContent}
                  resetKey={`${editingPostId ?? 'new'}-${tab}-${editorKey}`}
                  onUploadImage={uploadSingleFile}
                  maxPhotos={maxArticlePhotos}
                  placeholder={
                    isAchievementTab
                      ? 'Tuliskan peraih prestasi (nama & kelas), tingkat kejuaraan, penyelenggara, pembina, dan catatan kegiatan...'
                      : 'Tulis isi konten atau laporan kegiatan di sini. Gunakan tombol di atas untuk judul, daftar, tautan, tabel, atau menyisipkan foto...'
                  }
                />
              </div>

              <PostSocialLinksEditor
                links={postSocialLinks}
                onChange={setPostSocialLinks}
                compact
              />

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="submit"
                  disabled={savingPost || uploadingFiles}
                  className="flex-1 py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {isStudent ? <Send className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>
                    {savingPost
                      ? 'Menyimpan...'
                      : editingPostId
                        ? isStudent
                          ? 'Kirim Ulang untuk Persetujuan'
                          : isAchievementTab
                            ? 'Perbarui Prestasi'
                            : 'Perbarui Konten'
                        : isStudent
                          ? isAchievementTab
                            ? 'Ajukan Prestasi ke Pembina OSIS'
                            : 'Ajukan Konten ke Admin Guru'
                          : isAchievementTab
                            ? 'Simpan / Terbitkan Prestasi'
                            : 'Simpan / Terbitkan'}
                  </span>
                </button>
                {isStudent &&
                  editingPostId &&
                  posts.find((item) => item.id === editingPostId)?.status !== 'published' && (
                    <button
                      type="button"
                      disabled={savingPost}
                      onClick={() => void deletePost(editingPostId)}
                      className="sm:w-auto px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                      title="Hapus permanen artikel ini jika batal dikirim"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Hapus Artikel</span>
                    </button>
                  )}
              </div>
            </form>

            <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-base text-[#16163f]">
                  {isAchievementTab
                    ? `Daftar Prestasi (${filteredTabPosts.length})`
                    : isStudent
                      ? `Kiriman Konten Unit (${filteredTabPosts.length})`
                      : `Daftar Konten (${filteredTabPosts.length})`}
                </h2>
                {isAchievementTab && isGlobalAdmin && (
                  <button
                    type="button"
                    disabled={syncingAchievements}
                    onClick={syncAchievementsFromSimak}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold disabled:opacity-60 transition-colors"
                    title="Tarik prestasi terverifikasi terbaru dari SIMAK DOSMAN"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingAchievements ? 'animate-spin' : ''}`} />
                    <span>{syncingAchievements ? 'Menarik...' : 'Tarik SIMAK'}</span>
                  </button>
                )}
              </div>

              {isStudent && adminUnit && (
                <p className="text-[11px] text-slate-500">
                  Menampilkan arsip kiriman milik sendiri &amp; kepengurusan sebelumnya untuk unit <strong>{adminUnit}</strong>. Konten yang sudah terbit terkunci dan hanya bisa direvisi jika dikembalikan Admin Guru.
                </p>
              )}

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={activeTabSearch}
                  onChange={(e) =>
                    isAchievementTab
                      ? setAchievementSearch(e.target.value)
                      : setPostSearch(e.target.value)
                  }
                  placeholder={
                    isAchievementTab
                      ? 'Cari prestasi, ekstra, atau siswa...'
                      : 'Cari judul berita atau kategori...'
                  }
                  className="w-full border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#058fd3]"
                />
              </div>

              {filteredTabPosts.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  {activeTabSearch.trim()
                    ? 'Tidak ada data yang cocok dengan pencarian.'
                    : isAchievementTab
                      ? 'Belum ada data prestasi. Gunakan formulir di kiri atau klik Tarik SIMAK.'
                      : 'Belum ada konten. Gunakan formulir di sebelah kiri untuk mengajukan konten baru.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[82vh] overflow-y-auto pr-1">
                  {filteredTabPosts.map((p) => {
                    const lockedForStudent = isStudent && p.status === 'published';
                    const isReturning = returnPostId === p.id;
                    const pUnit = resolvePostUnit(p);
                    const fromSimak = p.authorName === 'SIMAK DOSMAN';
                    const studentReviewable =
                      canApprove && !fromSimak && (p.status === 'pending' || p.status === 'rejected');
                    const candidatePhotos = postPhotosMap.get(p.id) || (p.coverImage ? [p.coverImage] : []);
                    return (
                      <div key={p.id} className="py-3 space-y-2">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              p.coverImage &&
                              setPreviewImage({
                                url: p.coverImage,
                                title: p.title,
                                postId: p.id,
                                currentCover: p.coverImage,
                                photos: candidatePhotos,
                              })
                            }
                            title={
                              candidatePhotos.length > 1
                                ? `Klik untuk melihat ${candidatePhotos.length} foto & ganti cover`
                                : 'Klik untuk memperbesar gambar'
                            }
                            className="relative shrink-0 rounded-lg overflow-hidden bg-slate-50 border border-slate-200/80 hover:border-[#058fd3] hover:ring-2 hover:ring-[#058fd3]/20 transition-all cursor-zoom-in"
                          >
                            <img
                              src={p.coverImage}
                              alt={p.title}
                              className="w-14 h-11 object-contain p-0.5 block"
                            />
                            {candidatePhotos.length > 1 && (
                              <span className="absolute right-0.5 bottom-0.5 rounded bg-slate-900/80 text-white text-[9px] font-bold px-1 py-0.2 leading-tight">
                                +{candidatePhotos.length - 1}
                              </span>
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-xs sm:text-[13px] text-[#16163f] line-clamp-2 leading-snug">
                              {p.title}
                            </div>
                            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-1">
                              <span
                                className={`font-medium ${
                                  isAchievementCategory(p.category) ? 'text-amber-700' : 'text-[#058fd3]'
                                }`}
                              >
                                {p.category}
                              </span>
                              {fromSimak && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                                  SIMAK
                                </span>
                              )}
                              {pUnit && (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200 text-[10px] font-semibold">
                                  {pUnit}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Calendar className="w-3 h-3 text-[#058fd3]" />
                                {formatEventDateRange(p.eventStartDate, p.eventEndDate, p.publishedAt)}
                              </span>
                              <StatusBadge status={p.status} />
                            </div>
                            {p.authorName && (
                              <div className="text-[10.5px] text-slate-400 mt-0.5 truncate">
                                oleh {p.authorName}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {lockedForStudent ? (
                            <>
                              <span
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 text-slate-500 text-[11px] font-semibold"
                                title="Konten sudah tayang dan tidak dapat dihapus atau diedit siswa"
                              >
                                <Lock className="w-3 h-3" />
                                <span>Terkunci</span>
                              </span>
                              <Link
                                href={`/berita/${p.slug}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[#058fd3] hover:bg-sky-50 text-[11px] font-semibold"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Lihat</span>
                              </Link>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEditPost(p)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#058fd3] text-[11px] font-semibold"
                                title="Edit di form samping"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <Link
                                href={`${basePath}/konten/baru?edit=${p.id}`}
                                className="p-1.5 rounded-md text-slate-600 hover:bg-sky-50 hover:text-[#058fd3]"
                                title="Buka editor lengkap dan preview"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                              {studentReviewable ? (
                                <button
                                  type="button"
                                  onClick={() => setReviewingPost(p)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#16163f] hover:bg-[#058fd3] text-white text-[11px] font-bold"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>Review &amp; Edit</span>
                                </button>
                              ) : (
                                <>
                                  {canApprove && p.status === 'published' && (
                                    <button
                                      type="button"
                                      disabled={moderatingKey === `post-${p.id}`}
                                      onClick={() => moderatePost(p, 'draft')}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-semibold disabled:opacity-50"
                                      title="Jadikan Draf (sembunyikan dari publik tanpa menghapus)"
                                    >
                                      <FileText className="w-3 h-3" />
                                      <span>Draft</span>
                                    </button>
                                  )}
                                  {canApprove && p.status !== 'published' && (
                                    <button
                                      type="button"
                                      disabled={moderatingKey === `post-${p.id}`}
                                      onClick={() => moderatePost(p, 'published')}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold disabled:opacity-50"
                                      title="Publikasikan artikel ini ke halaman publik"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Publish</span>
                                    </button>
                                  )}
                                  {canApprove && !fromSimak && p.status === 'published' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReturnPostId(isReturning ? null : p.id);
                                        setReturnPostNote('');
                                      }}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-semibold"
                                      title="Kembalikan artikel ini ke siswa dengan catatan masukan revisi"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>Kembalikan</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => deletePost(p.id)}
                                    className="p-1.5 rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600"
                                    title="Hapus"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </>
                          )}
                        </div>

                        {canApprove && !fromSimak && isReturning && (
                          <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 space-y-2">
                            <textarea
                              rows={2}
                              value={returnPostNote}
                              onChange={(e) => setReturnPostNote(e.target.value)}
                              placeholder="Tulis masukan / alasan kenapa artikel dikembalikan ke siswa (mis. foto buram, ejaan judul, dll.)..."
                              className="w-full border border-amber-300 rounded-md px-2.5 py-1.5 text-xs bg-white focus:border-amber-500 focus:outline-none"
                            />
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                disabled={moderatingKey === `post-${p.id}`}
                                onClick={async () => {
                                  const note = returnPostNote.trim();
                                  if (note.length < 5) {
                                    void swalWarning('Catatan revisi untuk siswa wajib diisi minimal 5 karakter.');
                                    return;
                                  }
                                  await moderatePost(p, 'rejected', note);
                                  setReturnPostId(null);
                                  setReturnPostNote('');
                                }}
                                className="flex-1 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold disabled:opacity-50"
                              >
                                Kirim Masukan &amp; Kembalikan ke Siswa
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReturnPostId(null);
                                  setReturnPostNote('');
                                }}
                                className="px-2.5 py-1.5 rounded-md bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        )}

                        {p.status === 'rejected' && p.reviewNote && (
                          <div className="rounded-lg bg-amber-50 border-2 border-amber-400 px-3 py-2.5 text-[12px] text-amber-950 space-y-2">
                            <div className="font-bold uppercase tracking-wide text-[11px] text-amber-800">
                              Perlu Revisi
                            </div>
                            <ExpandableReviewNote reviewedBy={p.reviewedBy} note={p.reviewNote} />
                            {isStudent && (
                              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => startEditPost(p)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit &amp; Ajukan Ulang</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void deletePost(p.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-300 bg-white hover:bg-red-50 text-red-700 font-bold"
                                  title="Hapus artikel ini jika tidak jadi dikirim"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Hapus Artikel</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: GALLERY */}
        {tab === 'gallery' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={addGallery}
              className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4 h-fit"
            >
              <div>
                <h2 className="font-bold text-base sm:text-lg text-[#16163f]">
                  {isStudent ? 'Unggah Dokumentasi Kegiatan' : 'Tambah Foto Galeri'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih hingga 25 foto terbaik per kegiatan. Foto otomatis dikompresi menjadi WebP ringan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Ekskul / Album</label>
                  <select
                    value={galAlbum}
                    onChange={(e) => setGalAlbum(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  >
                    {(isStudent || isPembina) && studentUnits.length > 0 ? (
                      studentUnits.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))
                    ) : (
                      <>
                        {dynamicAlbumOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                        <option value="__custom__">+ Lainnya...</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tahun Terbit</label>
                  <input
                    type="number"
                    min={2020}
                    max={2099}
                    required
                    value={galYear}
                    onChange={(e) => setGalYear(Number(e.target.value) || new Date().getFullYear())}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {galAlbum === '__custom__' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nama Ekskul / Kegiatan Baru
                  </label>
                  <input
                    type="text"
                    required
                    value={galCustomAlbum}
                    onChange={(e) => setGalCustomAlbum(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    placeholder="Contoh: PMR / Teater / Basket..."
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isStudent
                    ? 'Tautkan ke Artikel Kegiatan * (Wajib)'
                    : 'Tautkan ke Konten / Artikel (Opsional)'}
                </label>
                {isStudent && visiblePosts.length === 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2">
                    <p className="text-xs text-amber-900 leading-relaxed">
                      <strong>Syarat Galeri Siswa:</strong> Minimal buat <strong>1 artikel kegiatan</strong> terlebih dahulu agar foto dokumentasi dapat diajukan dan disetujui Admin untuk tampil di website.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('posts')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3 py-1.5 transition-colors"
                    >
                      <span>Buat Artikel Kegiatan Sekarang</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <select
                      required={isStudent}
                      value={galPostId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const prevPost = galPostId
                          ? visiblePosts.find((p) => String(p.id) === galPostId)
                          : undefined;
                        const nextPost = nextId
                          ? visiblePosts.find((p) => String(p.id) === nextId)
                          : undefined;
                        setGalPostId(nextId);
                        if (nextPost) {
                          if (!galTitle.trim() || (prevPost && galTitle.trim() === prevPost.title)) {
                            setGalTitle(nextPost.title);
                          }
                          const yearStr = (nextPost.eventStartDate || nextPost.publishedAt || '').slice(0, 4);
                          const parsedYear = Number(yearStr);
                          if (parsedYear >= 2020 && parsedYear <= 2099) {
                            setGalYear(parsedYear);
                          }
                        }
                      }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                    >
                      <option value="">
                        {isStudent
                          ? '— Pilih Artikel Kegiatan Anda (Wajib) —'
                          : '— Tidak ditautkan (Galeri berdiri sendiri) —'}
                      </option>
                      {visiblePosts.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.title}
                          {p.status !== 'published'
                            ? ` (${p.status === 'pending' ? 'Menunggu' : p.status === 'rejected' ? 'Revisi' : 'Draf'})`
                            : ''}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {isStudent
                        ? 'Foto galeri siswa wajib ditautkan ke artikel kegiatan dan akan tampil di website setelah disetujui Admin.'
                        : 'Jika ditautkan, foto juga tampil di bawah artikel terkait. Jika kosong, galeri berdiri sendiri dengan judulnya sendiri.'}
                    </p>
                  </>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Judul / Keterangan Kegiatan</label>
                <input
                  type="text"
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  placeholder="Contoh: Pelantikan Pengurus OSIS 2026..."
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-600">
                    Upload Foto (maks. {MAX_GALLERY_PHOTOS} foto, otomatis WebP)
                  </label>
                  {galUrls.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setGalUrls([])}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      Hapus semua ({galUrls.length})
                    </button>
                  )}
                </div>
                <label className="cursor-pointer w-full flex items-center justify-center gap-2 bg-[#F4F9FF] hover:bg-sky-100 text-[#015F91] px-3 py-3 rounded-xl text-xs font-bold border border-dashed border-[#058fd3]/50 transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>
                    {uploadingFiles
                      ? 'Mengompresi & Mengunggah...'
                      : `Pilih Foto dari Perangkat (${galUrls.length}/${MAX_GALLERY_PHOTOS})`}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        void handleMultiGalleryUpload(e.target.files);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>

                {galUrls.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1 max-h-72 overflow-y-auto pr-1">
                    {galUrls.map((url, idx) => (
                      <div key={url + idx} className="relative rounded-lg overflow-hidden border border-slate-200 aspect-square bg-slate-100">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setGalUrls((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-red-600"
                          title="Hapus foto ini"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  value={galUrlInput}
                  onChange={(e) => setGalUrlInput(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  placeholder="Atau tempel URL foto (/uploads/...)"
                />
              </div>

              <button
                type="submit"
                disabled={savingGal || uploadingFiles || (isStudent && !galPostId)}
                className="w-full py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isStudent ? <Send className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>
                  {savingGal
                    ? 'Menyimpan...'
                    : isStudent
                      ? 'Ajukan ke Admin Guru'
                      : 'Terbitkan ke Galeri'}
                </span>
              </button>
            </form>

            <AdminGalleryFoldersList
              galleries={visibleGalleries}
              isStudent={isStudent}
              onEdit={(g) => setEditingGallery(g)}
              onDelete={deleteGallery}
              onZoomImage={(url, title) => setPreviewImage({ url, title })}
            />
          </div>
        )}

        {/* TAB HALAMAN NAVIGASI (ADMIN & ADMIN ARTIKEL) */}
        {tab === 'pages' && canEditEditorial && (
          <NavPagesAdminTab
            uploadFile={uploadSingleFile}
            onNotify={notify}
            onOpenStrukturTab={() => setTab('struktur')}
          />
        )}

        {/* TAB TRACER STUDY ALUMNI (ADMIN & ADMIN ARTIKEL) */}
        {tab === 'tracer' && canEditEditorial && <TracerStudyAdminTab />}

        {/* TAB KEGIATAN & LOMBA MULTI-EVENT (KHUSUS GLOBAL ADMIN / SUPERADMIN) */}
        {tab === 'events' && isGlobalAdmin && <EventsAdminTab isSuperAdmin={isSuperAdmin} />}

        {/* TAB PROFIL GURU & PEGAWAI (KHUSUS SUPER ADMIN) */}
        {tab === 'staff' && isGlobalAdmin && (
          <StaffAdminTab key={`staff-${syncVersion}`} />
        )}

        {/* TAB EKSTRAKURIKULER (ADMIN & ADMIN ARTIKEL - EDIT BAGAN SEMUA EKSTRA) */}
        {tab === 'ekstra' && canEditEditorial && (
          <ExtracurricularAdminTab
            key={`ekstra-${syncVersion}`}
            readOnlyCatalog={!isGlobalAdmin}
          />
        )}

        {/* TAB STRUKTUR ORGANISASI (SEKOLAH / OSIS / MPK) */}
        {tab === 'struktur' && canEditEditorial && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-2 inline-flex flex-wrap gap-1.5 shadow-xs">
              {(
                [
                  { id: 'sekolah', label: 'Struktur Sekolah' },
                  { id: 'osis', label: 'Bagan & Pengurus OSIS' },
                  { id: 'mpk', label: 'Bagan & Pengurus MPK' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setStrukturSubTab(sub.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                    strukturSubTab === sub.id
                      ? 'bg-[#16163f] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {strukturSubTab === 'sekolah' && (
              <OrgStructureAdminTab
                initialData={parseOrgStructure(settings.orgStructureJson)}
                uploadFile={uploadSingleFile}
                onSave={saveOrgStructure}
              />
            )}

            {strukturSubTab === 'osis' && (
              <StudentOrgAdminTab
                key={`osis-${syncVersion}`}
                initialData={parseStudentOrg(settings.osisStructureJson, 'osis')}
                saveEndpoint="/api/student-org/osis"
                publicPath="/halaman/pengurus-osis"
                onSaved={(serialized) => {
                  setSettings((prev) => ({ ...prev, osisStructureJson: serialized }));
                  notify('Struktur OSIS berhasil disimpan');
                }}
              />
            )}

            {strukturSubTab === 'mpk' && (
              <StudentOrgAdminTab
                key={`mpk-${syncVersion}`}
                initialData={parseStudentOrg(settings.mpkStructureJson, 'mpk')}
                saveEndpoint="/api/student-org/mpk"
                publicPath="/halaman/pengurus-mpk"
                onSaved={(serialized) => {
                  setSettings((prev) => ({ ...prev, mpkStructureJson: serialized }));
                  notify('Struktur MPK berhasil disimpan');
                }}
              />
            )}
          </div>
        )}

        {/* TAB SCOPED: BAGAN & FOTO OSIS (KETUA / PENGELOLA OSIS) */}
        {tab === 'my_osis' && canEditOsisScoped && (
          <StudentOrgAdminTab
            key={`my-osis-${syncVersion}`}
            initialData={parseStudentOrg(settings.osisStructureJson, 'osis')}
            saveEndpoint="/api/student-org/osis"
            publicPath="/halaman/pengurus-osis"
            onSaved={(serialized) => {
              setSettings((prev) => ({ ...prev, osisStructureJson: serialized }));
              notify('Struktur & foto OSIS berhasil disimpan');
            }}
          />
        )}

        {/* TAB SCOPED: BAGAN & FOTO MPK (KETUA / PENGELOLA MPK) */}
        {tab === 'my_mpk' && canEditMpkScoped && (
          <StudentOrgAdminTab
            key={`my-mpk-${syncVersion}`}
            initialData={parseStudentOrg(settings.mpkStructureJson, 'mpk')}
            saveEndpoint="/api/student-org/mpk"
            publicPath="/halaman/pengurus-mpk"
            onSaved={(serialized) => {
              setSettings((prev) => ({ ...prev, mpkStructureJson: serialized }));
              notify('Struktur & foto MPK berhasil disimpan');
            }}
          />
        )}

        {/* TAB SCOPED: BAGAN PENGURUS EKSTRA (KETUA / PENGELOLA / PEMBINA EKSTRA) */}
        {tab === 'my_ekstra' && canEditEkstraScoped && (
          <ExtraOrgAdminTab
            adminUnit={adminUnit}
            isGlobalAdmin={false}
            onNotify={notify}
          />
        )}

        {/* TAB 3: AKUN PENGELOLA GURU & AKUN SISWA (TERPISAH) */}
        {(tab === 'users_guru' || tab === 'users_siswa') && canApprove && (() => {
          const isGuruTab = tab === 'users_guru';
          const allGroupUsers = isGuruTab ? guruUsers : siswaUsers;
          const visibleGroupUsers = isGuruTab ? filteredGuruUsers : filteredSiswaUsers;
          const canCreateInTab = !isGuruTab || isSuperAdmin;

          return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {canCreateInTab ? (
              <form
                onSubmit={createUser}
                className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4 h-fit"
              >
                <div>
                  <h2 className="font-bold text-lg text-[#16163f]">
                    {isGuruTab ? 'Buat Akun Pengelola Guru' : 'Buat Akun Kontributor Siswa'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isGuruTab
                      ? 'Tambahkan akun guru/pembina atau superadmin yang dapat memoderasi dan mempublikasikan konten.'
                      : 'Berikan 1 akun per unit/ekskul siswa (OSIS, Jurnalistik, TGM, SISPALA). Kiriman mereka otomatis masuk ke antrean persetujuan guru.'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Username Login</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    placeholder={isGuruTab ? 'Contoh: NIP atau username guru' : 'Contoh: NISN, osis_dosman, atau jurnalistik'}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isGuruTab ? 'Nama Guru / Penanggung Jawab' : 'Nama Siswa / Tim Ekskul'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    placeholder={isGuruTab ? 'Contoh: I Wayan ...' : 'Contoh: Tim Dokumentasi OSIS'}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Role Akses</label>
                    {isGuruTab ? (
                      <select
                        value={newUserRole === 'superadmin' ? 'superadmin' : 'admin_guru'}
                        onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="admin_guru">Admin Guru (Moderator)</option>
                        <option value="superadmin">Super Admin</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        readOnly
                        value="Kontributor Siswa"
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-slate-100 text-slate-600"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Unit / Ekskul</label>
                    <input
                      type="text"
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      placeholder={isGuruTab ? 'Humas / Kurikulum / Pembina OSIS' : 'OSIS / TGM / SISPALA / Jurnalistik'}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kata Sandi Awal (min. 6 karakter)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    placeholder="Minimal 6 karakter"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingUser}
                  className="w-full py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>
                    {savingUser
                      ? 'Membuat Akun...'
                      : isGuruTab
                        ? 'Buat Akun Pengelola Guru'
                        : 'Buat Akun Siswa'}
                  </span>
                </button>
              </form>
            ) : (
              <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3 h-fit">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#058fd3]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Hak Akses Super Admin</span>
                </div>
                <h2 className="font-bold text-lg text-[#16163f]">Kelola Akun Pengelola Guru</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Penambahan, penonaktifan, atau penghapusan akun <strong>Admin Guru</strong> dan <strong>Super Admin</strong> hanya dapat dilakukan oleh akun <strong>Super Admin</strong>. Anda dapat melihat daftar pengelola guru di samping atau mengelola akun kontributor siswa di tab <strong>Akun Siswa</strong>.
                </p>
              </div>
            )}

            <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-base sm:text-lg text-[#16163f]">
                  {isGuruTab
                    ? `Daftar Akun Pengelola Guru (${visibleGroupUsers.length}/${allGroupUsers.length})`
                    : `Daftar Akun Siswa (${visibleGroupUsers.length}/${allGroupUsers.length})`}
                </h2>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={
                    isGuruTab
                      ? 'Cari nama guru, username/NIP, atau unit...'
                      : 'Cari nama siswa, username/NISN, atau unit ekskul...'
                  }
                  className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#058fd3]"
                />
              </div>

              {syncResult && (
                <div className="rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-xs text-sky-900">
                  <strong>Sinkronisasi terakhir:</strong>{' '}
                  {new Date(syncResult.syncedAt).toLocaleString('id-ID')} •{' '}
                  {syncResult.extras} ekstrakurikuler • {syncResult.created} akun baru •{' '}
                  {syncResult.updated} diperbarui • {syncResult.deactivated} dinonaktifkan
                </div>
              )}

              {syncLogs.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="text-xs font-bold text-slate-700 mb-2">Riwayat Sinkronisasi</div>
                  <div className="space-y-1">
                    {syncLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span>
                          {new Date(log.createdAt).toLocaleString('id-ID')} •{' '}
                          {log.status === 'success'
                            ? `${log.created} baru • ${log.updated} diperbarui • ${log.deactivated} dinonaktifkan`
                            : `Gagal${log.error ? `: ${log.error}` : ''}`}
                        </span>
                        <span className={log.status === 'success' ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                          {log.status === 'success' ? 'Berhasil' : 'Gagal'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {visibleGroupUsers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-8 px-4 text-center text-sm text-slate-500">
                  {userSearch.trim()
                    ? `Tidak ada akun yang cocok dengan pencarian "${userSearch.trim()}".`
                    : isGuruTab
                      ? 'Belum ada akun pengelola guru.'
                      : 'Belum ada akun kontributor siswa.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {visibleGroupUsers.map((u) => {
                    const canManageTarget = isSuperAdmin || u.role === 'kontributor_siswa';
                    return (
                      <div key={u.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#16163f]">{u.name}</span>
                            <span className="text-xs font-mono text-slate-500">@{u.username}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${u.role === 'superadmin'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : u.role === 'admin_guru'
                                  ? 'bg-sky-50 text-[#015F91] border-sky-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                            >
                              {u.role === 'superadmin'
                                ? 'Super Admin'
                                : u.role === 'admin_guru'
                                  ? 'Admin Guru'
                                  : 'Kontributor Siswa'}
                            </span>
                            {!u.isActive && (
                              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-red-50 text-red-700 border border-red-200">
                                Nonaktif
                              </span>
                            )}
                            {u.externalSource === 'simak' && (
                              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200">
                                SIMAK • {u.externalRole || 'pengelola'}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            Unit: {u.unit || '-'} • Dibuat {new Date(u.createdAt).toLocaleDateString('id-ID')}
                            {u.lastSyncedAt ? ` • Sinkron ${new Date(u.lastSyncedAt).toLocaleString('id-ID')}` : ''}
                          </div>
                        </div>

                        {canManageTarget && u.id !== adminUserId && (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => revokeUserSessions(u)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 bg-white hover:bg-slate-100 transition-colors"
                              title="Keluarkan paksa dari semua perangkat"
                            >
                              Keluarkan Sesi
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleUserActive(u)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${u.isActive
                                ? 'border-amber-200 text-amber-800 bg-amber-50 hover:bg-amber-100'
                                : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                }`}
                            >
                              {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteUser(u)}
                              className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                              title="Hapus akun"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          );
        })()}

        {/* TAB 4: SETTINGS */}
        {tab === 'settings' && canApprove && (
          <div className="space-y-6 max-w-4xl">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-lg text-[#16163f] flex items-center gap-2">
                    <Tag className="w-5 h-5 text-[#058fd3]" />
                    <span>Kelola Kategori Berita &amp; Konten</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kategori di bawah akan langsung muncul pada pilihan kategori berita di Dashboard Admin maupun Editor Konten.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingCategories}
                  onClick={async () => {
                    const confirmed = await swalConfirm({
                      title: 'Reset Daftar Kategori?',
                      text: 'Kembalikan daftar kategori ke daftar bawaan lengkap?',
                      confirmText: 'Ya, Reset',
                      icon: 'warning',
                      variant: 'warning',
                    });
                    if (confirmed) {
                      saveManagedCategories(DEFAULT_POST_CATEGORIES, 'Daftar kategori dikembalikan ke bawaan');
                    }
                  }}
                  className="text-xs font-semibold text-slate-600 hover:text-[#058fd3] border border-slate-200 px-3 py-1.5 rounded-lg"
                >
                  Reset Bawaan
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {managedCategories.map((cat) => (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-[#16163f] px-3 py-1.5 rounded-full text-xs font-semibold"
                  >
                    <span>{cat}</span>
                    {managedCategories.length > 1 && (
                      <button
                        type="button"
                        disabled={savingCategories}
                        onClick={() => handleRemoveCategory(cat)}
                        className="text-slate-400 hover:text-red-600 transition-colors"
                        title={`Hapus kategori ${cat}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCategory(newCategoryInput, false);
                    }
                  }}
                  maxLength={40}
                  placeholder="Tambah kategori baru (mis. Alumni, Komite, Lomba)..."
                  className="flex-1 min-w-0 w-full sm:w-auto border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#058fd3]"
                />
                <button
                  type="button"
                  disabled={savingCategories || !newCategoryInput.trim()}
                  onClick={() => handleAddCategory(newCategoryInput, false)}
                  className="px-4 py-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingCategories ? 'Menyimpan...' : 'Tambah Kategori'}</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={saveSettings}
              className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5"
            >
            <h2 className="font-bold text-lg text-[#16163f]">Pengaturan Beranda &amp; Identitas</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'siteName', label: 'Nama Sekolah' },
                { key: 'siteSubtitle', label: 'Subjudul / Motto' },
                { key: 'phone', label: 'Telepon' },
                { key: 'email', label: 'Email Resmi' },
                { key: 'address', label: 'Alamat' },
                { key: 'serviceHours', label: 'Jam Layanan TU (Footer)' },
                { key: 'kepsekName', label: 'Nama Kepala Sekolah' },
                { key: 'kepsekTitle', label: 'Judul Sambutan Kepala Sekolah' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{f.label}</label>
                  <input
                    type="text"
                    value={settings[f.key] || ''}
                    onChange={(e) => setSettings((s) => ({ ...s, [f.key]: e.target.value }))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>

            {/* Foto Hero Kegiatan Sekolah (Beranda) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
              <div>
                <h3 className="text-sm font-bold text-[#16163f]">
                  Foto Hero Kegiatan Sekolah (Beranda)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Pilih foto asli kegiatan siswa, upacara, atau gedung kampus (hindari poster berteks). Foto otomatis dikompresi WebP agar ringan di jaringan seluler. Jika dikosongkan, beranda memakai latar gradasi default.
                </p>
              </div>

              {settings.heroPhoto && (
                <div className="relative aspect-[16/9] max-h-52 w-full overflow-hidden rounded-xl border border-slate-200 bg-brand-night">
                  <img
                    src={settings.heroPhoto}
                    alt="Pratinjau foto hero beranda"
                    className="w-full h-full object-cover"
                    style={{ objectPosition: settings.heroFocalPoint || '50% 30%' }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-b from-brand-night/80 via-brand-night/55 to-brand-night/85"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 text-white">
                    <span className="font-display font-extrabold text-lg sm:text-xl tracking-wide drop-shadow">
                      {settings.siteName || 'SMA Negeri 1 Gianyar'}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-gold-light mt-1">
                      {settings.siteSubtitle || 'Widya Wahana Bhakti'}
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Foto Hero Desktop (Lanskap)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={settings.heroPhoto || ''}
                    onChange={(e) => setSettings((s) => ({ ...s, heroPhoto: e.target.value }))}
                    placeholder="/uploads/... (kosongkan untuk latar gradasi default)"
                    className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-1.5 bg-brand-night hover:bg-brand-blue-dark text-white px-3 py-2 rounded-lg text-xs font-semibold shrink-0 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Desktop</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) handleUpload(f, (url) => setSettings((s) => ({ ...s, heroPhoto: url })));
                      }}
                    />
                  </label>
                  {settings.heroPhoto && (
                    <button
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, heroPhoto: '' }))}
                      className="inline-flex items-center gap-1 bg-white hover:bg-red-50 text-red-700 border border-red-200 px-3 py-2 rounded-lg text-xs font-semibold shrink-0 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Foto</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Foto Hero Mobile (Opsional, 360–390px)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.heroPhotoMobile || ''}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, heroPhotoMobile: e.target.value }))
                      }
                      placeholder="Opsional (ikuti desktop bila kosong)"
                      className="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                    />
                    <label className="cursor-pointer inline-flex items-center gap-1 bg-white hover:bg-slate-100 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) {
                            handleUpload(f, (url) =>
                              setSettings((s) => ({ ...s, heroPhotoMobile: url }))
                            );
                          }
                        }}
                      />
                    </label>
                    {settings.heroPhotoMobile && (
                      <button
                        type="button"
                        aria-label="Hapus foto hero mobile"
                        onClick={() => setSettings((s) => ({ ...s, heroPhotoMobile: '' }))}
                        className="inline-flex items-center justify-center bg-white hover:bg-red-50 text-red-700 border border-red-200 px-2.5 py-2 rounded-lg text-xs font-semibold shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="hero-focal-point"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Titik Fokus Crop Hero
                  </label>
                  <select
                    id="hero-focal-point"
                    value={settings.heroFocalPoint || '50% 30%'}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, heroFocalPoint: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                  >
                    <option value="50% 30%">Atas-Tengah (Rekomendasi siswa/upacara)</option>
                    <option value="50% 50%">Tengah</option>
                    <option value="50% 15%">Atas</option>
                    <option value="50% 75%">Bawah</option>
                    <option value="25% 40%">Kiri</option>
                    <option value="75% 40%">Kanan</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Teks Visi Sekolah</label>
              <textarea
                rows={2}
                value={settings.visiText || ''}
                onChange={(e) => setSettings((s) => ({ ...s, visiText: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Foto Kepala Sekolah (Beranda)</label>
              <div className="flex items-center gap-3">
                {settings.kepsekPhoto && (
                  <img
                    src={settings.kepsekPhoto}
                    alt="Foto Kepala Sekolah"
                    className="w-12 h-14 rounded-lg object-cover object-top border border-slate-200 shrink-0"
                  />
                )}
                <input
                  type="text"
                  value={settings.kepsekPhoto || ''}
                  onChange={(e) => setSettings((s) => ({ ...s, kepsekPhoto: e.target.value }))}
                  className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
                <label className="cursor-pointer inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Ganti Foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f, (url) => setSettings((s) => ({ ...s, kepsekPhoto: url })));
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Sekapur Sirih Kepala Sekolah</label>
              <textarea
                rows={4}
                value={settings.kepsekMessage || ''}
                onChange={(e) => setSettings((s) => ({ ...s, kepsekMessage: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            {/* Pita Pengumuman Cepat (Top Bar ON/OFF) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#16163f]">
                    Pita Pengumuman Cepat (Baris Paling Atas Web)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Nyalakan hanya saat momen penting (SPMB/PPDB, jadwal ujian, pengumuman kelulusan). Matikan di luar momen penting agar beranda tetap bersih.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.announcementActive === '1'}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        announcementActive: e.target.checked ? '1' : '0',
                      }))
                    }
                    className="w-4 h-4 rounded border-slate-300 text-[#058fd3] focus:ring-[#058fd3]"
                  />
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      settings.announcementActive === '1'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {settings.announcementActive === '1' ? 'AKTIF' : 'NONAKTIF'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Teks Pengumuman Singkat
                  </label>
                  <input
                    type="text"
                    value={settings.announcementText || ''}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, announcementText: e.target.value }))
                    }
                    placeholder="Contoh: Pendaftaran SPMB SMA Negeri 1 Gianyar 2026 telah dibuka!"
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tautan Tujuan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={settings.announcementUrl || ''}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, announcementUrl: e.target.value }))
                    }
                    placeholder="/berita/... atau https://..."
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tema Warna
                  </label>
                  <select
                    value={settings.announcementTone || 'gold'}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, announcementTone: e.target.value }))
                    }
                    className="w-full border border-slate-300 bg-white rounded-lg px-2.5 py-2 text-xs"
                  >
                    <option value="gold">Emas Elegan</option>
                    <option value="blue">Biru DOSMAN</option>
                    <option value="emerald">Hijau Resmi</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Agenda Kegiatan Sekolah (Beranda) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[#16163f]">
                  Agenda Kegiatan Sekolah Mendatang (Tampil di Beranda)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Menampilkan maksimal 4 agenda terdekat di Beranda. Agenda yang sudah lewat otomatis disembunyikan. Jangan lupa klik <strong>Simpan Pengaturan</strong> setelah menambah/menghapus agenda.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="date"
                  value={newAgendaDate}
                  onChange={(e) => setNewAgendaDate(e.target.value)}
                  className="sm:col-span-3 border border-slate-300 bg-white rounded-lg px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newAgendaTitle}
                  onChange={(e) => setNewAgendaTitle(e.target.value)}
                  placeholder="Nama agenda (mis. PTS Semester Genap)..."
                  className="sm:col-span-4 border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newAgendaLocation}
                  onChange={(e) => setNewAgendaLocation(e.target.value)}
                  placeholder="Lokasi / keterangan..."
                  className="sm:col-span-3 border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newAgendaDate || !newAgendaTitle.trim()) {
                      void swalWarning('Tanggal dan nama agenda wajib diisi.');
                      return;
                    }
                    const current = parseAgendas(settings.agendasJson);
                    const nextItem: SchoolAgendaItem = {
                      id: `ag-${Date.now()}`,
                      date: newAgendaDate,
                      title: newAgendaTitle.trim(),
                      location: newAgendaLocation.trim(),
                      category: newAgendaCategory.trim(),
                    };
                    const next = [...current, nextItem].sort((a, b) => a.date.localeCompare(b.date));
                    setSettings((s) => ({ ...s, agendasJson: JSON.stringify(next) }));
                    setNewAgendaTitle('');
                    setNewAgendaDate('');
                    setNewAgendaLocation('');
                  }}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold px-3 py-2 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>

              {(() => {
                const agendaList = parseAgendas(settings.agendasJson);
                if (agendaList.length === 0) {
                  return (
                    <p className="text-[11px] text-slate-400 italic">
                      Belum ada agenda tersimpan (seksi Agenda di Beranda disembunyikan otomatis sampai ada agenda mendatang).
                    </p>
                  );
                }
                return (
                  <div className="divide-y divide-slate-200/80 rounded-lg border border-slate-200 bg-white">
                    {agendaList.map((ag) => (
                      <div
                        key={ag.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#015F91] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                            {ag.date}
                          </span>
                          <span className="font-semibold text-[#16163f]">{ag.title}</span>
                          {ag.location && (
                            <span className="text-slate-500">· {ag.location}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = agendaList.filter((x) => x.id !== ag.id);
                            setSettings((s) => ({ ...s, agendasJson: JSON.stringify(next) }));
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 shrink-0"
                          title="Hapus agenda"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Pusat Unduhan Dokumen & Info SPMB (/unduhan) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#16163f]">
                    Pusat Unduhan Dokumen &amp; Info SPMB/PPDB
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Unggah file PDF (brosur, kalender akademik, surat edaran) atau tempel tautan Google Drive, lalu klik <strong>Simpan Pengaturan</strong>.
                  </p>
                </div>
                <Link
                  href="/unduhan"
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#058fd3] hover:underline"
                >
                  <span>Buka /unduhan</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="Judul dokumen (mis. Brosur SPMB 2026)..."
                  className="sm:col-span-5 border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <select
                  value={newDocCategory}
                  onChange={(e) => setNewDocCategory(e.target.value)}
                  className="sm:col-span-4 border border-slate-300 bg-white rounded-lg px-2.5 py-2 text-xs"
                >
                  {DOWNLOAD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newDocYear}
                  onChange={(e) => setNewDocYear(e.target.value)}
                  placeholder="Tahun (2026)"
                  className="sm:col-span-3 border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newDocDesc}
                  onChange={(e) => setNewDocDesc(e.target.value)}
                  placeholder="Keterangan singkat (opsional)..."
                  className="sm:col-span-12 border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <div className="sm:col-span-10 flex gap-2">
                  <input
                    type="text"
                    value={newDocUrl}
                    onChange={(e) => setNewDocUrl(e.target.value)}
                    placeholder="URL PDF / Google Drive atau klik Upload PDF..."
                    className="flex-1 border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs font-mono"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-1 bg-white hover:bg-slate-100 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload PDF</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpload(f, (url) => setNewDocUrl(url));
                      }}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newDocTitle.trim() || !newDocUrl.trim()) {
                      void swalWarning('Judul dokumen dan file/URL dokumen wajib diisi.');
                      return;
                    }
                    const current = parseDownloadDocs(settings.downloadsJson);
                    const nextDoc: DownloadDocumentItem = {
                      id: `doc-${Date.now()}`,
                      title: newDocTitle.trim(),
                      category: newDocCategory,
                      description: newDocDesc.trim(),
                      fileUrl: newDocUrl.trim(),
                      year: newDocYear.trim(),
                      updatedAt: new Date().toISOString().slice(0, 10),
                    };
                    setSettings((s) => ({
                      ...s,
                      downloadsJson: JSON.stringify([nextDoc, ...current]),
                    }));
                    setNewDocTitle('');
                    setNewDocDesc('');
                    setNewDocUrl('');
                  }}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold px-3 py-2 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>

              {(() => {
                const docList = parseDownloadDocs(settings.downloadsJson);
                if (docList.length === 0) {
                  return (
                    <p className="text-[11px] text-slate-400 italic">
                      Belum ada dokumen di Pusat Unduhan.
                    </p>
                  );
                }
                return (
                  <div className="divide-y divide-slate-200/80 rounded-lg border border-slate-200 bg-white">
                    {docList.map((doc) => (
                      <div
                        key={doc.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold text-[#015F91] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                            {doc.category}
                          </span>
                          <span className="font-semibold text-[#16163f]">{doc.title}</span>
                          {doc.year && <span className="text-slate-400">({doc.year})</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = docList.filter((d) => d.id !== doc.id);
                            setSettings((s) => ({ ...s, downloadsJson: JSON.stringify(next) }));
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 shrink-0"
                          title="Hapus dokumen"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Sebaran Lulusan PTN & Kedinasan (/sebaran-ptn) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#16163f]">
                    Sebaran Lulusan PTN &amp; Kedinasan
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Input ringkasan jumlah diterima per tahun lulus &amp; daftar perguruan tinggi (format 1 baris per kampus: <code>Universitas Udayana: 85</code>), lalu klik <strong>Simpan Pengaturan</strong>.
                  </p>
                </div>
                <Link
                  href="/sebaran-ptn"
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#058fd3] hover:underline"
                >
                  <span>Buka /sebaran-ptn</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  value={newPtnYear}
                  onChange={(e) => setNewPtnYear(e.target.value)}
                  placeholder="Tahun (2026)"
                  className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={newPtnSnbp}
                  onChange={(e) => setNewPtnSnbp(e.target.value)}
                  placeholder="SNBP"
                  className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={newPtnSnbt}
                  onChange={(e) => setNewPtnSnbt(e.target.value)}
                  placeholder="SNBT"
                  className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={newPtnKedinasan}
                  onChange={(e) => setNewPtnKedinasan(e.target.value)}
                  placeholder="Kedinasan"
                  className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={newPtnMandiri}
                  onChange={(e) => setNewPtnMandiri(e.target.value)}
                  placeholder="Mandiri"
                  className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                value={newPtnNote}
                onChange={(e) => setNewPtnNote(e.target.value)}
                placeholder="Catatan ringkas angkatan (opsional)..."
                className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs"
              />
              <textarea
                rows={4}
                value={newPtnCampusesText}
                onChange={(e) => setNewPtnCampusesText(e.target.value)}
                placeholder={'Daftar Perguruan Tinggi (1 baris per kampus):\nUniversitas Udayana: 85\nITB: 12\nUGM: 18\nUndiksha: 42'}
                className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-xs font-mono"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!newPtnYear.trim()) {
                      void swalWarning('Tahun lulus wajib diisi.');
                      return;
                    }
                    const current = parsePtnRecords(settings.ptnStatsJson).filter(
                      (r) => r.year !== newPtnYear.trim()
                    );
                    const nextRec: PtnYearRecord = {
                      id: `ptn-${newPtnYear.trim()}`,
                      year: newPtnYear.trim(),
                      snbp: Math.max(0, Number(newPtnSnbp) || 0),
                      snbt: Math.max(0, Number(newPtnSnbt) || 0),
                      mandiri: Math.max(0, Number(newPtnMandiri) || 0),
                      kedinasan: Math.max(0, Number(newPtnKedinasan) || 0),
                      note: newPtnNote.trim(),
                      campuses: parseCampusLines(newPtnCampusesText),
                    };
                    const merged = [nextRec, ...current].sort((a, b) =>
                      b.year.localeCompare(a.year)
                    );
                    setSettings((s) => ({ ...s, ptnStatsJson: JSON.stringify(merged) }));
                    setNewPtnSnbp('');
                    setNewPtnSnbt('');
                    setNewPtnMandiri('');
                    setNewPtnKedinasan('');
                    setNewPtnNote('');
                    setNewPtnCampusesText('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold px-3.5 py-2 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Simpan Data Tahun PTN</span>
                </button>
              </div>

              {(() => {
                const ptnList = parsePtnRecords(settings.ptnStatsJson);
                if (ptnList.length === 0) {
                  return (
                    <p className="text-[11px] text-slate-400 italic">
                      Belum ada data sebaran lulusan PTN tersimpan.
                    </p>
                  );
                }
                return (
                  <div className="divide-y divide-slate-200/80 rounded-lg border border-slate-200 bg-white">
                    {ptnList.map((rec) => {
                      const tot = rec.snbp + rec.snbt + rec.mandiri + rec.kedinasan;
                      return (
                        <div
                          key={rec.id}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#16163f]">Angkatan {rec.year}</span>
                            <span className="text-[11px] text-[#015F91] font-semibold">
                              Total {tot} (SNBP {rec.snbp} · SNBT {rec.snbt} · Kedinasan {rec.kedinasan} · Mandiri {rec.mandiri})
                            </span>
                            {rec.campuses.length > 0 && (
                              <span className="text-[11px] text-slate-500">
                                · {rec.campuses.length} PTN
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = ptnList.filter((x) => x.id !== rec.id);
                              setSettings((s) => ({ ...s, ptnStatsJson: JSON.stringify(next) }));
                            }}
                            className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 shrink-0"
                            title="Hapus tahun"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Tampilkan Popup Beranda</label>
                <select
                  value={settings.popupEnabled || 'false'}
                  onChange={(e) => setSettings((s) => ({ ...s, popupEnabled: e.target.value }))}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="true">Aktif (Tampilkan Majalah Malini)</option>
                  <option value="false">Nonaktif</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Judul Popup</label>
                <input
                  type="text"
                  value={settings.popupTitle || ''}
                  onChange={(e) => setSettings((s) => ({ ...s, popupTitle: e.target.value }))}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-semibold text-sm inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>
          </form>
          </div>
        )}

        {/* TAB 5: NEWSLETTER */}
        {tab === 'newsletter' && canApprove && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="font-bold text-lg text-[#16163f] mb-4">Daftar Email Newsletter ({subscribers.length})</h2>
            {subscribers.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada pendaftar newsletter.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Nama</th>
                      <th className="py-2 pr-4">Pesan</th>
                      <th className="py-2">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {subscribers.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-4 font-medium text-[#16163f]">{s.email}</td>
                        <td className="py-2.5 pr-4">{s.name || '-'}</td>
                        <td className="py-2.5 pr-4">{s.message || '-'}</td>
                        <td className="py-2.5 text-xs text-slate-500">
                          {new Date(s.createdAt).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {editingGallery && (
        <GalleryEditModal
          item={editingGallery}
          canApprove={canApprove}
          albumOptions={(isStudent || isPembina) && studentUnits.length > 0 ? studentUnits : dynamicAlbumOptions}
          postOptions={visiblePosts.map((p) => ({
            id: p.id,
            title: p.title,
            status: p.status,
          }))}
          uploadFile={uploadSingleFile}
          onClose={() => setEditingGallery(null)}
          onSaved={(updated) => {
            setGalleries((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
            setEditingGallery(null);
            notify('Detail foto galeri berhasil diperbarui');
          }}
        />
      )}
      {reviewingPost && canApprove && (
        <StudentArticleReviewPanel
          post={reviewingPost}
          galleries={galleries}
          maxPhotos={maxArticlePhotos}
          categories={getAllowedPostCategories({
            role: adminRole,
            unit: adminUnit,
            externalRole: adminExternalRole,
            allCategories: managedCategories,
            includeAchievement: canCreateAchievement,
          })}
          onClose={() => setReviewingPost(null)}
          onSaved={(updated, message) => {
            setPosts((prev) =>
              prev.map((post) => (post.id === updated.id ? updated : post)).sort(comparePostsByEventDate)
            );
            setReviewingPost(null);
            notify(message);
          }}
          onDeleted={(id) => {
            setPosts((prev) => prev.filter((post) => post.id !== id));
            setReviewingPost(null);
            notify('Artikel dihapus permanen');
          }}
          onZoomImage={(url, title) => setPreviewImage({ url, title })}
          onUploadImage={uploadSingleFile}
        />
      )}
      {deleteTarget && canApprove && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-post-title"
            className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-5 shadow-2xl"
          >
            <h2 id="delete-post-title" className="text-base font-bold text-red-800">
              Hapus Artikel Permanen
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Artikel <strong>{deleteTarget.title}</strong> akan dihapus permanen. Ketik persis{' '}
              <strong>delete artikel</strong> untuk melanjutkan.
            </p>
            <input
              autoFocus
              value={deleteConfirmText}
              onChange={(event) => setDeleteConfirmText(event.target.value)}
              className="mt-3 w-full rounded-lg border border-red-300 px-3 py-2 text-sm"
              autoComplete="off"
              aria-label="Ketik delete artikel untuk konfirmasi"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteConfirmText('');
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleteConfirmText.toLowerCase() !== 'delete artikel'}
                onClick={() => void performDeletePost(deleteTarget.id, deleteConfirmText)}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#16163f] text-white flex items-center justify-between gap-3">
              <h3 className="text-xs sm:text-sm font-bold truncate">{previewImage.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Tutup pratinjau gambar"
                className="rounded-lg p-1 text-slate-300 hover:text-white hover:bg-white/10 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950/5 p-3 sm:p-5 flex flex-col items-center justify-center gap-4 max-h-[85vh] overflow-y-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[62vh] max-w-full w-auto h-auto object-contain rounded-xl shadow-md"
              />

              {canApprove && previewImage.postId && previewImage.url && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={updatingCover}
                    onClick={() =>
                      setCropTarget({
                        src: previewImage.url,
                        title: `Rotate & Crop Cover: ${previewImage.title}`,
                        defaultAspect: '16:9',
                        onApplied: async (uploadedUrl) => {
                          await handleSetPostCover(
                            previewImage.postId!,
                            previewImage.title,
                            uploadedUrl
                          );
                          setPreviewImage((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  url: uploadedUrl,
                                  currentCover: uploadedUrl,
                                  photos: prev.photos
                                    ? prev.photos.includes(uploadedUrl)
                                      ? prev.photos
                                      : [uploadedUrl, ...prev.photos]
                                    : [uploadedUrl],
                                }
                              : prev
                          );
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16163f] hover:bg-[#058fd3] text-white text-xs font-bold px-3.5 py-2 transition-colors disabled:opacity-60"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>Rotate &amp; Crop Cover</span>
                  </button>
                </div>
              )}

              {previewImage.postId && previewImage.photos && previewImage.photos.length > 1 && (
                <div className="w-full space-y-3 pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#16163f]">
                      Pilihan Foto Kegiatan ({previewImage.photos.length} foto)
                    </span>
                    {canApprove &&
                      (previewImage.currentCover === previewImage.url ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Cover Aktif</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingCover}
                          onClick={() =>
                            handleSetPostCover(
                              previewImage.postId!,
                              previewImage.title,
                              previewImage.url
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold px-3.5 py-1.5 transition-colors disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{updatingCover ? 'Menyimpan...' : 'Jadikan Cover Prestasi'}</span>
                        </button>
                      ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {previewImage.photos.map((photoUrl, idx) => {
                      const isViewing = previewImage.url === photoUrl;
                      const isCover = previewImage.currentCover === photoUrl;
                      return (
                        <button
                          key={photoUrl}
                          type="button"
                          onClick={() =>
                            setPreviewImage((prev) => (prev ? { ...prev, url: photoUrl } : prev))
                          }
                          className={`relative rounded-xl overflow-hidden border-2 transition-all ${
                            isViewing
                              ? 'border-[#058fd3] ring-2 ring-[#058fd3]/30 scale-105'
                              : 'border-slate-200 hover:border-slate-400 opacity-85 hover:opacity-100'
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt={`Foto ${idx + 1}`}
                            className="w-20 h-16 object-cover block bg-white"
                          />
                          {isCover && (
                            <span className="absolute left-1 bottom-1 rounded bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5">
                              Cover
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {cropTarget && (
        <ImageCropRotateModal
          imageSrc={cropTarget.src}
          title={cropTarget.title}
          defaultAspect={cropTarget.defaultAspect}
          onClose={() => setCropTarget(null)}
          onApply={async (editedFile) => {
            const url = await uploadSingleFile(editedFile);
            if (!url) return;
            await cropTarget.onApplied(url);
            setCropTarget(null);
          }}
        />
      )}
      {showChangePasswordModal && (
        <ChangePasswordModal
          username={adminUsername}
          onClose={() => setShowChangePasswordModal(false)}
          onSuccess={(revokedCount) => {
            setShowChangePasswordModal(false);
            swalToast(
              revokedCount > 0
                ? `Password berhasil diperbarui (${revokedCount} sesi perangkat lain dikeluarkan).`
                : 'Password berhasil diperbarui.',
              'success'
            );
          }}
        />
      )}
    </div>
  );
}
