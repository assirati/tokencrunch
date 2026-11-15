import { countPairs, mergePair, totalTokens } from '@/engine/bpe';
import type { Chunks } from '@/engine/types';

/**
 * Busca em feixe por uma sequência de `k` fusões melhor que a gulosa.
 * Mantém os `width` melhores estados (sem duplicatas) e tenta os `branch` pares mais frequentes.
 * Só roda no servidor e nos scripts: serve para calibrar a estrela Compacto.
 */
export function beamBest(chunks: Chunks, k: number, width = 120, branch = 6): number {
  let states: Chunks[] = [chunks];
  let best = totalTokens(chunks);
  for (let d = 0; d < k; d++) {
    const next = new Map<string, Chunks>();
    for (const s of states) {
      const pairs = [...countPairs(s).values()]
        .sort((x, y) => y.count - x.count || x.first - y.first)
        .slice(0, branch);
      for (const p of pairs) {
        const merged = mergePair(s, p.a, p.b);
        next.set(merged.map((c) => c.join('\u0001')).join('\u0002'), merged);
      }
    }
    if (!next.size) break;
    states = [...next.values()].sort((a, b) => totalTokens(a) - totalTokens(b)).slice(0, width);
    best = Math.min(best, totalTokens(states[0]));
  }
  return best;
}
