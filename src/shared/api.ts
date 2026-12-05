/**
 * Formatos trocados entre o cliente e as API routes. Nada aqui é segredo:
 * os textos, as frases-prova e o vocabulário do boss ficam em src/server/content.
 */
import type { Chunks, Pair, Rules, Token } from '@/engine/types';

export type LevelKind = 'standard' | 'strawberry' | 'corpus' | 'boss';
export type Act = 1 | 2 | 3 | 4;

/**
 * Layout das fases, igual em todos os idiomas (o teste de conteúdo confere).
 * Não é segredo: o cliente usa para o mapa e para o título de cada fase.
 */
export const ACTS: ReadonlyArray<{ act: Act; levels: readonly number[] }> = [
  { act: 1, levels: [1, 2, 3, 4] },
  { act: 2, levels: [5, 6, 7, 8, 9] },
  { act: 3, levels: [10, 11, 12, 13] },
  { act: 4, levels: [14, 15, 16] },
];
export const TOTAL_LEVELS = 16;
/** O boss (vocabulário congelado) não tem Prompt surpresa: a 3ª estrela é ★ Perfeito. */
export const BOSS_LEVEL = 13;

export const ROMAN: Record<Act, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };

export function actOf(level: number): Act {
  return ACTS.find((a) => a.levels.includes(level))?.act ?? 1;
}

export interface LevelPayload {
  id: number;
  act: Act;
  kind: LevelKind;
  variant: { id: string; title: string };
  rules: Rules;
  showPairCount: boolean;
  slots: number;
  window: number;
  /** Tokens iniciais, já pré-tokenizados (e, no boss, já com o vocabulário congelado aplicado). */
  chunks: Chunks;
  /** Quantos chunks cada texto ocupa (o corpus e o boss têm mais de um texto). */
  segments: number[];
  /** Boss: regras de fusão congeladas do vocabulário português. */
  frozen?: Pair[];
  hasProof: boolean;
  /** Dica do Prompt surpresa (o texto em si só chega depois do envio). */
  proofHint?: string;
  card?: string;
}

export interface LevelResponse {
  session: string;
  level: LevelPayload;
}

export interface CompleteRequest {
  session: string;
  save: string | null;
  log: Pair[];
}

export interface CompleteResult {
  stars: 0 | 1 | 2 | 3;
  fits: boolean;
  compact: boolean;
  third: boolean;
  N: number;
  N0: number;
  W: number;
  B: number;
  timeMs: number;
  /** Recorde anterior neste texto (null se é a primeira vez). */
  previousBestMs: number | null;
  newRecord: boolean;
  /** Pstar aqui é a meta da estrela. */
  proof?: { text: string; chunks: Chunks; P: number; Pstar: number; P0: number };
  strawberry?: { tokens: Token[]; naive: number; actual: number };
  compare?: { pt: { text: string; tokens: number }; en: { text: string; tokens: number } };
}

export interface CompleteResponse {
  result: CompleteResult;
  save: string;
}

export interface ApiError {
  error: 'bad_request' | 'locked' | 'invalid_session' | 'invalid_log' | 'not_found';
}

export interface SavePayload {
  t: 'save';
  /** 2 = layout de 16 fases. Saves v1 (10 fases) são migrados na leitura (ver shared/save.ts). */
  v: 2;
  locale: string;
  stars: number[];
  /** Melhor tempo (ms) por variante (id estável → ms). */
  best: Record<string, number>;
  iat: number;
}

/** Lê o conteúdo de um token assinado sem verificar (o cliente só exibe; quem confere é o servidor). */
export function peekToken<T>(token: string | null | undefined): T | null {
  if (!token) return null;
  const [body] = token.split('.');
  try {
    const b64 = body.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}
