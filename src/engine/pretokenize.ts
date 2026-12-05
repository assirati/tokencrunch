import { encodeBytes, encodeChars } from './encoding';
import type { Chunks, Rules } from './types';

/**
 * Divisão no estilo do GPT-2: o espaço gruda no início da palavra seguinte,
 * letras, números e pontuação ficam em pedaços separados.
 */
const SPLIT = / ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+/gu;

/**
 * Com `digits: 3`, no estilo do GPT-4 (cl100k): números em grupos de até 3 dígitos,
 * da esquerda para a direita, e o espaço antes de um número vira um pedaço sozinho.
 */
const SPLIT_DIGITS = / ?\p{L}+|\p{N}{1,3}| ?[^\s\p{L}\p{N}]+|\s+/gu;

export function pretokenize(text: string, rules: Rules): Chunks {
  const normalized = text.normalize('NFC');
  const parts = rules.locks ? (normalized.match(rules.digits ? SPLIT_DIGITS : SPLIT) ?? []) : [normalized];
  return parts.filter((p) => p.length > 0).map((p) => (rules.byteLevel ? encodeBytes(p) : encodeChars(p)));
}

/** Vários textos (ex.: o corpus da fase 9): nunca há fusão entre um texto e outro. */
export function pretokenizeSegments(segments: readonly string[], rules: Rules): Chunks {
  return segments.flatMap((s) => pretokenize(s, rules));
}
