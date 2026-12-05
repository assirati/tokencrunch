import type { Metadata, Viewport } from 'next';
import { Exo_2, JetBrains_Mono } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { PageViews } from '@/components/PageViews';
import { routing } from '@/i18n/routing';
import { SettingsProvider } from '@/lib/settings';
import { siteUrl } from '@/lib/site';
import '../globals.css';

const mono = JetBrains_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-mono', display: 'swap' });
const display = Exo_2({ subsets: ['latin', 'latin-ext'], variable: '--font-display', weight: ['400', '600', '800'], display: 'swap' });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t('title'), template: `%s · ${t('title')}` },
    description: t('description'),
    openGraph: {
      title: t('title'),
      description: t('description'),
      images: ['/images/logo.png'],
      type: 'website',
      locale: locale.replace('-', '_'),
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => l.replace('-', '_')),
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#0B0F19',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html lang={locale} className={`${mono.variable} ${display.variable}`}>
      <body>
        <NextIntlClientProvider>
          <SettingsProvider>{children}</SettingsProvider>
          <PageViews />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
