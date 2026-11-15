import { describe, expect, it } from 'vitest';
import { bestPair, greedyTrain, mergePair } from '@/engine/bpe';
import type { Pair } from '@/engine/types';
import { peekToken, type SavePayload } from '@/shared/api';
import { CONTENT } from './content';
import { checkVariant } from './content/checks';
import { sign, verify } from './crypto';
import { completeLevel, emptySave, startLevel, type SessionPayload } from './game';
import { computeVariant, getLevel } from './levels';

const L = 'pt-BR';

function start(lvl: number, save: string | null = null, variant?: string) {
  const r = startLevel({ locale: L, lvl, save, variant, random: () => 0 });
  if (!r.ok) throw new Error(r.error);
  return r.response;
}

function saveWith(stars: number[]): string {
  return sign({ ...emptySave(L), stars });
}

describe('assinatura HMAC', () => {
  it('aceita o que assinou e rejeita qualquer alteração', () => {
    const token = sign({ t: 'save', a: 1 });
    expect(verify(token)).toEqual({ t: 'save', a: 1 });
    const [body, sig] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ t: 'save', a: 2 })).toString('base64url');
    expect(verify(`${forged}.${sig}`)).toBeNull();
    expect(verify(`${body}.${sig.slice(0, -2)}AA`)).toBeNull();
    expect(verify('lixo')).toBeNull();
    expect(verify(42)).toBeNull();
  });

  it('o cliente consegue ler o save sem verificar', () => {
    const token = saveWith([3, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(peekToken<SavePayload>(token)?.stars[0]).toBe(3);
  });
});

describe('desbloqueio das fases', () => {
  it('a fase 1 está sempre aberta; a 2 exige ★ na 1', () => {
    expect(startLevel({ locale: L, lvl: 1, save: null }).ok).toBe(true);
    expect(startLevel({ locale: L, lvl: 2, save: null })).toMatchObject({ ok: false, status: 403 });
    expect(startLevel({ locale: L, lvl: 2, save: saveWith([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]) }).ok).toBe(true);
  });

  it('um save forjado não desbloqueia nada', () => {
    const fake = Buffer.from(JSON.stringify({ ...emptySave(L), stars: Array(10).fill(3) })).toString('base64url');
    expect(startLevel({ locale: L, lvl: 5, save: `${fake}.assinatura` })).toMatchObject({ ok: false, status: 403 });
  });

  it('fase ou idioma inexistente', () => {
    expect(startLevel({ locale: L, lvl: 11, save: null })).toMatchObject({ ok: false, status: 404 });
    expect(startLevel({ locale: 'xx', lvl: 1, save: null })).toMatchObject({ ok: false, status: 404 });
  });

  it('não envia a frase-prova antes do envio', () => {
    const r = start(1);
    expect(JSON.stringify(r)).not.toContain('bacana');
    expect(r.level.hasProof).toBe(true);
  });

  it('"Outro texto" evita a variante anterior', () => {
    const r = startLevel({ locale: L, lvl: 1, save: null, exclude: 'f1-banana-bandana', random: () => 0 });
    expect(r.ok && r.response.level.variant.id).toBe('f1-panela-janela');
  });
});

