import { SPACE, type Token } from './types';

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

/**
 * Texto legível de um token, sem hexadecimal:
 * - o 1º byte de uma letra acentuada aparece como `◌` ("vem uma letra especial");
 * - o 2º byte sozinho aparece como a letra que ele completa (ã, ç, é…), marcado como pedaço.
 * Supõe o 1º byte C3 (letras À–ÿ), que cobre todo o português; o teste de conteúdo garante isso.
 */
export function displayToken(token: Token, byteLevel: boolean): TokenDisplay {
  if (!byteLevel) return { text: token, rawBytes: false };
  const bytes = [...token].map(symbolToByte);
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
    } else {
      text += b >= 0xc0 ? LEAD_MARK : String.fromCharCode(0xc0 + (b - 0x80));
      rawBytes = true;
      i += 1;
    }
  }
  return { text, rawBytes };
}

/** Nível visual da cápsula pelo número de símbolos base: 1 → 0, 2 → 1, 3–4 → 2, 5+ → 3. */
export function tierOf(token: Token): 0 | 1 | 2 | 3 {
  const n = token.length;
  return n <= 1 ? 0 : n === 2 ? 1 : n <= 4 ? 2 : 3;
}
