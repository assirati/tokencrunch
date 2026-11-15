import { displayToken } from '@/engine/encoding';
import { calibrateProof, type ProofCalibration } from '../calibrate';
import type { ComputedVariant } from '../levels';
import { calibrationFor } from './index';

/** Perfil de combos mínimo (maior fusão gulosa) por Ato. */
export const MIN_TOP_COMBO: Record<1 | 2 | 3, number> = { 1: 4, 2: 4, 3: 3 };
export const MAX_CHARS = 120;
export const MAX_CHARS_CORPUS = 145;

const isRawByte = (t: string) => t.length === 1 && t.charCodeAt(0) >= 0xe000;

/** Problemas de calibração de uma variante (lista vazia = ok). */
export function checkVariant(c: ComputedVariant, locale = 'pt-BR'): string[] {
  const issues: string[] = [];
  const { level, variant } = c;
  const chars = [...variant.segments.join(' ')].length;
  const limit = level.kind === 'corpus' ? MAX_CHARS_CORPUS : MAX_CHARS;
  if (chars > limit) issues.push(`texto com ${chars} caracteres (máx. ${limit})`);
  if (!level.rules.byteLevel) {
    const outside = [...variant.segments.join('') + (variant.proof ?? '')].filter((ch) => ch.codePointAt(0)! > 255);
    if (outside.length) issues.push(`caracteres fora do Latin-1 numa fase por caractere: ${outside.join('')}`);
  }
  if (level.rules.byteLevel) {
    const texts = [...variant.segments, variant.proof ?? '', variant.compare?.pt ?? '', variant.compare?.en ?? ''].join('');
    const odd = [...texts].filter((ch) => ch.codePointAt(0)! >= 0x80 && (ch.codePointAt(0)! < 0xc0 || ch.codePointAt(0)! > 0xff));
    if (odd.length) issues.push(`fase com bytes usa caracteres fora de À–ÿ (a exibição ◌+letra supõe o 1º byte C3): ${odd.join('')}`);
  }
  if (c.N0 <= c.W) issues.push(`o texto já cabe na janela (N0=${c.N0}, W=${c.W})`);
  if (c.B > c.W - 2) issues.push(`janela apertada demais (B=${c.B}, W=${c.W})`);
  const topCombo = Math.max(0, ...c.greedy.counts);
  if (topCombo < MIN_TOP_COMBO[level.act]) issues.push(`maior combo ×${topCombo} (mín. ×${MIN_TOP_COMBO[level.act]})`);
  if (c.proof && c.proof.Pstar >= c.proof.P0) issues.push(`o Prompt surpresa não melhora com o vocabulário (${c.proof.P0}→${c.proof.Pstar})`);

  if (level.id === 5) {
    const tokens = new Set(c.greedy.chunks.flat().filter((t) => t.replace('▁', '').length >= 3));
    const caseTwin = [...tokens].some((t) => t !== t.toLowerCase() && tokens.has(t.toLowerCase()));
    if (!caseTwin) issues.push('fase 5: não surgem tokens que diferem só por maiúscula');
  }
  if (level.kind === 'strawberry' && !c.greedy.merges.some(([a, b]) => a + b === 'berry')) {
    issues.push('fase 7: o vocabulário de referência não forma [berry]');
  }
  if (level.id === 8 && !c.greedy.merges.slice(0, 2).some(([a, b]) => isRawByte(a) && isRawByte(b))) {
    issues.push('fase 8: nenhuma das 2 primeiras fusões gulosas junta os bytes de um acento');
  }
  if (c.compare && !(c.compare.en > c.compare.pt * 1.15)) {
    issues.push(`boss: inglês não custa claramente mais (PT=${c.compare.pt}, EN=${c.compare.en})`);
  }
  if (c.proof) {
    if (!variant.proofHint) issues.push('Prompt surpresa sem dica (proofHint)');
    const cal = calibrationFor(locale, variant.id);
    if (!cal) issues.push('Prompt surpresa sem calibração: rode `npm run tune -- --write`');
    else {
      const fresh = calibrateVariant(c);
      if (fresh && (fresh.target !== cal.target || fresh.best !== cal.best)) {
        issues.push(`calibração desatualizada (meta ${cal.target} → ${fresh.target}): rode \`npm run tune -- --write\``);
      }
      if (!Number.isFinite(cal.best) || cal.best > cal.target) issues.push(`meta inalcançável (melhor ${cal.best}, meta ${cal.target})`);
      if (cal.randomRate > MAX_RANDOM_RATE) {
        issues.push(`clicando ao acaso ganha a estrela em ${Math.round(cal.randomRate * 100)}% das partidas (máx. ${MAX_RANDOM_RATE * 100}%)`);
      }
    }
  }
  return issues;
}

/** Limite de partidas aleatórias que podem ganhar a estrela do Prompt surpresa. */
export const MAX_RANDOM_RATE = 0.15;

export function calibrateVariant(c: ComputedVariant): ProofCalibration | null {
  if (!c.proof) return null;
  return calibrateProof({ key: c.variant.id, train: c.initial, proof: c.proof.initial, slots: c.level.slots, W: c.W });
}

export function describeMerges(c: ComputedVariant, max = 8): string {
  return c.greedy.merges
    .slice(0, max)
    .map(([a, b], i) => `[${displayToken(a + b, c.level.rules.byteLevel).text}]×${c.greedy.counts[i]}`)
    .join(' ');
}
