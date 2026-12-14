/**
 * Backfill data DUK untuk StaffProfile yang sudah ada.
 *
 * Mengisi:
 *   - rankGradeOrder  dari rankGrade
 *   - positionOrder   dari position + category
 *
 * Jalankan sekali setelah `prisma db push`:
 *   npx tsx scripts/backfill-duk.ts
 */
import { PrismaClient } from '@prisma/client';
import { resolvePositionOrderValue, parseRankGradeOrder } from '../src/lib/duk';

const prisma = new PrismaClient();

async function main() {
  const rows = await prisma.staffProfile.findMany({
    select: {
      id: true,
      name: true,
      category: true,
      position: true,
      positionOrder: true,
      rankGrade: true,
      rankGradeOrder: true,
    },
  });

  if (rows.length === 0) {
    console.log('Tidak ada data StaffProfile. Tidak ada yang perlu di-backfill.');
    return;
  }

  let changed = 0;

  for (const row of rows) {
    const rankGradeOrder = parseRankGradeOrder(row.rankGrade);
    const positionOrder = resolvePositionOrderValue(
      row.position,
      row.positionOrder,
      row.category === 'pegawai' ? 'pegawai' : 'guru'
    );

    if (rankGradeOrder === row.rankGradeOrder && positionOrder === row.positionOrder) {
      continue;
    }

    await prisma.staffProfile.update({
      where: { id: row.id },
      data: { rankGradeOrder, positionOrder },
    });

    changed++;
    console.log(
      `  • ${row.name}: golongan ${row.rankGradeOrder} → ${rankGradeOrder}, ` +
        `jabatan ${row.positionOrder} → ${positionOrder}`
    );
  }

  console.log(`\nSelesai. ${changed} dari ${rows.length} baris diperbarui.`);
}

main()
  .catch((err) => {
    console.error('Backfill DUK gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
