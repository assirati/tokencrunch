import type { Rules } from '@/engine/types';
import type { Act, LevelKind } from '@/shared/api';

export interface VariantDef {
  /** Estável: identifica o recorde de tempo no save. */
  id: string;
  /** Título único (os alunos comparam tempos pelo título). */
  title: string;
  /** Texto(s) de treino. O corpus (fase 9) e o boss têm mais de um. */
  segments: string[];
  /** Prompt surpresa: frase inédita tokenizada com o vocabulário do aluno. */
  proof?: string;
  /** Dica mostrada antes e durante a fase, sem revelar a frase (ex.: "outros verbos terminados em -ando"). */
  proofHint?: string;
  /** Boss: a mesma ideia em português e em inglês, para comparar o custo (a língua estrangeira precisa custar mais). */
  compare?: { pt: string; en: string };
  /** De onde vem o texto (folclore, domínio público, original). */
  source: string;
}

export interface LevelDef {
  id: number;
  act: Act;
  kind: LevelKind;
  rules: Rules;
  showPairCount: boolean;
  slots: number;
  /** Janela = B + (N0 − B) × fator. Menor fator → janela mais apertada. */
  windowFactor: number;
  /** Margem da estrela Compacto = (W − B) × fator. 0 → precisa igualar o melhor resultado. */
  compactFactor: number;
  /** Folga do Prompt surpresa sobre o guloso, usada só se a variante ainda não foi calibrada (npm run tune -- --write). */
  proofSlack: number;
  /** Usa a busca em feixe para o melhor resultado (no Ato 1 a referência é o guloso). */
  useBeam: boolean;
  /** Boss: quantas fusões do vocabulário congelado aplicar. */
  frozenMerges?: number;
  /**
   * Mecânica que o teste de conteúdo confere em cada variante:
   * - 'case': surgem tokens que diferem só pela maiúscula;
   * - 'accentBytes': uma das 2 primeiras fusões gulosas junta os bytes de um acento;
   * - 'digits': o vocabulário de referência funde dígitos;
   * - 'multibyte': uma das fusões gulosas junta bytes de um caractere de 3 ou 4 bytes (emoji, japonês).
   */
  mechanic?: 'case' | 'accentBytes' | 'digits' | 'multibyte';
  /** Desafio de fim de ato: aceita textos mais longos (o mesmo limite do corpus). */
  challenge?: boolean;
  card?: string;
  variants: VariantDef[];
}
