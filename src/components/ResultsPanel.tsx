'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { mergePair, totalTokens } from '@/engine/bpe';
import { tierOf } from '@/engine/encoding';
import type { Chunks, DisplayRules, Pair } from '@/engine/types';
import { buildVocabIndex, tokenId } from '@/engine/vocab';
import { getSfx } from '@/game/audio/sfx';
import { formatTime } from '@/lib/progress';
import type { CompleteResult, LevelPayload } from '@/shared/api';
import { Capsule } from './Capsule';

interface Props {
  result: CompleteResult;
  level: LevelPayload;
  log: Pair[];
  reducedMotion: boolean;
  onContinue: () => void;
  onRetry: () => void;
  onOther: () => void;
  onMap: () => void;
  isLast: boolean;
}

/** Aplica as fusões do aluno no Prompt surpresa, uma por vez, como um replay. */
function ProofReplay({
  chunks,
  log,
  rules,
  reduced,
  onDone,
}: {
  chunks: Chunks;
  log: Pair[];
  rules: DisplayRules;
  reduced: boolean;
  onDone: () => void;
}) {
  const [state, setState] = useState<Chunks>(chunks);
  const [done, setDone] = useState(false);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let cur = chunks;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const finish = () => {
      const all = log.reduce((acc, [a, b]) => mergePair(acc, a, b), chunks);
      setState(all);
      setDone(true);
      doneRef.current();
    };
    if (reduced) {
      finish();
      return;
    }
    const stepOnce = () => {
      while (i < log.length) {
        const [a, b] = log[i++];
        const next = mergePair(cur, a, b);
        if (totalTokens(next) !== totalTokens(cur)) {
          cur = next;
          setState(cur);
          getSfx().step(i);
          timer = setTimeout(stepOnce, 330);
          return;
        }
      }
      setDone(true);
      doneRef.current();
    };
    timer = setTimeout(stepOnce, 450);
    const skip = () => {
      clearTimeout(timer);
      finish();
    };
    window.addEventListener('tokencrunch:skip-proof', skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('tokencrunch:skip-proof', skip);
    };
  }, [chunks, log, reduced]);

  return (
    <div
      className="proof-tokens"
      onClick={() => !done && window.dispatchEvent(new Event('tokencrunch:skip-proof'))}
      aria-live="polite"
    >
      {state.flat().map((tok, i, all) => (
        <Capsule key={`${i}-${tok}`} token={tok} rules={rules} prev={all[i - 1]} />
      ))}
    </div>
  );
}

function StrawberryReveal({ s, log }: { s: NonNullable<CompleteResult['strawberry']>; log: Pair[] }) {
  const t = useTranslations('results');
  const index = buildVocabIndex(log);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const ids = s.tokens.map((tok) => tokenId(tok, index, false));
  return (
    <div className="proof terminal">
      <div>{t('strawberryQ')}</div>
      <div className="answer">{t('strawberryA', { n: s.naive })}</div>
      <div>{t('strawberrySees', { ids: ids.join(' ') })}</div>
      <div className="proof-tokens" style={{ marginTop: 6 }}>
        {s.tokens.map((tok, i) => (
          <button
            key={i}
            type="button"
            className={`cap t${tierOf(tok)}`}
            onClick={() => setOpen((o) => new Set(o).add(i))}
            aria-label={open.has(i) ? tok : String(ids[i])}
          >
            {open.has(i) ? tok : ids[i]}
          </button>
        ))}
      </div>
      <div style={{ color: 'var(--dim)', fontSize: 11 }}>{t('strawberryOpen')}</div>
      <div className={s.naive === s.actual ? 'verdict right' : 'verdict'}>
        {s.naive === s.actual ? t('strawberryRight') : t('strawberryWrong', { n: s.actual })}
      </div>
    </div>
  );
}

