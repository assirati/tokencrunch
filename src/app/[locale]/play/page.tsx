import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { alternates } from '@/lib/alternates';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { LevelMap } from '@/components/LevelMap';
import { SettingsToggles } from '@/components/SettingsToggles';
import { Link } from '@/i18n/navigation';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'map' });
  return { title: t('title'), alternates: alternates(locale, '/play') };
}

export default async function PlayMap({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <main className="page">
      <div className="page-head">
        <Link className="btn btn-ghost btn-sm" href="/">
          ← TokenCrunch
        </Link>
        <div className="page-head-end">
          <SettingsToggles />
        </div>
        <LanguageSwitch href="/play" />
      </div>
      <div className="map-head">
        <h1>{t('map.title')}</h1>
        <Link className="btn btn-sm" href="/lab">
          {t('map.lab')}
        </Link>
      </div>
      <LevelMap />
    </main>
  );
}
