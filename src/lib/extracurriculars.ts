import { prisma } from './prisma';
import { isLocalFallbackMode, readLocalStore } from './localStore';

export interface ExtracurricularDTO {
  id: number;
  name: string;
  description: string;
  pembinaNames: string;
  ketuaName: string;
  logoUrl: string;
  structureJson: string;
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
    let list = (store.extracurriculars || []).map((e) => ({
      ...e,
      structureJson: e.structureJson || '',
    }));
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
      structureJson: r.structureJson || '',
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

export async function getExtracurricularById(id: number): Promise<ExtracurricularDTO | null> {
  if (!Number.isInteger(id) || id <= 0) return null;

  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    const found = (store.extracurriculars || []).find((e) => e.id === id);
    if (!found) return null;
    return { ...found, structureJson: found.structureJson || '' };
  }

  try {
    const r = await prisma.extracurricularItem.findUnique({ where: { id } });
    if (!r) return null;
    return {
      id: r.id,
      name: r.name,
      description: r.description || '',
      pembinaNames: r.pembinaNames || '',
      ketuaName: r.ketuaName || '',
      logoUrl: r.logoUrl || '',
      structureJson: r.structureJson || '',
      simakId: r.simakId || null,
      simakLogoKey: r.simakLogoKey || '',
      isActive: r.isActive,
      sortOrder: r.sortOrder ?? 0,
      lastSyncedAt: r.lastSyncedAt ? r.lastSyncedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  } catch {
    return null;
  }
}
