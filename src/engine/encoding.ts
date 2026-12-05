import { SPACE, type DisplayRules, type Token } from './types';

const PUA = 0xe000;

/** Converte um trecho de texto em símbolos base por caractere. */
export function encodeChars(text: string): Token[] {
  return [...text].map((c) => (c === ' ' ? SPACE : c));
}

/** Converte um trecho de texto em símbolos base por byte UTF-8. */
export function encodeBytes(text: string): Token[] {
  const out: Token[] = [];
  for (const b of new TextEncoder().encode(text)) out.push(byteToSymbol(b));
  return out;
}

export function byteToSymbol(b: number): string {
  if (b === 0x20) return SPACE;
  if (b > 0x20 && b < 0x7f) return String.fromCharCode(b);
  return String.fromCharCode(PUA + b);
}

export function symbolToByte(s: string): number {
  if (s === SPACE) return 0x20;
  const c = s.charCodeAt(0);
  return c >= PUA && c < PUA + 256 ? c - PUA : c;
}

/** ID do símbolo base (0–255). Para fases por caractere é o code point Latin-1. */
export function baseId(symbol: string, byteLevel: boolean): number {
  if (symbol === SPACE) return 32;
  return byteLevel ? symbolToByte(symbol) : symbol.codePointAt(0)!;
}

export interface TokenDisplay {
  /** Texto exibido na cápsula. */
  text: string;
  /** O token contém bytes que, sozinhos, não formam um caractere (pedaço de letra). */
  rawBytes: boolean;
}

/** Bloco de "abertura": o 1º byte de uma letra especial (o mesmo para ã, ç, é, õ…). */
export const LEAD_MARK = '◌';

/** Byte de continuação sozinho na exibição 'generic'. */
export const CONT_MARK = '•';

/** Caracteres que não aparecem na tela (o que cola emoji compostos, seletores de variação, espaço de largura zero). */
const INVISIBLE = /^[\u200b-\u200f\u2060\ufe00-\ufe0f\ufeff]+$/u;
const INVISIBLE_CHAR = /[\u200b-\u200f\u2060\ufe00-\ufe0f\ufeff]/gu;
/** Na cápsula, o que cola emoji (ZWJ) vira `+` e os outros invisíveis viram `◇`. */
const ZWJ_MARK = '+';
const INVISIBLE_MARK = '◇';

/**
 * Texto legível de um token, sem hexadecimal:
 * - o 1º byte de uma letra especial aparece como `◌` ("vem uma letra especial");
 * - na exibição 'latin' (padrão), o 2º byte sozinho aparece como a letra que ele completa
 *   (ã, ç, é…), marcado como pedaço. Supõe o 1º byte C3 (letras À–ÿ), que cobre todo o
 *   português; o teste de conteúdo garante isso;
 * - na exibição 'generic', cada byte de continuação sozinho aparece como `•`
 *   (🍕 = `◌` `•` `•` `•`).
 *
 * `prev` é o token que vem antes no mesmo trecho. Como as fusões só juntam vizinhos, o byte antes
 * de um token nunca muda. Se ele abre uma letra de 2 bytes, o 2º byte aparece como a letra exata
 * nas duas exibições (o `é` de `Até` continua `é` numa fase com emoji).
 */
export function displayToken(token: Token, rules: DisplayRules, prev?: Token): TokenDisplay {
  if (!rules.byteLevel) return { text: token, rawBytes: false };
  const generic = rules.byteDisplay === 'generic';
  const bytes = [...token].map(symbolToByte);
  const lead = prev ? symbolToByte([...prev].at(-1)!) : -1;
  let text = '';
  let rawBytes = false;
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    const len = b < 0x80 ? 1 : b >= 0xf0 && b < 0xf8 ? 4 : b >= 0xe0 ? 3 : b >= 0xc0 ? 2 : 0;
    const seq = len > 0 ? bytes.slice(i, i + len) : [];
    const valid =
      len > 0 && seq.length === len && seq.slice(1).every((x) => x >= 0x80 && x < 0xc0);
    if (valid) {
      const ch = len === 1 ? String.fromCharCode(b) : new TextDecoder().decode(new Uint8Array(seq));
      text += ch === ' ' ? SPACE : ch;
      i += len;
    } else if (i === 0 && b < 0xc0 && lead >= 0xc2 && lead < 0xe0) {
      text += new TextDecoder().decode(new Uint8Array([lead, b]));
      rawBytes = true;
      i += 1;
    } else {
      text += b >= 0xc0 ? LEAD_MARK : generic ? CONT_MARK : String.fromCharCode(0xc0 + (b - 0x80));
      rawBytes = true;
      i += 1;
    }
  }
  // Invisíveis viram marca quando o token está incompleto ou só tem invisíveis (senão a cápsula
  // esconde um pedaço dele). Num emoji composto inteiro ficam, para o emoji aparecer certo.
  // Só acontece no Laboratório: as fases não usam esses caracteres.
  if (rawBytes || INVISIBLE.test(text)) {
    text = text.replace(INVISIBLE_CHAR, (ch) => (ch === '\u200d' ? ZWJ_MARK : INVISIBLE_MARK));
  }
  return { text, rawBytes };
}

/** O texto tem emoji colorido (a cápsula não pode tingir o glifo de uma cor escura). */
export const hasEmoji = (text: string) => /\p{Extended_Pictographic}/u.test(text);

/** Nível visual da cápsula pelo número de símbolos base: 1 → 0, 2 → 1, 3–4 → 2, 5+ → 3. */
export function tierOf(token: Token): 0 | 1 | 2 | 3 {
  const n = token.length;
  return n <= 1 ? 0 : n === 2 ? 1 : n <= 4 ? 2 : 3;
}
