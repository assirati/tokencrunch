import { describe, expect, it } from 'vitest';
import {
  applyMerges,
  bestPair,
  buildVocabIndex,
  countPairs,
  displayToken,
  encodeBytes,
  greedyTrain,
  mergePair,
  naiveLetterCount,
  occurrences,
  pairKey,
  pretokenize,
  pretokenizeSegments,
  score,
  tierOf,
  tokenId,
  totalTokens,
  trueLetterCount,
  windowFor,
} from './index';

const CHARS = { locks: false, byteLevel: false };
const LOCKS = { locks: true, byteLevel: false };
const BYTES = { locks: true, byteLevel: true };

describe('pré-tokenização', () => {
  it('sem grampos: um único chunk, espaço vira ▁', () => {
    expect(pretokenize('ba na', CHARS)).toEqual([['b', 'a', '▁', 'n', 'a']]);
  });

  it('com grampos: o espaço gruda no começo da palavra seguinte e a pontuação fica separada', () => {
    expect(pretokenize('o gato, o pato.', LOCKS)).toEqual([
      ['o'],
      ['▁', 'g', 'a', 't', 'o'],
      [','],
      ['▁', 'o'],
      ['▁', 'p', 'a', 't', 'o'],
      ['.'],
    ]);
  });

  it('byte-level: ç vira dois blocos, a abertura ◌ e a letra; juntos formam ç', () => {
    const [chunk] = pretokenize('ç', { locks: false, byteLevel: true });
    expect(chunk).toHaveLength(2);
    expect(displayToken(chunk[0], true)).toEqual({ text: '◌', rawBytes: true });
    expect(displayToken(chunk[1], true)).toEqual({ text: 'ç', rawBytes: true });
    expect(displayToken(chunk[0] + chunk[1], true)).toEqual({ text: 'ç', rawBytes: false });
  });

  it('byte-level: a abertura é a mesma para ã, é e õ', () => {
    const first = ['ã', 'é', 'õ'].map((ch) => pretokenize(ch, { locks: false, byteLevel: true })[0][0]);
    expect(new Set(first).size).toBe(1);
    expect(displayToken(pretokenize('ã', { locks: false, byteLevel: true })[0][1], true).text).toBe('ã');
  });

  it('normaliza acentos decompostos (NFD) antes de contar bytes', () => {
    const nfd = 'ção'.normalize('NFD');
    expect(totalTokens(pretokenize(nfd, BYTES))).toBe(encodeBytes('ção').length);
  });

  it('segmentos diferentes nunca se fundem', () => {
    const chunks = pretokenizeSegments(['ab', 'ab'], CHARS);
    expect(chunks).toHaveLength(2);
    expect(countPairs(chunks).get(pairKey('b', 'a'))).toBeUndefined();
  });
});

describe('contagem e fusão', () => {
  it('conta pares sem sobreposição: aaaa → 2, aaa → 1', () => {
    expect(countPairs([['a', 'a', 'a', 'a']]).get(pairKey('a', 'a'))!.count).toBe(2);
    expect(countPairs([['a', 'a', 'a']]).get(pairKey('a', 'a'))!.count).toBe(1);
  });

  it('a contagem bate com as ocorrências que a fusão realmente usa', () => {
    const chunks = pretokenize('banana bandana aaaa', CHARS);
    for (const s of countPairs(chunks).values()) {
      expect(occurrences(chunks, s.a, s.b)).toHaveLength(s.count);
      expect(totalTokens(mergePair(chunks, s.a, s.b))).toBe(totalTokens(chunks) - s.count);
    }
  });

  it('grampos impedem pares entre palavras', () => {
    const stats = countPairs(pretokenize('a casa a cama', LOCKS));
    expect(stats.get(pairKey('a', '▁'))).toBeUndefined();
    expect(stats.get(pairKey('▁', 'c'))!.count).toBe(2);
  });

  it('melhor par: maior contagem, empate pelo que aparece primeiro', () => {
    expect(bestPair(pretokenize('banana', CHARS))).toMatchObject({ a: 'a', b: 'n', count: 2 });
    expect(bestPair(pretokenize('xyab', CHARS))).toMatchObject({ a: 'x', b: 'y' });
  });

  it('applyMerges aplica as regras na ordem aprendida', () => {
    const base = pretokenize('banana', CHARS);
    const merges = [['a', 'n'], ['b', 'an']] as const;
    expect(applyMerges(base, merges)).toEqual([['ban', 'an', 'a']]);
    // ordem invertida: 'b'+'an' ainda não existe quando é aplicada
    expect(applyMerges(base, [merges[1], merges[0]])).toEqual([['b', 'an', 'an', 'a']]);
  });

  it('treino guloso é determinístico e a curva só desce', () => {
    const chunks = pretokenize('cantando falando pensando andando', CHARS);
    const a = greedyTrain(chunks, 6);
    const b = greedyTrain(chunks, 6);
    expect(a.merges).toEqual(b.merges);
    for (let i = 1; i < a.curve.length; i++) expect(a.curve[i]).toBeLessThan(a.curve[i - 1]);
    expect(a.curve.at(-1)).toBe(totalTokens(a.chunks));
  });
});

describe('vocabulário e IDs', () => {
  it('símbolos base usam IDs 0–255 e as fusões começam em #256', () => {
    const index = buildVocabIndex([['a', 'n'], ['b', 'an']]);
    expect(tokenId('a', index, false)).toBe(97);
    expect(tokenId('▁', index, false)).toBe(32);
    expect(tokenId('ç', index, false)).toBe(231);
    expect(tokenId('an', index, false)).toBe(256);
    expect(tokenId('ban', index, false)).toBe(257);
  });

  it('byte-level: o ID base é o próprio byte', () => {
    const [c3] = encodeBytes('ç');
    expect(tokenId(c3, new Map(), true)).toBe(0xc3);
  });

  it('tier pelo número de símbolos base', () => {
    expect([tierOf('a'), tierOf('an'), tierOf('ban'), tierOf('bana'), tierOf('banana')]).toEqual([0, 1, 2, 2, 3]);
  });

  it('strawberry: quem só vê [straw][berry] responde 2', () => {
    expect(naiveLetterCount(['straw', 'berry'], 'r')).toBe(2);
    expect(trueLetterCount(['straw', 'berry'], 'r')).toBe(3);
    expect(naiveLetterCount(['straw', 'be', 'r', 'r', 'y'], 'r')).toBe(3);
  });
});

describe('estrelas', () => {
  const base = { W: 20, B: 12, compactMargin: 4, P: 8, Pstar: 8, proofSlack: 1 };
  it('não coube → 0 estrelas', () => {
    expect(score({ ...base, N: 21 }).stars).toBe(0);
  });
  it('coube, compacto e prompt surpresa → 3', () => {
    expect(score({ ...base, N: 14 })).toEqual({ stars: 3, fits: true, compact: true, third: true });
  });
  it('as estrelas são independentes depois de caber', () => {
    expect(score({ ...base, N: 19, P: 8 }).stars).toBe(2);
    expect(score({ ...base, N: 14, P: 12 }).stars).toBe(2);
  });
  it('sem prompt surpresa, a 3ª estrela exige igualar o melhor resultado', () => {
    const noProof = { ...base, P: null, Pstar: null };
    expect(score({ ...noProof, N: 12 }).third).toBe(true);
    expect(score({ ...noProof, N: 13 }).third).toBe(false);
  });
  it('a janela fica entre o melhor resultado e o início', () => {
    const W = windowFor(40, 20, 0.3);
    expect(W).toBeGreaterThan(20);
    expect(W).toBeLessThan(40);
  });
});
