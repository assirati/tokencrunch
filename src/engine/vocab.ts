import { baseId } from './encoding';
import { FIRST_MERGE_ID, type Pair, type Token } from './types';

/** Mapa token → ID para as regras de fusão (a partir de #256, na ordem aprendida). */
export function buildVocabIndex(merges: readonly Pair[]): Map<Token, number> {
  const index = new Map<Token, number>();
  merges.forEach(([a, b], i) => {
    const t = a + b;
    if (!index.has(t)) index.set(t, FIRST_MERGE_ID + i);
  });
  return index;
}

/** ID numérico que o modelo recebe no lugar do token. */
export function tokenId(token: Token, index: Map<Token, number>, byteLevel: boolean): number {
  if (token.length === 1) return baseId(token, byteLevel);
  return index.get(token) ?? -1;
}

/**
 * Resposta "ingênua" de um modelo que só enxerga IDs: conta a letra nos tokens de um
 * símbolo e chuta 1 para cada token maior que a contém. É o erro clássico do "strawberry".
 */
export function naiveLetterCount(tokens: readonly Token[], letter: string): number {
  let n = 0;
  for (const t of tokens) {
    if (t.length === 1) n += t === letter ? 1 : 0;
    else if (t.includes(letter)) n += 1;
  }
  return n;
}

export function trueLetterCount(tokens: readonly Token[], letter: string): number {
  return tokens.join('').split(letter).length - 1;
}
