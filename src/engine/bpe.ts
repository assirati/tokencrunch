import type { Chunks, Pair, Token } from './types';

export interface PairStat {
  a: Token;
  b: Token;
  /** Ocorrências sem sobreposição, da esquerda para a direita (`aaaa` → 2). */
  count: number;
  /** Ordem da primeira aparição no texto (desempate determinístico). */
  first: number;
}

export const pairKey = (a: Token, b: Token) => `${a}\u0000${b}`;

export function totalTokens(chunks: Chunks): number {
  let n = 0;
  for (const c of chunks) n += c.length;
  return n;
}

export function countPairs(chunks: Chunks): Map<string, PairStat> {
  const stats = new Map<string, PairStat>();
  let order = 0;
  for (const chunk of chunks) {
    const lastStart = new Map<string, number>();
    for (let i = 0; i < chunk.length - 1; i++) {
      const key = pairKey(chunk[i], chunk[i + 1]);
      const prev = lastStart.get(key);
      if (prev !== undefined && i === prev + 1) continue; // sobreposição: `aaa` conta 1
      lastStart.set(key, i);
      const s = stats.get(key);
      if (s) s.count++;
      else stats.set(key, { a: chunk[i], b: chunk[i + 1], count: 1, first: order++ });
    }
  }
  return stats;
}

/** Par mais frequente; empate → o que aparece primeiro no texto. */
export function bestPair(chunks: Chunks): PairStat | null {
  let best: PairStat | null = null;
  for (const s of countPairs(chunks).values()) {
    if (!best || s.count > best.count || (s.count === best.count && s.first < best.first)) best = s;
  }
  return best;
}

export function pairCount(chunks: Chunks, a: Token, b: Token): number {
  return occurrences(chunks, a, b).length;
}

/** Posições `[chunk, índice]` onde a fusão de `a`+`b` acontece (mesma varredura de `mergePair`). */
export function occurrences(chunks: Chunks, a: Token, b: Token): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  chunks.forEach((chunk, ci) => {
    for (let i = 0; i < chunk.length - 1; i++) {
      if (chunk[i] === a && chunk[i + 1] === b) {
        out.push([ci, i]);
        i++;
      }
    }
  });
  return out;
}

export function mergePair(chunks: Chunks, a: Token, b: Token): Chunks {
  const merged = a + b;
  return chunks.map((chunk) => {
    const out: Token[] = [];
    for (let i = 0; i < chunk.length; i++) {
      if (i < chunk.length - 1 && chunk[i] === a && chunk[i + 1] === b) {
        out.push(merged);
        i++;
      } else out.push(chunk[i]);
    }
    return out;
  });
}

/** Tokenização com um vocabulário pronto: aplica as regras na ordem em que foram aprendidas. */
export function applyMerges(chunks: Chunks, merges: readonly Pair[]): Chunks {
  let cur = chunks;
  for (const [a, b] of merges) cur = mergePair(cur, a, b);
  return cur;
}

export interface TrainResult {
  merges: Pair[];
  counts: number[];
  /** Total de tokens antes de cada fusão e depois da última. */
  curve: number[];
  chunks: Chunks;
}

/** Treino BPE guloso: `k` vezes, funde o par mais frequente. */
export function greedyTrain(chunks: Chunks, k: number): TrainResult {
  const merges: Pair[] = [];
  const counts: number[] = [];
  const curve = [totalTokens(chunks)];
  let cur = chunks;
  for (let i = 0; i < k; i++) {
    const best = bestPair(cur);
    if (!best) break;
    cur = mergePair(cur, best.a, best.b);
    merges.push([best.a, best.b]);
    counts.push(best.count);
    curve.push(totalTokens(cur));
  }
  return { merges, counts, curve, chunks: cur };
}
