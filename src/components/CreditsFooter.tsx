import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { AUTHOR, LICENSE, licenseUrl } from '@/lib/site';

/** Créditos: autoria, página do professor, página Sobre, licença, privacidade e uso de IA. */
export async function CreditsFooter() {
  const t = await getTranslations('credits');
  const locale = await getLocale();
  return (
    <footer className="credits">
      <div>
        {t.rich('createdBy', {
          name: AUTHOR.name,
          link: (chunks) =>
            AUTHOR.url ? (
              <a href={AUTHOR.url} rel="author">
                {chunks}
              </a>
            ) : (
              <strong>{chunks}</strong>
            ),
        })}
        {' · '}
        <Link href="/classroom">{t('classroom')}</Link>
        {' · '}
        <Link href="/about">{t('about')}</Link>
        {' · '}
        <a href={licenseUrl(locale)} rel="license" target="_blank">
          {t('license', { license: LICENSE.name })}
        </a>
      </div>
      <div className="credits-note">
        {t('privacy')} {t('ai')}
      </div>
    </footer>
  );
}
