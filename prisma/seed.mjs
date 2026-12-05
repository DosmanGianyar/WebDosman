import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const seedPath = path.join(process.cwd(), 'src', 'data', 'wp-seed.json');
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

  // 1. Seed default admin user (hanya jika belum ada)
  const existingAdmin = await prisma.adminUser.findUnique({ where: { username: 'admin' } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('DosmanAdmin2026!', 10);
    await prisma.adminUser.create({
      data: {
        username: 'admin',
        name: 'Administrator DOSMAN',
        passwordHash,
        role: 'superadmin',
      },
    });
    console.log('Seeded default admin user: admin');
  }

  // 2. Seed SiteSettings
  for (const [key, value] of Object.entries(seed.settings || {})) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: {},
      create: { key, value: String(value ?? '') },
    });
  }
  console.log(`Seeded ${Object.keys(seed.settings || {}).length} site settings.`);

  // 3. Seed Posts (28 berita dari WordPress)
  for (const p of seed.posts || []) {
    await prisma.post.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt || '',
        content: p.content || '',
        category: p.category || 'Berita',
        coverImage: p.coverImage || '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png',
        status: p.status || 'published',
        publishedAt: p.publishedAt ? new Date(p.publishedAt) : new Date(),
      },
    });
  }
  console.log(`Seeded ${(seed.posts || []).length} posts.`);

  // 4. Seed Pages
  for (const pg of seed.pages || []) {
    await prisma.page.upsert({
      where: { slug: pg.slug },
      update: {},
      create: {
        slug: pg.slug,
        title: pg.title,
        content: pg.content || '',
      },
    });
  }
  console.log(`Seeded ${(seed.pages || []).length} pages.`);

  // 5. Seed Galleries (if empty)
  const galCount = await prisma.galleryItem.count();
  if (galCount === 0 && Array.isArray(seed.galleries)) {
    await prisma.galleryItem.createMany({
      data: seed.galleries.map((g, idx) => ({
        album: g.album || 'TGM',
        title: g.title || `Galeri ${idx + 1}`,
        imageUrl: g.imageUrl,
        sortOrder: g.sortOrder ?? idx + 1,
      })),
    });
    console.log(`Seeded ${seed.galleries.length} gallery items.`);
  }

  // 6. Seed AppShortcuts (if empty)
  const appCount = await prisma.appShortcut.count();
  if (appCount === 0 && Array.isArray(seed.apps)) {
    await prisma.appShortcut.createMany({
      data: seed.apps.map((a, idx) => ({
        name: a.name,
        imageUrl: a.img,
        targetUrl: a.url,
        sortOrder: idx + 1,
        isActive: true,
      })),
    });
    console.log(`Seeded ${seed.apps.length} app shortcuts.`);
  }
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
