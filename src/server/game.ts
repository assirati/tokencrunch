import 'server-only';
import { applyMerges, countPairs, mergePair, pairKey, totalTokens } from '@/engine/bpe';
import { score } from '@/engine/scoring';
import type { Chunks, Pair } from '@/engine/types';
import { naiveLetterCount, trueLetterCount } from '@/engine/vocab';
import { TOTAL_LEVELS, type CompleteResult, type LevelResponse, type SavePayload } from '@/shared/api';
import { isUnlocked as unlocked, migrateStars } from '@/shared/save';
import { nonce, sign, verify } from './crypto';
import { computeVariant, getLevel, toPayload } from './levels';

export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

export interface SessionPayload {
  t: 'session';
  locale: string;
  lvl: number;
  variant: string;
  iat: number;
  exp: number;
  n: string;
}

export function emptySave(locale: string): SavePayload {
  return { t: 'save', v: 2, locale, stars: Array(TOTAL_LEVELS).fill(0), best: {}, iat: Date.now() };
}

/**
 * Save assinado e válido para o idioma; qualquer outra coisa vira um save vazio.
 * Um save v1 (10 fases) volta no layout atual, com as estrelas nas posições novas.
 */
export function readSave(token: unknown, locale: string): SavePayload {
  const s = verify<Omit<SavePayload, 'v'> & { v: unknown }>(token);
  if (!s || s.t !== 'save' || (s.v !== 1 && s.v !== 2) || s.locale !== locale || !Array.isArray(s.stars)) return emptySave(locale);
  return {
    ...s,
    v: 2,
    stars: migrateStars(s.stars, s.v),
    best: typeof s.best === 'object' && s.best ? s.best : {},
  };
}

export function isUnlocked(save: SavePayload, lvl: number): boolean {
  return unlocked(save.stars, lvl);
}

export type StartResult =
  | { ok: true; response: LevelResponse }
  | { ok: false; status: 400 | 403 | 404; error: 'bad_request' | 'locked' | 'not_found' };

export function startLevel(opts: {
  locale: string;
  lvl: number;
  save: unknown;
  variant?: string | null;
  exclude?: string | null;
  random?: () => number;
}): StartResult {
  const level = getLevel(opts.locale, opts.lvl);
  if (!level) return { ok: false, status: 404, error: 'not_found' };
  if (!isUnlocked(readSave(opts.save, opts.locale), opts.lvl)) return { ok: false, status: 403, error: 'locked' };

  let variant = opts.variant ? level.variants.find((v) => v.id === opts.variant) : undefined;
  if (opts.variant && !variant) return { ok: false, status: 400, error: 'bad_request' };
  if (!variant) {
    const pool = level.variants.filter((v) => v.id !== opts.exclude);
    const list = pool.length ? pool : level.variants;
    variant = list[Math.floor((opts.random ?? Math.random)() * list.length)];
  }

  const computed = computeVariant(opts.locale, level, variant);
  const now = Date.now();
  const session: SessionPayload = {
    t: 'session',
    locale: opts.locale,
    lvl: level.id,
    variant: variant.id,
    iat: now,
    exp: now + SESSION_TTL_MS,
    n: nonce(),
  };
  return { ok: true, response: { session: sign(session), level: toPayload(computed) } };
}

const MAX_TOKEN_LEN = 256;

function isPairList(log: unknown, max: number): log is Pair[] {
  return (
    Array.isArray(log) &&
    log.length <= max &&
    log.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        p.every((t) => typeof t === 'string' && t.length > 0 && t.length <= MAX_TOKEN_LEN),
    )
  );
}

/** Refaz as fusões do aluno. Cada par precisa existir no texto naquele momento (o que já respeita os grampos). */
export function replay(initial: Chunks, log: readonly Pair[]): Chunks | null {
  let cur = initial;
  for (const [a, b] of log) {
    if (!countPairs(cur).has(pairKey(a, b))) return null;
    cur = mergePair(cur, a, b);
  }
  return cur;
}

export type CompleteOutcome =
  | { ok: true; result: CompleteResult; save: string }
  | { ok: false; status: 400; error: 'bad_request' | 'invalid_session' | 'invalid_log' };

export function completeLevel(opts: { session: unknown; save: unknown; log: unknown; now?: number }): CompleteOutcome {
  const now = opts.now ?? Date.now();
  const s = verify<SessionPayload>(opts.session);
  if (!s || s.t !== 'session' || typeof s.exp !== 'number' || s.exp < now) {
    return { ok: false, status: 400, error: 'invalid_session' };
  }
  const level = getLevel(s.locale, s.lvl);
  const variant = level?.variants.find((v) => v.id === s.variant);
  if (!level || !variant) return { ok: false, status: 400, error: 'invalid_session' };
  if (!isPairList(opts.log, level.slots)) return { ok: false, status: 400, error: 'invalid_log' };

  const c = computeVariant(s.locale, level, variant);
  const final = replay(c.initial, opts.log);
  if (!final) return { ok: false, status: 400, error: 'invalid_log' };

  const N = totalTokens(final);
  let proof: CompleteResult['proof'];
  let P: number | null = null;
  if (c.proof && variant.proof) {
    const proofFinal = applyMerges(c.proof.initial, opts.log);
    P = totalTokens(proofFinal);
    proof = { text: variant.proof, chunks: c.proof.initial, P, Pstar: c.proof.target, P0: c.proof.P0 };
  }
  const result = score({
    N,
    W: c.W,
    B: c.B,
    compactMargin: c.compactMargin,
    P,
    Pstar: c.proof?.target ?? null,
    proofSlack: 0,
  });

  let strawberry: CompleteResult['strawberry'];
  if (level.kind === 'strawberry' && c.proof) {
    const tokens = applyMerges(c.proof.initial, opts.log).flat();
    strawberry = { tokens, naive: naiveLetterCount(tokens, 'r'), actual: trueLetterCount(tokens, 'r') };
  }

  const save = readSave(opts.save, s.locale);
  const timeMs = Math.max(0, now - s.iat);
  const previousBestMs = typeof save.best[variant.id] === 'number' ? save.best[variant.id] : null;
  const newRecord = result.fits && (previousBestMs === null || timeMs < previousBestMs);
  const nextSave: SavePayload = {
    ...save,
    stars: save.stars.map((x, i) => (i === level.id - 1 ? Math.max(x, result.stars) : x)),
    best: newRecord ? { ...save.best, [variant.id]: timeMs } : save.best,
    iat: now,
  };

  return {
    ok: true,
    save: sign(nextSave),
    result: {
      ...result,
      N,
      N0: c.N0,
      W: c.W,
      B: c.B,
      timeMs,
      previousBestMs,
      newRecord,
      proof,
      strawberry,
      compare:
        c.compare && variant.compare
          ? { pt: { text: variant.compare.pt, tokens: c.compare.pt }, en: { text: variant.compare.en, tokens: c.compare.en } }
          : undefined,
    },
  };
}
