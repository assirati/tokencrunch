import { displayToken, symbolToByte } from '@/engine/encoding';
import type { Act } from '@/shared/api';
import { calibrateProof, type ProofCalibration } from '../calibrate';
import type { ComputedVariant } from '../levels';
import { calibrationFor } from './index';

/** Perfil de combos mínimo (maior fusão gulosa) por Ato. */
export const MIN_TOP_COMBO: Record<Act, number> = { 1: 4, 2: 4, 3: 3, 4: 3 };
export const MAX_CHARS = 120;
export const MAX_CHARS_CORPUS = 145;

const isRawByte = (t: string) => t.length === 1 && t.charCodeAt(0) >= 0xe000;
const isDigits = (t: string) => /^[0-9]+$/.test(t);

/**
 * A fusão junta bytes de um caractere de 3 ou 4 bytes (emoji, japonês): tirando o espaço da frente,
 * sobram 2+ bytes, todos ≥ 0x80, com um 1º byte ≥ E0 ou 2+ bytes de continuação.
 */
function isMultibyteMerge(a: string, b: string): boolean {
  const bytes = [...a + b].map(symbolToByte);
  if (bytes[0] === 0x20) bytes.shift();
  if (bytes.length < 2 || !bytes.every((x) => x >= 0x80)) return false;
  return bytes.some((x) => x >= 0xe0) || bytes.filter((x) => x < 0xc0).length >= 2;
}

/**
 * Na exibição 'generic', ficam de fora os emoji compostos: ZWJ, seletores de variação, tons de pele e
 * bandeiras. Cada um deles vira vários caracteres e o jogador não veria um emoji por cápsula.
 */
const COMPOSED = /[\u200d\ufe0e\ufe0f\u{1f3fb}-\u{1f3ff}\u{1f1e6}-\u{1f1ff}]/u;

/** A língua nativa do idioma: no boss, a outra precisa custar claramente mais. */
export function nativeLanguage(locale: string): 'pt' | 'en' {
  return locale.startsWith('pt') ? 'pt' : 'en';
}

/** Problemas de calibração de uma variante (lista vazia = ok). */
export function checkVariant(c: ComputedVariant, locale: string): string[] {
  const issues: string[] = [];
  const { level, variant } = c;
  const chars = [...variant.segments.join(' ')].length;
  const limit = level.kind === 'corpus' || level.challenge ? MAX_CHARS_CORPUS : MAX_CHARS;
  if (chars > limit) issues.push(`texto com ${chars} caracteres (máx. ${limit})`);
  if (!level.rules.byteLevel) {
    const outside = [...variant.segments.join('') + (variant.proof ?? '')].filter((ch) => ch.codePointAt(0)! > 255);
    if (outside.length) issues.push(`caracteres fora do Latin-1 numa fase por caractere: ${outside.join('')}`);
  }
  if (level.rules.byteLevel) {
    const texts = [...variant.segments, variant.proof ?? '', variant.compare?.pt ?? '', variant.compare?.en ?? ''].join('');
    if (level.rules.byteDisplay === 'generic') {
      const composed = [...texts].filter((ch) => COMPOSED.test(ch));
      if (composed.length) issues.push(`emoji composto (ZWJ, variação, tom de pele ou bandeira): ${composed.map((ch) => `U+${ch.codePointAt(0)!.toString(16)}`).join(' ')}`);
    } else {
      const odd = [...texts].filter((ch) => ch.codePointAt(0)! >= 0x80 && (ch.codePointAt(0)! < 0xc0 || ch.codePointAt(0)! > 0xff));
      if (odd.length) issues.push(`fase com bytes usa caracteres fora de À–ÿ (a exibição ◌+letra supõe o 1º byte C3): ${odd.join('')}`);
    }
  }
  if (c.N0 <= c.W) issues.push(`o texto já cabe na janela (N0=${c.N0}, W=${c.W})`);
  if (c.B > c.W - 2) issues.push(`janela apertada demais (B=${c.B}, W=${c.W})`);
  const topCombo = Math.max(0, ...c.greedy.counts);
  if (topCombo < MIN_TOP_COMBO[level.act]) issues.push(`maior combo ×${topCombo} (mín. ×${MIN_TOP_COMBO[level.act]})`);
  if (c.proof && c.proof.Pstar >= c.proof.P0) issues.push(`o Prompt surpresa não melhora com o vocabulário (${c.proof.P0}→${c.proof.Pstar})`);

  if (level.mechanic === 'case') {
    const tokens = new Set(c.greedy.chunks.flat().filter((t) => t.replace('▁', '').length >= 3));
    const caseTwin = [...tokens].some((t) => t !== t.toLowerCase() && tokens.has(t.toLowerCase()));
    if (!caseTwin) issues.push('maiúsculas: não surgem tokens que diferem só por maiúscula');
  }
  if (level.kind === 'strawberry' && !c.greedy.merges.some(([a, b]) => a + b === 'berry')) {
    issues.push('strawberry: o vocabulário de referência não forma [berry]');
  }
  if (level.mechanic === 'accentBytes' && !c.greedy.merges.slice(0, 2).some(([a, b]) => isRawByte(a) && isRawByte(b))) {
    issues.push('bytes: nenhuma das 2 primeiras fusões gulosas junta os bytes de um acento');
  }
  if (level.mechanic === 'digits' && !c.greedy.merges.some(([a, b]) => isDigits(a) && isDigits(b))) {
    issues.push('números: o vocabulário de referência não funde dígitos');
  }
  if (level.mechanic === 'multibyte' && !c.greedy.merges.some(([a, b]) => isMultibyteMerge(a, b))) {
    issues.push('emoji: nenhuma fusão gulosa junta bytes de um caractere de 3 ou 4 bytes');
  }
  if (c.compare) {
    const native = nativeLanguage(locale);
    const foreign = native === 'pt' ? 'en' : 'pt';
    if (!(c.compare[foreign] > c.compare[native] * 1.15)) {
      issues.push(`boss: a língua estrangeira não custa claramente mais (PT=${c.compare.pt}, EN=${c.compare.en})`);
    }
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
    .map(([a, b], i) => `[${displayToken(a + b, c.level.rules).text}]×${c.greedy.counts[i]}`)
    .join(' ');
}
