import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LevelMap } from '@/components/LevelMap';
import { SettingsToggles } from '@/components/SettingsToggles';
import { Link } from '@/i18n/navigation';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'map' });
  return { title: t('title') };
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
        <SettingsToggles />
      </div>
      <h1>{t('map.title')}</h1>
      <LevelMap />
    </main>
  );
}
