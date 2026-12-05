import 'server-only';
import { byteToSymbol } from '@/engine/encoding';
import type { Pair } from '@/engine/types';
import { LEVELS_EN_US } from './en-US/levels';
import calibrationEn from './en-US/calibration.json';
import vocabEn from './en-US/vocab-en.json';
import { LEVELS_PT_BR } from './pt-BR/levels';
import calibrationPt from './pt-BR/calibration.json';
import vocabPt from './pt-BR/vocab-pt.json';
import type { LevelDef } from './types';

/**
 * Cada idioma tem as próprias fases: trava-línguas não se traduzem, e o boss
 * (vocabulário congelado num idioma × texto em outro) se inverte conforme o idioma.
 */
export const CONTENT: Record<string, LevelDef[]> = {
  'pt-BR': LEVELS_PT_BR,
  'en-US': LEVELS_EN_US,
};

/** Fusões gravadas como pares de listas de bytes (scripts/train-vocab.ts) → pares de tokens. */
const toPairs = (merges: number[][][]): Pair[] =>
  merges.map(([a, b]) => [a.map(byteToSymbol).join(''), b.map(byteToSymbol).join('')] as const);

/** Vocabulário do boss: o pt-BR congela português (lê inglês); o en-US congela inglês (lê português). */
const FROZEN: Record<string, Pair[]> = {
  'pt-BR': toPairs(vocabPt.merges as number[][][]),
  'en-US': toPairs(vocabEn.merges as number[][][]),
};

/** Metas do Prompt surpresa calibradas por `npm run tune -- --write` (ver server/calibrate.ts). */
const CALIBRATION: Record<string, Record<string, { target: number; best: number; randomRate: number }>> = {
  'pt-BR': calibrationPt,
  'en-US': calibrationEn,
};

export function calibrationFor(locale: string, variantId: string) {
  return CALIBRATION[locale]?.[variantId];
}

export function levelsFor(locale: string): LevelDef[] | undefined {
  return CONTENT[locale];
}

export function frozenVocab(locale: string, count: number): Pair[] {
  return (FROZEN[locale] ?? []).slice(0, count);
}
