import React from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { GallerySection } from '@/components/HomeClientSections';
import { getGalleries, getMenuTree, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function GaleriArchivePage() {
  const [settings, galleries] = await Promise.all([
    getSiteSettings(),
    getGalleries(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader settings={settings} menus={getMenuTree(settings.navMenuJson)} />

      <main className="flex-1">
        <GallerySection galleries={galleries} mode="archive" />
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
