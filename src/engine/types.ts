/**
 * Representação interna dos tokens.
 *
 * Cada token é uma string em que **cada caractere é um símbolo base** do vocabulário:
 * - fases por caractere: o próprio caractere (Latin-1), com o espaço trocado por `▁`;
 * - fases byte-level: um caractere por byte UTF-8 (ASCII imprimível como ele mesmo,
 *   espaço como `▁` e os demais bytes na área de uso privado U+E000+byte).
 *
 * Assim, concatenar dois tokens é sempre inequívoco e `token.length` é o número de
 * símbolos base que ele cobre (usado para a cor/nível da cápsula).
 */
export type Token = string;
export type Chunk = Token[];
/** Sequência pré-tokenizada: pares nunca cruzam a fronteira entre chunks. */
export type Chunks = Chunk[];
export type Pair = readonly [Token, Token];

export interface Rules {
  /** Grampos de pré-tokenização: divide em palavras/pontuação; fusões não cruzam a divisão. */
  locks: boolean;
  /** Vocabulário base de bytes UTF-8 em vez de caracteres. */
  byteLevel: boolean;
  /** Números cortados em grupos de até 3 dígitos, sem o espaço da frente (como no GPT-4). */
  digits?: 3;
  /**
   * Como mostrar um pedaço de letra nas fases com bytes:
   * - 'latin' (padrão): `◌` + a letra, supondo o 1º byte C3 (À–ÿ, todo o português);
   * - 'generic': `◌` para o 1º byte e `•` para cada byte de continuação (emoji, japonês…).
   */
  byteDisplay?: 'latin' | 'generic';
}

/** O que a exibição de um token precisa saber das regras. */
export type DisplayRules = Pick<Rules, 'byteLevel' | 'byteDisplay'>;

export const SPACE = '▁';
export const FIRST_MERGE_ID = 256;
