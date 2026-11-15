import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CreditsFooter } from '@/components/CreditsFooter';
import { HomeActions } from '@/components/HomeActions';
import { SettingsToggles } from '@/components/SettingsToggles';
import { Link } from '@/i18n/navigation';

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');
  return (
    <main className="home">
      <h1 className="sr-only">TokenCrunch</h1>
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
      <div className="home-footer">
        <Link href="/classroom">{t('classroom')}</Link>
        <span>{t('footer')}</span>
      </div>
      <CreditsFooter />
    </main>
  );
}
