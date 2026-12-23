import { notFound, redirect } from 'next/navigation';
import ContentEditorClient from '@/components/ContentEditorClient';
import {
  canApproveContent,
  canManageUnit,
  getAdminSession,
  getDefaultDashboardPath,
  isEventAdmin,
  normalizeRole,
} from '@/lib/auth';
import { getPosts, getSiteSettings, type PostDTO } from '@/lib/data';
import { POST_CATEGORIES_SETTING_KEY, parsePostCategories } from '@/lib/categories';

export const dynamic = 'force-dynamic';

export default async function KontributorNewContentPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; kategori?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect('/login');

  const role = normalizeRole(session.role);
  if (isEventAdmin(role)) redirect(getDefaultDashboardPath(session));
  const { edit, kategori } = await searchParams;
  if (canApproveContent(role)) {
    const qs = new URLSearchParams();
    if (edit) qs.set('edit', edit);
    if (kategori) qs.set('kategori', kategori);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    redirect(`/admin/konten/baru${suffix}`);
  }

  let initialPost: PostDTO | null = null;

  const [settings, postsRaw] = await Promise.all([
    getSiteSettings(),
    edit ? getPosts({ limit: 500, includeDrafts: true }) : Promise.resolve([]),
  ]);
  const initialCategories = parsePostCategories(settings[POST_CATEGORIES_SETTING_KEY]);

  if (edit) {
    const id = Number(edit);
    if (!Number.isInteger(id) || id < 1) notFound();

    initialPost = postsRaw.find((post) => post.id === id) || null;
    if (!initialPost) notFound();

    const postUnit = String(
      initialPost.unit || initialPost.authorName?.match(/\(([^)]+)\)$/)?.[1] || ''
    ).trim();
    const canAccess =
      initialPost.status !== 'published' &&
      (initialPost.authorId === session.userId ||
        (Boolean(postUnit) && canManageUnit(role, session.unit, postUnit)));
    if (!canAccess) {
      notFound();
    }
  }

  return (
    <ContentEditorClient
      adminName={session.name || session.username}
      adminRole={role}
      adminUnit={session.unit || ''}
      adminUserId={session.userId}
      initialPost={initialPost}
      initialCategories={initialCategories}
      defaultCategory={kategori || undefined}
    />
  );
}
