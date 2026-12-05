/**
 * Regras do save usadas igualmente pelo servidor (que confere) e pelo cliente (que só exibe).
 */
import { TOTAL_LEVELS } from './api';

/**
 * v1 tinha 10 fases; v2 tem 16 (uma fase nova em cada ato e o Ato IV).
 * Posição i = onde a fase antiga i+1 foi parar no layout novo.
 */
export const V1_TO_V2 = [1, 2, 3, 5, 6, 7, 9, 10, 11, 13] as const;

const clampStars = (x: unknown) => (typeof x === 'number' && x >= 0 && x <= 3 ? Math.floor(x) : 0);

/** Estrelas no layout atual. Um save v1 tem as estrelas levadas para as posições novas. */
export function migrateStars(stars: unknown, version: unknown): number[] {
  const list = Array.isArray(stars) ? stars : [];
  const out = Array<number>(TOTAL_LEVELS).fill(0);
  if (version === 1) {
    V1_TO_V2.forEach((to, i) => {
      out[to - 1] = clampStars(list[i]);
    });
    return out;
  }
  return out.map((_, i) => clampStars(list[i]));
}

/** Número da fase no layout atual para um número do layout v1 (títulos guardados no navegador). */
export function migrateLevelNumber(v1Level: number): number {
  return V1_TO_V2[v1Level - 1] ?? v1Level;
}

/**
 * A fase abre se for a 1, se a anterior tiver estrela ou se ela mesma já tiver estrela.
 * A última condição mantém aberto o que um save migrado já tinha alcançado, mesmo com uma
 * fase nova inserida antes.
 */
export function isUnlocked(stars: readonly number[], level: number): boolean {
  return level === 1 || (stars[level - 2] ?? 0) >= 1 || (stars[level - 1] ?? 0) >= 1;
}

/** Primeira fase sem estrela (ou a última, se todas têm). */
export function nextLevel(stars: readonly number[]): number {
  for (let i = 1; i <= TOTAL_LEVELS; i++) if ((stars[i - 1] ?? 0) === 0) return i;
  return TOTAL_LEVELS;
}
