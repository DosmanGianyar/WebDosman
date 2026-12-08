/**
 * Sanitasi HTML sederhana untuk kiriman Kontributor Siswa.
 * Menghapus tag berbahaya, atribut event (onclick, dll.), dan URL javascript:.
 * Admin Guru / Super Admin tidak disanitasi agar dapat menyematkan konten khusus.
 */
export function sanitizeStudentHtml(html: string): string {
  return (html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|form|link|meta|base)[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|link|meta|base)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/\s(href|src)\s*=\s*("|')\s*(javascript|data|vbscript):[^"']*\2/gi, ' $1="#"')
    .trim();
}