describe('replay autoritativo', () => {
  const greedyLog = (lvl: number, variant: string): Pair[] => {
    const level = getLevel(L, lvl)!;
    const c = computeVariant(L, level, level.variants.find((v) => v.id === variant)!);
    return greedyTrain(c.initial, level.slots).merges;
  };

  it('jogar como o BPE guloso dá 3 estrelas e grava o recorde', () => {
    const { session } = start(1, null, 'f1-banana-bandana');
    const r = completeLevel({ session, save: null, log: greedyLog(1, 'f1-banana-bandana') });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.result.stars).toBe(3);
    expect(r.result.proof?.text).toBe('bacana banana');
    const save = verify<SavePayload>(r.save)!;
    expect(save.stars[0]).toBe(3);
    expect(save.best['f1-banana-bandana']).toBe(r.result.timeMs);
  });

  it('rejeita par que não existe no texto', () => {
    const { session } = start(1);
    expect(completeLevel({ session, save: null, log: [['x', 'y']] })).toMatchObject({ ok: false, error: 'invalid_log' });
  });

  it('rejeita par que cruza um grampo (fronteira de palavra)', () => {
    const { session } = start(3, saveWith([1, 1, 0, 0, 0, 0, 0, 0, 0, 0]), 'f3-gato-pato-rato');
    // "o gato": 'o' e '▁' estão em chunks diferentes
    expect(completeLevel({ session, save: null, log: [['o', '▁']] })).toMatchObject({ ok: false, error: 'invalid_log' });
  });

  it('rejeita mais fusões que os slots', () => {
    const { session, level } = start(1);
    let chunks = level.chunks;
    const log: Pair[] = [];
    for (let i = 0; i <= level.slots; i++) {
      const p = bestPair(chunks)!;
      log.push([p.a, p.b]);
      chunks = mergePair(chunks, p.a, p.b);
    }
    expect(completeLevel({ session, save: null, log })).toMatchObject({ ok: false, error: 'invalid_log' });
  });

  it('rejeita sessão adulterada ou expirada', () => {
    const { session } = start(1);
    const payload = verify<SessionPayload>(session)!;
    const tampered = sign({ ...payload, lvl: 9 }).replace(/\..*/, `.${session.split('.')[1]}`);
    expect(completeLevel({ session: tampered, save: null, log: [] })).toMatchObject({ ok: false, error: 'invalid_session' });
    expect(completeLevel({ session, save: null, log: [], now: payload.exp + 1 })).toMatchObject({
      ok: false,
      error: 'invalid_session',
    });
  });

  it('não coube → 0 estrelas e o save não piora', () => {
    const { session } = start(1);
    const r = completeLevel({ session, save: saveWith([2, 0, 0, 0, 0, 0, 0, 0, 0, 0]), log: [] });
    expect(r.ok && r.result.stars).toBe(0);
    expect(r.ok && verify<SavePayload>(r.save)!.stars[0]).toBe(2);
  });

  it('o recorde só melhora', () => {
    const log = greedyLog(1, 'f1-banana-bandana');
    const { session } = start(1, null, 'f1-banana-bandana');
    const iat = verify<SessionPayload>(session)!.iat;
    const first = completeLevel({ session, save: null, log, now: iat + 50_000 });
    if (!first.ok) throw new Error('falhou');
    const slower = completeLevel({ session, save: first.save, log, now: iat + 90_000 });
    if (!slower.ok) throw new Error('falhou');
    expect(slower.result.newRecord).toBe(false);
    expect(slower.result.previousBestMs).toBe(50_000);
    expect(verify<SavePayload>(slower.save)!.best['f1-banana-bandana']).toBe(50_000);
  });

  it('strawberry: com o vocabulário de referência o modelo responde 2', () => {
    const save = saveWith([1, 1, 1, 1, 1, 1, 0, 0, 0, 0]);
    const { session } = start(7, save, 'f7-morango');
    const r = completeLevel({ session, save, log: greedyLog(7, 'f7-morango') });
    expect(r.ok && r.result.strawberry).toMatchObject({ naive: 2, actual: 3 });
  });

  it('boss: o vocabulário português congelado vem junto e o inglês custa mais', () => {
    const save = saveWith([1, 1, 1, 1, 1, 1, 1, 1, 1, 0]);
    const { session, level } = start(10, save);
    expect(level.frozen?.length).toBe(1500);
    const r = completeLevel({ session, save, log: [] });
    expect(r.ok && r.result.compare!.en.tokens).toBeGreaterThan(r.ok ? r.result.compare!.pt.tokens : 0);
  });
});

describe('conteúdo', () => {
  for (const [locale, levels] of Object.entries(CONTENT)) {
    it(`${locale}: 10 fases, ids e títulos únicos`, () => {
      expect(levels.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      const variants = levels.flatMap((l) => l.variants);
      expect(new Set(variants.map((v) => v.id)).size).toBe(variants.length);
      expect(new Set(variants.map((v) => v.title)).size).toBe(variants.length);
    });
    for (const level of levels) {
      for (const variant of level.variants) {
        it(`${locale} · fase ${level.id} · ${variant.title}: calibrada`, () => {
          expect(checkVariant(computeVariant(locale, level, variant))).toEqual([]);
        });
      }
    }
  }
});
