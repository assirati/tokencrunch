import { displayToken } from '@/engine/encoding';
import type { ComputedVariant } from '../levels';

/** Perfil de combos mínimo (maior fusão gulosa) por Ato. */
export const MIN_TOP_COMBO: Record<1 | 2 | 3, number> = { 1: 4, 2: 4, 3: 3 };
export const MAX_CHARS = 120;
export const MAX_CHARS_CORPUS = 145;

const isRawByte = (t: string) => t.length === 1 && t.charCodeAt(0) >= 0xe000;

/** Problemas de calibração de uma variante (lista vazia = ok). */
export function checkVariant(c: ComputedVariant): string[] {
  const issues: string[] = [];
  const { level, variant } = c;
  const chars = [...variant.segments.join(' ')].length;
  const limit = level.kind === 'corpus' ? MAX_CHARS_CORPUS : MAX_CHARS;
  if (chars > limit) issues.push(`texto com ${chars} caracteres (máx. ${limit})`);
  if (!level.rules.byteLevel) {
    const outside = [...variant.segments.join('') + (variant.proof ?? '')].filter((ch) => ch.codePointAt(0)! > 255);
    if (outside.length) issues.push(`caracteres fora do Latin-1 numa fase por caractere: ${outside.join('')}`);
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
  return issues;
}

export function describeMerges(c: ComputedVariant, max = 8): string {
  return c.greedy.merges
    .slice(0, max)
    .map(([a, b], i) => `[${displayToken(a + b, c.level.rules.byteLevel).text}]×${c.greedy.counts[i]}`)
    .join(' ');
}
