export type UserRole = 'superadmin' | 'admin_guru' | 'kontributor_siswa';

export function normalizeRole(role?: string | null): UserRole {
  if (role === 'superadmin') return 'superadmin';
  if (role === 'kontributor_siswa') return 'kontributor_siswa';
  return 'admin_guru';
}

export function canApproveContent(role?: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'superadmin' || r === 'admin_guru';
}

export function isSuperAdmin(role?: string | null): boolean {
  return normalizeRole(role) === 'superadmin';
}
