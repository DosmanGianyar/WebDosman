import { prisma } from './prisma';
import { isLocalFallbackMode, readLocalStore } from './localStore';

export interface ExtracurricularDTO {
  id: number;
  name: string;
  description: string;
  pembinaNames: string;
  ketuaName: string;
  logoUrl: string;
  simakId: string | null;
  simakLogoKey: string;
  isActive: boolean;
  sortOrder: number;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function getExtracurriculars(options?: {
  activeOnly?: boolean;
}): Promise<ExtracurricularDTO[]> {
  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    let list = [...(store.extracurriculars || [])];
    if (options?.activeOnly) {
      list = list.filter((e) => e.isActive);
    }
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'id'));
    return list;
  }

  try {
    const rows = await prisma.extracurricularItem.findMany({
      where: options?.activeOnly ? { isActive: true } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description || '',
      pembinaNames: r.pembinaNames || '',
      ketuaName: r.ketuaName || '',
      logoUrl: r.logoUrl || '',
      simakId: r.simakId || null,
      simakLogoKey: r.simakLogoKey || '',
      isActive: r.isActive,
      sortOrder: r.sortOrder ?? 0,
      lastSyncedAt: r.lastSyncedAt ? r.lastSyncedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  } catch (err) {
    console.warn('getExtracurriculars fallback:', err);
    return [];
  }
}
