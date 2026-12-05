import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CreditsFooter } from '@/components/CreditsFooter';
import { LabScreen } from '@/components/LabScreen';
import { alternates } from '@/lib/alternates';
import { LanguageSwitch } from '@/components/LanguageSwitch';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'lab' });
  return { title: t('title'), description: t('lead'), alternates: alternates(locale, '/lab') };
}

export default async function Lab({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LabScreen footer={<CreditsFooter />} languageSwitch={<LanguageSwitch href="/lab" />} />;
}
