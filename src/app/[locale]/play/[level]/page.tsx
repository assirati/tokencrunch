import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { GameScreen } from '@/components/GameScreen';
import { TOTAL_LEVELS } from '@/shared/api';

type Params = Promise<{ locale: string; level: string }>;

function parseLevel(level: string): number | null {
  const n = Number(level);
  return Number.isInteger(n) && n >= 1 && n <= TOTAL_LEVELS ? n : null;
}

export function generateStaticParams() {
  return Array.from({ length: TOTAL_LEVELS }, (_, i) => ({ level: String(i + 1) }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, level } = await params;
  const t = await getTranslations({ locale, namespace: 'common' });
  return { title: t('level', { n: parseLevel(level) ?? 1 }) };
}

export default async function PlayLevel({ params }: { params: Params }) {
  const { locale, level } = await params;
  setRequestLocale(locale);
  const n = parseLevel(level);
  if (!n) notFound();
  return <GameScreen key={n} level={n} />;
}
