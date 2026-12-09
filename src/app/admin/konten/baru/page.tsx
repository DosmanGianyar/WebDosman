import { notFound, redirect } from 'next/navigation';
import ContentEditorClient from '@/components/ContentEditorClient';
import { canApproveContent, getAdminSession, normalizeRole } from '@/lib/auth';
import { getPosts, type PostDTO } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function NewContentPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect('/admin/login');

  const role = normalizeRole(session.role);
  const { edit } = await searchParams;
  let initialPost: PostDTO | null = null;

  if (edit) {
    const id = Number(edit);
    if (!Number.isInteger(id) || id < 1) notFound();

    const posts = await getPosts({ limit: 500, includeDrafts: true });
    initialPost = posts.find((post) => post.id === id) || null;
    if (!initialPost) notFound();

    if (!canApproveContent(role)) {
      if (initialPost.authorId !== session.userId || initialPost.status === 'published') {
        notFound();
      }
    }
  }

  return (
    <ContentEditorClient
      adminName={session.name || session.username}
      adminRole={role}
      adminUnit={session.unit || ''}
      adminUserId={session.userId}
      initialPost={initialPost}
    />
  );
}
