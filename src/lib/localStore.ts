import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import wpSeedRaw from '@/data/wp-seed.json';
import { normalizeRole, type UserRole } from './roles';
import { DEFAULT_POST_COVER_IMAGE } from './postDefaults';

export interface LocalUserRecord {
  id: number;
  username: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  unit: string;
  isActive: boolean;
  createdAt: string;
  externalSource: string;
  externalId: string;
  externalRole: string;
  lastSyncedAt: string;
  managedEventId?: number | null;
  managedEventSlug?: string;
}

export interface LocalPostRecord {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  coverImage: string;
  status: string;
  eventStartDate?: string | null;
  eventEndDate?: string | null;
  publishedAt: string;
  authorId: number | null;
  authorName: string;
  reviewedBy: string;
  reviewNote: string;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  unit: string;
  externalSource?: string;
  externalId?: string | null;
  simakPhotoKey?: string;
  isCurated?: boolean;
  socialLinksJson?: string;
}

export interface LocalGalleryRecord {
  id: number;
  album: string;
  title: string;
  imageUrl: string;
  year: number;
  eventDate: string;
  status: string;
  authorId: number | null;
  authorName: string;
  reviewedBy: string;
  reviewNote: string;
  sortOrder: number;
  createdAt: string;
  unit: string;
  postId?: number | null;
}

export interface LocalSubscriberRecord {
  id: number;
  email: string;
  name: string;
  message: string;
  createdAt: string;
}

