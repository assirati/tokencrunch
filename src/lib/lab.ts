import { pretokenize } from '@/engine/pretokenize';
import type { Rules } from '@/engine/types';
import type { CanvasLevel } from '@/game/GameCanvas';

/** Limite de caracteres do texto livre. */
export const LAB_MAX_CHARS = 120;
/** Limite de blocos (bytes): emoji e outros alfabetos ocupam até 4 blocos por caractere e o tabuleiro tem limite. */
export const LAB_MAX_BYTES = 200;

/** Junta espaços, tira caracteres de controle e põe acentos na forma composta (é como um caractere só). */
export function cleanLabText(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ');
}

/** Corta no limite de caracteres sem partir um emoji ao meio. */
export function clampLabText(raw: string): string {
  return [...cleanLabText(raw)].slice(0, LAB_MAX_CHARS).join('');
}

export const byteLength = (text: string) => new TextEncoder().encode(text).length;

/**
 * Regras do Laboratório: as do Ato IV (grampos, bytes e números em grupos de até 3 dígitos).
 * A exibição é 'latin' (◌ e a letra) quando todo caractere especial está em À–ÿ, e 'generic'
 * (◌ e •) quando há emoji ou outros alfabetos.
 */
export function labRules(text: string): Rules {
  const latin = [...text].every((ch) => {
    const c = ch.codePointAt(0)!;
    return c < 0x80 || (c >= 0xc0 && c <= 0xff);
  });
  return { locks: true, byteLevel: true, digits: 3, byteDisplay: latin ? 'latin' : 'generic' };
}

/** Uma "fase" montada no navegador: sem janela, sem limite de fusões, sem servidor. */
export function labLevel(text: string): CanvasLevel {
  const rules = labRules(text);
  const chunks = pretokenize(text, rules);
  return { chunks, segments: [chunks.length], rules, window: null, slots: Infinity, showPairCount: true };
}
