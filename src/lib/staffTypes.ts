/**
 * Tipe & komparator staf yang aman dipakai di client component.
 *
 * Modul ini SENGAJA tidak mengimpor `./staff`, `./prisma`, maupun
 * `./localStore` karena keduanya menarik modul Node (`fs`) yang akan
 * menggagalkan `next build` bila ikut masuk bundle browser.
 *
 * Semua logika urutan DUK berada di `./duk` yang juga bebas dari modul Node.
 */
import { compareStaffDuk, type StaffCategory } from './duk';

export type { StaffCategory };
export type StaffStatus = 'aktif' | 'pensiun' | 'mutasi';
export type StaffSource = 'simak' | 'manual';

export interface StaffProfileDTO {
  id: number;
  name: string;
  category: StaffCategory;
  subject: string;
  servicePeriod: string;
  photoUrl: string;
  status: StaffStatus;
  source: StaffSource;
  simakUserId: string | null;
  simakPhotoKey: string;
  birthYear: number | null;
  sortOrder: number;
  retiredAt: string | null;
  lastSyncedAt: string | null;
  /** Data DUK (Daftar Urut Kepangkatan). */
  rankGrade: string;
  rankGradeOrder: number;
  employmentStatus: string;
  tmtDate: string | null;
  position: string;
  positionOrder: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Komparator profil staf. Mendelegasikan ke aturan DUK terpusat:
 * kategori → jabatan struktural → golongan → TMT → usia → urutan manual → nama.
 */
export function compareStaffProfiles(
  a: Pick<StaffProfileDTO, 'category' | 'birthYear' | 'name'> &
    Partial<
      Pick<
        StaffProfileDTO,
        'position' | 'positionOrder' | 'rankGrade' | 'rankGradeOrder' | 'tmtDate' | 'sortOrder'
      >
    >,
  b: Pick<StaffProfileDTO, 'category' | 'birthYear' | 'name'> &
    Partial<
      Pick<
        StaffProfileDTO,
        'position' | 'positionOrder' | 'rankGrade' | 'rankGradeOrder' | 'tmtDate' | 'sortOrder'
      >
    >
): number {
  return compareStaffDuk(a, b);
}