export interface LocalSessionRecord {
  id: string;
  userId: number;
  tokenHash: string;
  userAgent: string;
  ipAddress: string;
  expiresAt: string;
  lastSeenAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface LocalPageOverride {
  title: string;
  content: string;
  updatedAt: string;
}

export interface LocalStaffRecord {
  id: number;
  name: string;
  category: 'guru' | 'pegawai';
  subject: string;
  servicePeriod: string;
  photoUrl: string;
  status: 'aktif' | 'pensiun' | 'mutasi';
  source: 'simak' | 'manual';
  simakUserId: string | null;
    simakPhotoKey: string;
  birthYear?: number | null;
  sortOrder: number;
  /** Pangkat / golongan ruang, mis. "Pembina (IV/a)". */
  rankGrade?: string;
  /** Angka golongan hasil normalisasi 1..17 (0 = tidak diketahui). */
  rankGradeOrder?: number;
  /** Status kepegawaian: PNS / PPPK / Guru Tetap / Honorer / dst. */
  employmentStatus?: string;
  /** TMT mulai bertugas (ISO string). */
  tmtDate?: string | null;
  /** Jabatan struktural, mis. "Kepala Sekolah". */
  position?: string;
  /** Prioritas struktural (1 = Kepala Sekolah, 999 = tanpa jabatan). */
  positionOrder?: number;
  retiredAt: string | null;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalExtracurricularRecord {
  id: number;
  name: string;
  description: string;
  pembinaNames: string;
  ketuaName: string;
  logoUrl: string;
  structureJson?: string;
  simakId: string | null;
  simakLogoKey: string;
  isActive: boolean;
  sortOrder: number;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalAlumniTracerRecord {
  id: number;
  fullName: string;
  alumniType: string;
  graduationYear: number;
  entryYear: number | null;
  lastClass: string;
  nisn: string;
  phone: string;
  email: string;
  photoUrl: string;
  currentStatus: string;
  institutionName: string;
  majorOrRole: string;
  educationLevel: string;
  admissionPath: string;
  workSector: string;
  workInstitution?: string;
  workRole?: string;
  educationHistoryJson?: string;
  domicileRegion: string;
  domicileCity: string;
  schoolRating: number;
  testimonial: string;
  suggestion: string;
  showInDirectory: boolean;
  status: string;
  reviewNote: string;
  reviewedBy: string;
  reviewedAt: string | null;
  editCode?: string;
  editTokenHash: string;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalAlumniHelpRequestRecord {
  id: number;
  fullName: string;
  graduationYear: number;
  phone: string;
  email: string;
  requestType: string;
  message: string;
  status: string;
  matchedAlumniId: number | null;
  resolvedBy: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalCmsStoreData {
  users: LocalUserRecord[];
  sessions: LocalSessionRecord[];
  settings: Record<string, string>;
  pages?: Record<string, LocalPageOverride>;
  posts: LocalPostRecord[];
  galleries: LocalGalleryRecord[];
  subscribers: LocalSubscriberRecord[];
  staffProfiles?: LocalStaffRecord[];
  extracurriculars?: LocalExtracurricularRecord[];
  alumniTracers?: LocalAlumniTracerRecord[];
  alumniHelpRequests?: LocalAlumniHelpRequestRecord[];
  nextIds: {
    user: number;
    post: number;
    gallery: number;
    subscriber: number;
    staff?: number;
    extracurricular?: number;
    alumniTracer?: number;
    alumniHelpRequest?: number;
  };
}

const STORE_PATH = path.join(process.cwd(), '.local-cms-store.json');

export function isLocalFallbackMode(): boolean {
  return !process.env.DATABASE_URL;
}

function inferYearFromUrl(imageUrl: string, fallbackYear?: number): number {
  if (
    typeof fallbackYear === 'number' &&
    Number.isFinite(fallbackYear) &&
    fallbackYear >= 2000 &&
    fallbackYear <= 2100
  ) {
    return Math.round(fallbackYear);
  }
  const match = imageUrl.match(/\/uploads\/(20\d{2})\//);
  if (match) return Number(match[1]);
  return new Date().getFullYear();
}

function buildInitialStore(): LocalCmsStoreData {
  const seed = wpSeedRaw as {
    settings?: Record<string, string>;
    posts?: Array<{
      slug: string;
      title: string;
      excerpt?: string;
      content?: string;
      category?: string;
      coverImage?: string;
      status?: string;
      publishedAt?: string;
    }>;
    galleries?: Array<{
      album?: string;
      title?: string;
      imageUrl: string;
      sortOrder?: number;
      year?: number;
    }>;
  };

  const now = new Date().toISOString();

  const posts: LocalPostRecord[] = (seed.posts || []).map((p, idx) => ({
    id: idx + 1,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt || '',
    content: p.content || '',
    category: p.category || 'Berita',
    coverImage: p.coverImage || DEFAULT_POST_COVER_IMAGE,
    status: p.status || 'published',
    eventStartDate: null,
    eventEndDate: null,
    publishedAt: p.publishedAt || now,
    authorId: null,
    authorName: 'Admin DOSMAN',
    reviewedBy: 'Admin DOSMAN',
    reviewNote: '',
    createdAt: p.publishedAt || now,
    updatedAt: p.publishedAt || now,
    unit: '',
  }));

  const galleries: LocalGalleryRecord[] = (seed.galleries || []).map((g, idx) => {
    const year = inferYearFromUrl(g.imageUrl, g.year);
    return {
      id: idx + 1,
      album: g.album || 'TGM',
      title: g.title || `Dokumentasi ${idx + 1}`,
      imageUrl: g.imageUrl,
      year,
      eventDate: new Date(Date.UTC(year, 0, 1)).toISOString(),
      status: 'published',
      authorId: null,
      authorName: 'Admin DOSMAN',
      reviewedBy: 'Admin DOSMAN',
      reviewNote: '',
      sortOrder: g.sortOrder ?? idx + 1,
      createdAt: now,
      unit: '',
      postId: null,
    };
  });

  const adminHash = bcrypt.hashSync('DosmanAdmin2026!', 10);

  return {
    users: [
      {
        id: 1,
        username: 'admin',
        name: 'Administrator DOSMAN',
        passwordHash: adminHash,
        role: 'superadmin',
        unit: 'Tim IT DOSMAN',
        isActive: true,
        createdAt: now,
        externalSource: '',
        externalId: '',
        externalRole: '',
        lastSyncedAt: '',
      },
    ],
    sessions: [],
    settings: { ...(seed.settings || {}) },
    posts,
    galleries,
    subscribers: [],
    nextIds: {
      user: 2,
      post: posts.length + 1,
      gallery: galleries.length + 1,
      subscriber: 1,
    },
  };
}

export function writeLocalStore(data: LocalCmsStoreData): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function readLocalStore(): LocalCmsStoreData {
  if (!fs.existsSync(STORE_PATH)) {
    const initial = buildInitialStore();
    writeLocalStore(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalCmsStoreData>;
    const users = Array.isArray(parsed.users)
      ? parsed.users.map((u) => ({
          ...u,
          role: normalizeRole(u.role),
          unit: u.unit || '',
          isActive: u.isActive !== false,
        }))
      : buildInitialStore().users;

    const sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
    const posts = Array.isArray(parsed.posts) ? parsed.posts : [];
    const galleries = Array.isArray(parsed.galleries) ? parsed.galleries : [];
    const subscribers = Array.isArray(parsed.subscribers) ? parsed.subscribers : [];
    const staffProfiles = Array.isArray(parsed.staffProfiles) ? parsed.staffProfiles : [];
    const extracurriculars = Array.isArray(parsed.extracurriculars) ? parsed.extracurriculars : [];
    const alumniTracers = Array.isArray(parsed.alumniTracers) ? parsed.alumniTracers : [];

    return {
      users,
      sessions,
      settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {},
      pages: parsed.pages && typeof parsed.pages === 'object' ? parsed.pages : {},
      posts,
      galleries,
      subscribers,
      staffProfiles,
      extracurriculars,
      alumniTracers,
      nextIds: {
        user: parsed.nextIds?.user ?? Math.max(2, ...users.map((u) => u.id + 1)),
        post: parsed.nextIds?.post ?? Math.max(1, ...posts.map((p) => p.id + 1)),
        gallery: parsed.nextIds?.gallery ?? Math.max(1, ...galleries.map((g) => g.id + 1)),
        subscriber:
          parsed.nextIds?.subscriber ?? Math.max(1, ...subscribers.map((s) => s.id + 1)),
        staff:
          parsed.nextIds?.staff ?? Math.max(1, ...staffProfiles.map((s) => s.id + 1)),
        extracurricular:
          parsed.nextIds?.extracurricular ??
          Math.max(1, ...extracurriculars.map((e) => e.id + 1)),
        alumniTracer:
          parsed.nextIds?.alumniTracer ??
          Math.max(1, ...alumniTracers.map((a) => a.id + 1)),
      },
    };
  } catch {
    const initial = buildInitialStore();
    writeLocalStore(initial);
    return initial;
  }
}
