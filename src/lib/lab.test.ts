import { describe, expect, it } from 'vitest';
import { totalTokens } from '@/engine/bpe';
import { byteLength, clampLabText, cleanLabText, LAB_MAX_CHARS, labLevel, labRules } from './lab';

describe('Laboratório', () => {
  it('limpa o texto: espaços juntos, sem controle, acento composto', () => {
    expect(cleanLabText('a\t\tb\nc')).toBe('a b c');
    expect(cleanLabText('cafe\u0301')).toBe('café');
  });

  it('corta no limite sem partir emoji', () => {
    const long = '🍕'.repeat(LAB_MAX_CHARS + 5);
    const clamped = clampLabText(long);
    expect([...clamped]).toHaveLength(LAB_MAX_CHARS);
    expect(clamped.endsWith('🍕')).toBe(true);
  });

  it('exibição latin para português, generic com emoji ou japonês', () => {
    expect(labRules('Ação, até amanhã').byteDisplay).toBe('latin');
    expect(labRules('pizza 🍕').byteDisplay).toBe('generic');
    expect(labRules('ありがとう').byteDisplay).toBe('generic');
    // º e « têm 1º byte C2: a exibição latin supõe C3
    expect(labRules('1º lugar').byteDisplay).toBe('generic');
  });

  it('monta a fase sem janela e com números em grupos de 3', () => {
    const level = labLevel('2024 + 2025');
    expect(level.window).toBeNull();
    expect(level.slots).toBe(Infinity);
    expect(level.segments).toEqual([level.chunks.length]);
    expect(level.chunks.map((c) => c.join(''))).toContain('202');
    expect(totalTokens(labLevel('🍕').chunks)).toBe(4);
    expect(byteLength('🍕')).toBe(4);
  });
});
