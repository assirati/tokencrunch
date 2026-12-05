import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CreditsFooter } from '@/components/CreditsFooter';
import { HomeActions } from '@/components/HomeActions';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { SettingsToggles } from '@/components/SettingsToggles';
import { alternates } from '@/lib/alternates';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternates(locale, '/') };
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');
  return (
    <main className="home">
      <h1 className="sr-only">TokenCrunch</h1>
      <LanguageSwitch href="/" className="home-lang" />
      <Image
        className="home-logo"
        src="/images/logo.png"
        width={1716}
        height={1000}
        alt="TokenCrunch"
        priority
        sizes="(max-width: 600px) 92vw, 560px"
      />
      <p className="home-tagline">{t('tagline')}</p>
      <HomeActions />
      <SettingsToggles />
      <p className="home-footer">{t('footer')}</p>
      <CreditsFooter />
    </main>
  );
}
