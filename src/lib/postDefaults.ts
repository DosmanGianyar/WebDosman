export const DEFAULT_POST_COVER_IMAGE = '/images/default-article-cover.webp';

const LEGACY_DEFAULT_COVER_IMAGES = new Set([
  '/uploads/2025/06/SMAN:1- GIANYAR-2-scaled.png',
  '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png',
]);

export function getPostCoverImage(coverImage?: string | null): string {
  const image = coverImage?.trim();
  return !image || LEGACY_DEFAULT_COVER_IMAGES.has(image)
    ? DEFAULT_POST_COVER_IMAGE
    : image;
}
