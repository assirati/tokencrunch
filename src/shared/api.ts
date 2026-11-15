/**
 * Formatos trocados entre o cliente e as API routes. Nada aqui é segredo:
 * os textos, as frases-prova e o vocabulário do boss ficam em src/server/content.
 */
import type { Chunks, Pair, Rules, Token } from '@/engine/types';

export type LevelKind = 'standard' | 'strawberry' | 'corpus' | 'boss';
export const TOTAL_LEVELS = 10;

export interface LevelPayload {
  id: number;
  act: 1 | 2 | 3;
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
  v: 1;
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
