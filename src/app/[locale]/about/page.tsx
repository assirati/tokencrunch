import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CreditsFooter } from '@/components/CreditsFooter';
import { Link } from '@/i18n/navigation';
import { alternates } from '@/lib/alternates';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { AUTHOR, LICENSE, licenseUrl } from '@/lib/site';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about' });
  return { title: t('title'), alternates: alternates(locale, '/about') };
}

export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('about');
  const tc = await getTranslations('classroom');
  const list = (key: string) => t.raw(key) as string[];

  return (
    <main className="page">
      <div className="page-head">
        <Link className="btn btn-ghost btn-sm" href="/">
          ← TokenCrunch
        </Link>
        <div className="page-head-end">
          <Link className="btn btn-primary btn-sm" href="/play">
            {tc('play')}
          </Link>
        </div>
        <LanguageSwitch href="/about" />
      </div>
      <h1>{t('title')}</h1>

      <h2>{t('whyTitle')}</h2>
      {list('why').map((p) => (
        <p key={p}>{p}</p>
      ))}

      <h2>{t('howTitle')}</h2>
      {list('how').map((p) => (
        <p key={p}>{p}</p>
      ))}

      <h2>{t('refsTitle')}</h2>
      <ul className="refs">
        {list('refs').map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <h2>{t('textsTitle')}</h2>
      <p>{tc('sources')}</p>

      <h2>{t('fontsTitle')}</h2>
      <p>{t('fonts')}</p>

      <h2>{t('privacyTitle')}</h2>
      <p>{t('privacy')}</p>

      <h2>{t('licenseTitle')}</h2>
      <p>
        {t('license', { license: LICENSE.name })}{' '}
        <a href={licenseUrl(locale)} rel="license" target="_blank">
          {licenseUrl(locale).replace('https://', '')}
        </a>
      </p>

      {AUTHOR.contact && (
        <p className="about-contact">
          <a href={AUTHOR.contact} rel="author" target="_blank">
            {t('contact')}
          </a>
        </p>
      )}

      <CreditsFooter />
    </main>
  );
}
