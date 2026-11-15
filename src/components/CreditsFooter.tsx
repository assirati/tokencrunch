import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { AUTHOR, LICENSE, SHOW_CREDITS } from '@/lib/site';

/** Créditos: autoria, página Sobre, licença, privacidade e uso de IA. */
export async function CreditsFooter() {
  if (!SHOW_CREDITS) return null;
  const t = await getTranslations('credits');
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
        <Link href="/about">{t('about')}</Link>
        {' · '}
        <a href={LICENSE.url} rel="license" target="_blank">
          {t('license', { license: LICENSE.name })}
        </a>
      </div>
      <div className="credits-note">
        {t('privacy')} {t('ai')}
      </div>
    </footer>
  );
}
