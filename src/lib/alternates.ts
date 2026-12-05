import type { Metadata } from 'next';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

type Href = Parameters<typeof getPathname>[0]['href'];

/**
 * Endereço canônico e versões em outros idiomas (hreflang) de uma página.
 * Os caminhos são relativos: o metadataBase do layout completa com o domínio.
 */
export function alternates(locale: string, href: Href): Metadata['alternates'] {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l] = getPathname({ locale: l, href });
  languages['x-default'] = getPathname({ locale: routing.defaultLocale, href });
  return { canonical: getPathname({ locale, href }), languages };
}
