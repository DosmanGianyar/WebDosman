/**
 * Kompresi foto ringan di sisi browser sebelum diunggah ke server.
 * Membantu siswa mengunggah foto kamera HP (5–12 MB) lebih cepat di jaringan sekolah.
 */
export async function compressImageForUpload(
  file: File,
  options?: { maxDimension?: number; quality?: number; skipBelowBytes?: number }
): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  const mime = (file.type || '').toLowerCase();
  if (!mime.startsWith('image/') || mime === 'image/gif' || mime === 'image/svg+xml') {
    return file;
  }

  const maxDimension = options?.maxDimension ?? 1600;
  const quality = options?.quality ?? 0.84;
  const skipBelowBytes = options?.skipBelowBytes ?? 220 * 1024;

  if (file.size <= skipBelowBytes) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Gagal membaca gambar'));
        el.src = objectUrl;
      });

      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;
      if (!origW || !origH) return file;

      const scale = Math.min(1, maxDimension / Math.max(origW, origH));
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.drawImage(img, 0, 0, targetW, targetH);

      const toBlob = (type: string) =>
        new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

      let blob = await toBlob('image/webp');
      let ext = 'webp';
      if (!blob || blob.type !== 'image/webp') {
        blob = await toBlob('image/jpeg');
        ext = 'jpg';
      }

      if (!blob || blob.size >= file.size) {
        return file;
      }

      const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto';
      return new File([blob], `${baseName}.${ext}`, {
        type: blob.type,
        lastModified: Date.now(),
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}
