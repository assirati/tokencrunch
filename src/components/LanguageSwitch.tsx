import { getLocale, getTranslations } from 'next-intl/server';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { LanguageSelect } from './LanguageSelect';

/** Cada idioma aparece com o próprio nome, para quem não lê o idioma atual achar o seu. */
const NAMES: Record<(typeof routing.locales)[number], string> = { 'pt-BR': 'Português', 'en-US': 'English' };

type Href = Parameters<typeof getPathname>[0]['href'];

/**
 * Troca de idioma, na mesma página. `href` é o caminho interno da página (ex.: '/classroom'):
 * o next-intl traduz para /sala-de-aula ou /en/classroom. A troca recarrega a página nesse
 * endereço (sem o roteador do next-intl, que levaria ao português por /pt-BR/... e um redirecionamento).
 */
export async function LanguageSwitch({ href, className }: { href: Href; className?: string }) {
  const locale = await getLocale();
  const t = await getTranslations('common');
  const options = routing.locales.map((l) => ({ locale: l, name: NAMES[l], href: getPathname({ locale: l, href }) }));
  return <LanguageSelect current={locale} label={t('language')} options={options} className={className} />;
}
