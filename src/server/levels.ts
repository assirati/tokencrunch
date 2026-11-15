import 'server-only';
import { applyMerges, greedyTrain, totalTokens, type TrainResult } from '@/engine/bpe';
import { pretokenize, pretokenizeSegments } from '@/engine/pretokenize';
import { compactMarginFor, windowFor } from '@/engine/scoring';
import type { Chunks, Pair } from '@/engine/types';
import type { LevelPayload } from '@/shared/api';
import { calibrationFor, frozenVocab, levelsFor } from './content';
import type { LevelDef, VariantDef } from './content/types';
import { beamBest } from './search';

export interface ComputedVariant {
  level: LevelDef;
  variant: VariantDef;
  frozen: Pair[];
  initial: Chunks;
  segments: number[];
  N0: number;
  greedy: TrainResult;
  B: number;
  W: number;
  compactMargin: number;
  /** Pstar = resultado do vocabulário guloso; target = meta da estrela (calibrada). */
  proof?: { initial: Chunks; Pstar: number; P0: number; target: number; calibrated: boolean };
  compare?: { pt: number; en: number };
}

export function getLevel(locale: string, id: number): LevelDef | undefined {
  return levelsFor(locale)?.find((l) => l.id === id);
}

const cache = new Map<string, ComputedVariant>();

/** Tudo o que o servidor precisa saber de uma variante. Determinístico, então pode ficar em cache. */
export function computeVariant(locale: string, level: LevelDef, variant: VariantDef): ComputedVariant {
  const key = `${locale}:${variant.id}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const frozen = level.frozenMerges ? frozenVocab(locale, level.frozenMerges) : [];
  const tokenize = (texts: string[]) => applyMerges(pretokenizeSegments(texts, level.rules), frozen);

  const segments = variant.segments.map((s) => pretokenize(s, level.rules).length);
  const initial = tokenize(variant.segments);
  const N0 = totalTokens(initial);
  const greedy = greedyTrain(initial, level.slots);
  const greedyN = greedy.curve.at(-1)!;
  const B = level.useBeam ? Math.min(greedyN, beamBest(initial, level.slots)) : greedyN;
  const W = windowFor(N0, B, level.windowFactor);

  let proof: ComputedVariant['proof'];
  if (variant.proof) {
    const p = tokenize([variant.proof]);
    const Pstar = totalTokens(applyMerges(p, greedy.merges));
    const cal = calibrationFor(locale, variant.id);
    proof = { initial: p, P0: totalTokens(p), Pstar, target: cal?.target ?? Pstar + level.proofSlack, calibrated: Boolean(cal) };
  }
  const compare = variant.compare
    ? { pt: totalTokens(tokenize([variant.compare.pt])), en: totalTokens(tokenize([variant.compare.en])) }
    : undefined;

  const computed: ComputedVariant = {
    level,
    variant,
    frozen,
    initial,
    segments,
    N0,
    greedy,
    B,
    W,
    compactMargin: compactMarginFor(W, B, level.compactFactor),
    proof,
    compare,
  };
  cache.set(key, computed);
  return computed;
}

export function toPayload(c: ComputedVariant): LevelPayload {
  return {
    id: c.level.id,
    act: c.level.act,
    kind: c.level.kind,
    variant: { id: c.variant.id, title: c.variant.title },
    rules: c.level.rules,
    showPairCount: c.level.showPairCount,
    slots: c.level.slots,
    window: c.W,
    chunks: c.initial,
    segments: c.segments,
    frozen: c.frozen.length ? c.frozen : undefined,
    hasProof: Boolean(c.proof),
    proofHint: c.proof ? c.variant.proofHint : undefined,
    card: c.level.card,
  };
}
