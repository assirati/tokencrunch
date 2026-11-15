export interface ScoreInput {
  /** Tokens do aluno no texto de treino. */
  N: number;
  /** Janela de contexto (capacidade). */
  W: number;
  /** Melhor resultado conhecido com todos os slots. */
  B: number;
  /** Margem para a estrela Compacto (encolhe ao longo do jogo). */
  compactMargin: number;
  /** Prompt surpresa: tokens com o vocabulário do aluno (null quando a fase não tem). */
  P: number | null;
  /** Prompt surpresa com o vocabulário de referência. */
  Pstar: number | null;
  proofSlack: number;
}

export interface ScoreResult {
  stars: 0 | 1 | 2 | 3;
  /** ★ Cabe */
  fits: boolean;
  /** ★ Compacto */
  compact: boolean;
  /** ★ Prompt surpresa — ou, nas fases sem prompt, ★ Perfeito (igualar o melhor resultado). */
  third: boolean;
}

export function score(i: ScoreInput): ScoreResult {
  const fits = i.N <= i.W;
  if (!fits) return { stars: 0, fits, compact: false, third: false };
  const compact = i.N <= i.B + i.compactMargin;
  const third = i.P !== null && i.Pstar !== null ? i.P <= i.Pstar + i.proofSlack : i.N <= i.B;
  const stars = (1 + (compact ? 1 : 0) + (third ? 1 : 0)) as 1 | 2 | 3;
  return { stars, fits, compact, third };
}

/** Janela de contexto calibrada a partir do texto: sempre acima do melhor resultado e abaixo do início. */
export function windowFor(N0: number, B: number, factor: number): number {
  return B + Math.max(2, Math.round((N0 - B) * factor));
}

export function compactMarginFor(W: number, B: number, factor: number): number {
  return Math.ceil((W - B) * factor);
}