export function ResultsPanel(p: Props) {
  const t = useTranslations('results');
  const locale = useLocale();
  const { result, level } = p;
  const hasProof = Boolean(result.proof);
  const [proofDone, setProofDone] = useState(!hasProof);
  const [shown, setShown] = useState(0);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!proofDone) return;
    const sfx = getSfx();
    if (result.stars === 0) {
      sfx.fail();
      // sem estrelas para animar: mostra tudo de uma vez
      const id = setTimeout(() => setShown(3), 0);
      return () => clearTimeout(id);
    }
    const flags = [result.fits, result.compact, result.third];
    const timers = flags.map((on, i) =>
      setTimeout(
        () => {
          setShown(i + 1);
          if (on) sfx.star(i);
        },
        p.reducedMotion ? 0 : 250 + i * 320,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [proofDone, result, p.reducedMotion]);

  useEffect(() => {
    if (shown >= 3) primary.current?.focus();
  }, [shown]);

  const labels = [result.fits ? t('fit') : t('fitMiss'), t('compact'), hasProof ? t('proof') : t('perfect')];
  const flags = [result.fits, result.compact, result.third];
  const record = result.newRecord
    ? t('newRecord')
    : result.previousBestMs !== null
      ? `${t('record')} ${formatTime(result.previousBestMs)}`
      : t('noRecord');

  return (
    <div className="overlay">
      <section className="panel" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <div className="kicker">{t('level', { n: level.id })}</div>
        <h2 id="result-title">{level.variant.title}</h2>

        {result.proof && (
          <div className="proof">
            <div className="proof-title">{t('proofTitle')}</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>{t('proofIntro')}</div>
            <ProofReplay
              chunks={result.proof.chunks}
              log={p.log}
              rules={level.rules}
              reduced={p.reducedMotion}
              onDone={() => setProofDone(true)}
            />
            <div className="proof-count">
              {proofDone ? t('proofResult', { p: result.proof.P, ref: result.proof.Pstar }) : t('proofSkip')}
            </div>
          </div>
        )}

        {proofDone && result.strawberry && <StrawberryReveal s={result.strawberry} log={p.log} />}

        {proofDone && result.compare && (
          <div className="proof">
            <div className="proof-title">{t('compareTitle')}</div>
            <div className="compare">
              {/* a língua nativa vem primeiro; a estrangeira (a cara no boss) fica em vermelho */}
              {(locale.startsWith('pt') ? (['pt', 'en'] as const) : (['en', 'pt'] as const)).map((k, i) => {
                const max = Math.max(result.compare!.pt.tokens, result.compare!.en.tokens);
                return (
                  <div key={k} className="compare-row">
                    <span>{k === 'pt' ? t('comparePt') : t('compareEn')}</span>
                    <div className={`compare-bar${i ? ' foreign' : ''}`} style={{ width: `${(result.compare![k].tokens / max) * 100}%` }} />
                    <b>{result.compare![k].tokens}</b>
                    <span className="compare-text">{result.compare![k].text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="result-stars" aria-label={`${result.stars}/3`}>
          {labels.map((label, i) => (
            <div key={i} className={`result-star${shown > i ? ' shown' : ''}${flags[i] ? ' on' : ''}`}>
              <span className="glyph" aria-hidden="true">
                ★
              </span>
              {label}
            </div>
          ))}
        </div>
        <div className="scoreboard">
          <div className="stat"><b className={result.fits ? 'ok' : 'over'}>{result.N}</b><span>{t('statTokens')}</span></div>
          <div className="stat"><b>{result.W}</b><span>{t('statWindow')}</span></div>
          <div className="stat"><b>{result.B}</b><span>{t('statBest')}</span></div>
        </div>
        <div className="time-row">
          <span>{t('time')}</span> <b>{formatTime(result.timeMs)}</b>
          {result.fits && <span className={result.newRecord ? 'record' : ''}> · {record}</span>}
        </div>
        {!result.fits && <p className="result-hint">{t('failHint')}</p>}

        <div className="panel-actions" style={{ visibility: shown >= 3 ? 'visible' : 'hidden' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={p.onMap}>
            {t('map')}
          </button>
          <button type="button" className="btn btn-sm" onClick={p.onOther}>
            {t('other')}
          </button>
          {result.fits ? (
            <>
              <button type="button" className="btn btn-sm" onClick={p.onRetry}>
                {t('retry')}
              </button>
              <button ref={primary} type="button" className="btn btn-primary" onClick={p.onContinue}>
                {p.isLast ? t('finish') : level.card ? t('card') : t('next')}
              </button>
            </>
          ) : (
            <button ref={primary} type="button" className="btn btn-primary" onClick={p.onRetry}>
              {t('retry')}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
