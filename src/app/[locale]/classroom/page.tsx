import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CreditsFooter } from '@/components/CreditsFooter';
import { alternates } from '@/lib/alternates';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { Link } from '@/i18n/navigation';
import { AUTHOR, RELEASE_YEAR, siteUrl } from '@/lib/site';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'classroom' });
  return { title: t('title'), description: t('lead'), alternates: alternates(locale, '/classroom') };
}

export default async function Classroom({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('classroom');
  const list = (key: string) => t.raw(key) as string[];
  const acts = t.raw('acts') as Array<{ title: string; questions: string[] }>;

  return (
    <main className="page">
      <div className="page-head">
        <Link className="btn btn-ghost btn-sm" href="/">
          ← TokenCrunch
        </Link>
        <div className="page-head-end">
          <Link className="btn btn-primary btn-sm" href="/play">
            {t('play')}
          </Link>
        </div>
        <LanguageSwitch href="/classroom" />
      </div>
      <h1>{t('title')}</h1>
      <p className="lead">{t('lead')}</p>

      <h2>{t('objectivesTitle')}</h2>
      <ul>
        {list('objectives').map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>

      <h2>{t('howTitle')}</h2>
      <ul>
        {list('how').map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>

      <h2>{t('labTitle')}</h2>
      <p>{t('lab')}</p>
      <p>
        <Link className="btn" href="/lab">
          {t('labOpen')}
        </Link>
      </p>

      <h2>{t('mapTitle')}</h2>
      <ul>
        {list('map').map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>

      <h2>{t('questionsTitle')}</h2>
      {acts.map((a) => (
        <div key={a.title}>
          <h3>{a.title}</h3>
          <ul>
            {a.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </div>
      ))}

      <h2>{t('unpluggedTitle')}</h2>
      <p>{t('unplugged')}</p>

      <h2>{t('curriculumTitle')}</h2>
      <h3>{t('international')}</h3>
      <ul>
        {list('internationalItems').map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <h3>{t('local')}</h3>
      <ul>
        {list('localItems').map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>

      <h2>{t('sourcesTitle')}</h2>
      <p>{t('sources')}</p>

      <h2>{t('citeTitle')}</h2>
      {t.has('citeAbnt') && <p className="cite">{t('citeAbnt', { author: AUTHOR.abnt, year: RELEASE_YEAR, url: siteUrl() })}</p>}
      <p className="cite">{t('citeApa', { author: AUTHOR.apa, year: RELEASE_YEAR, url: siteUrl() })}</p>

      <CreditsFooter />
    </main>
  );
}
