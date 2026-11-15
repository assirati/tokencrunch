import 'server-only';
import { applyMerges, countPairs, mergePair, totalTokens } from '@/engine/bpe';
import type { Chunks, Pair } from '@/engine/types';

/**
 * Calibração da estrela do Prompt surpresa.
 *
 * A meta precisa ser alcançável por quem joga pensando (melhor resultado encontrado por busca)
 * e difícil para quem clica ao acaso (no máximo ~15% das partidas aleatórias).
 * Meta = max(melhor possível, percentil 15 das partidas aleatórias).
 */
export interface ProofCalibration {
  /** Meta: P ≤ target vale a estrela. */
  target: number;
  /** Melhor P encontrado pela busca (com o texto cabendo na janela). */
  best: number;
  /** Fração de partidas aleatórias que ganham a estrela (cabem na janela e atingem a meta). */
  randomRate: number;
}

export const RANDOM_TRIALS = 600;
export const RANDOM_PERCENTILE = 0.15;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const seedOf = (key: string) => key.split('').reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7);

/** "Clicar ao acaso": cada fusão escolhe uma junção qualquer do texto. */
export function randomPlay(initial: Chunks, slots: number, rnd: () => number): Pair[] {
  let cur = initial;
  const log: Pair[] = [];
  for (let s = 0; s < slots; s++) {
    const juncs: Pair[] = [];
    for (const c of cur) for (let i = 0; i < c.length - 1; i++) juncs.push([c[i], c[i + 1]]);
    if (!juncs.length) break;
    const [a, b] = juncs[Math.floor(rnd() * juncs.length)];
    log.push([a, b]);
    cur = mergePair(cur, a, b);
  }
  return log;
}

const keyOf = (c: Chunks) => c.map((x) => x.join('\u0001')).join('\u0002');

/**
 * Busca em feixe pelo menor P com o texto de treino cabendo na janela.
 * Metade do feixe prioriza o texto novo (P) e metade prioriza caber na janela (N).
 */
export function bestProof(train: Chunks, proof: Chunks, slots: number, W: number, width = 60): number {
  type S = { t: Chunks; p: Chunks; nt: number; np: number };
  let states: S[] = [{ t: train, p: proof, nt: totalTokens(train), np: totalTokens(proof) }];
  let best = states[0].nt <= W ? states[0].np : Infinity;
  for (let d = 0; d < slots; d++) {
    const next = new Map<string, S>();
    for (const s of states) {
      for (const pr of countPairs(s.t).values()) {
        const t = mergePair(s.t, pr.a, pr.b);
        const p = mergePair(s.p, pr.a, pr.b);
        const key = `${keyOf(t)}|${keyOf(p)}`;
        if (!next.has(key)) next.set(key, { t, p, nt: totalTokens(t), np: totalTokens(p) });
      }
    }
    const all = [...next.values()];
    const byP = [...all].sort((x, y) => x.np - y.np || x.nt - y.nt).slice(0, width / 2);
    const byN = [...all].sort((x, y) => x.nt - y.nt || x.np - y.np).slice(0, width / 2);
    states = [...new Set([...byP, ...byN])];
    for (const s of states) if (s.nt <= W && s.np < best) best = s.np;
  }
  return best;
}

export function calibrateProof(opts: {
  key: string;
  train: Chunks;
  proof: Chunks;
  slots: number;
  W: number;
}): ProofCalibration {
  const rnd = mulberry32(seedOf(opts.key));
  const ps: number[] = [];
  const fitsPs: number[] = [];
  for (let k = 0; k < RANDOM_TRIALS; k++) {
    const log = randomPlay(opts.train, opts.slots, rnd);
    const P = totalTokens(applyMerges(opts.proof, log));
    ps.push(P);
    if (totalTokens(applyMerges(opts.train, log)) <= opts.W) fitsPs.push(P);
  }
  ps.sort((a, b) => a - b);
  // maior t com fração(P ≤ t) ≤ 15%
  let p15 = ps[0] - 1;
  for (let t = ps[0]; t <= ps[ps.length - 1]; t++) {
    if (ps.filter((x) => x <= t).length / ps.length <= RANDOM_PERCENTILE) p15 = t;
  }
  const best = bestProof(opts.train, opts.proof, opts.slots, opts.W);
  const target = Math.max(best, p15);
  const randomRate = fitsPs.filter((x) => x <= target).length / RANDOM_TRIALS;
  return { target, best, randomRate: Math.round(randomRate * 1000) / 1000 };
}
