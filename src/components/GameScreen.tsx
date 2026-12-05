'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { totalTokens } from '@/engine/bpe';
import type { Pair } from '@/engine/types';
import { getSfx } from '@/game/audio/sfx';
import { GameCanvas } from '@/game/GameCanvas';
import type { GameScene, SceneEvents, TermEvent } from '@/game/scene/GameScene';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiError, fetchLevel, submitLevel } from '@/lib/api';
import {
  getSaveToken,
  markCardSeen,
  readTour,
  rememberTitle,
  setSaveToken,
  writeTour,
  type SeenCard,
} from '@/lib/progress';
import { useSettings } from '@/lib/settings';
import { actOf, BOSS_LEVEL, ROMAN, TOTAL_LEVELS, type CompleteResult, type LevelResponse } from '@/shared/api';
import { CardOverlay } from './CardOverlay';
import { MiniDemo } from './MiniDemo';
import { ResultsPanel } from './ResultsPanel';
import { Spotlight, type Rect, type SpotStep } from './Spotlight';

type Phase = 'intro' | 'loading' | 'playing' | 'submitting' | 'results' | 'card' | 'locked' | 'error';
type Tone = '' | 'warn' | 'ok' | 'gold';

/**
 * Tour contextual da fase 1:
 * - intro: tabuleiro → mensagens → jogada guiada (só o par indicado responde);
 * - after: logo depois da 1ª fusão, janela → tokens/custo → slots;
 * - pulse: na primeira vez que o Pulso Térmico acende;
 * - replay: botão "?" a qualquer momento.
 */
type TourPhase = 'intro' | 'after' | 'pulse' | 'replay';
type StepKey = 'board' | 'term' | 'guide' | 'window' | 'cost' | 'slots' | 'proof' | 'pulse';
interface TourPos {
  phase: TourPhase;
  i: number;
}
const SEQ: Record<TourPhase, StepKey[]> = {
  intro: ['board', 'term', 'guide'],
  after: ['window', 'cost', 'slots', 'proof'],
  pulse: ['pulse'],
  replay: ['board', 'term', 'window', 'cost', 'slots', 'proof', 'pulse'],
};

const STUCK_MS = 20_000;


/** Alvos do tour: áreas do canvas (pela cena) ou elementos do HUD (pelo id). */
const DOM_TARGET: Partial<Record<StepKey, string>> = {
  term: 'hud-term',
  cost: 'hud-tokens',
  slots: 'hud-slots',
  proof: 'hud-proof',
  pulse: 'btn-pulse',
};
const SCENE_TARGET: Partial<Record<StepKey, 'board' | 'chamber' | 'guide'>> = { board: 'board', guide: 'guide', window: 'chamber' };

export function GameScreen({ level }: { level: number }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { reducedMotion } = useSettings();

  const [phase, setPhase] = useState<Phase>('intro');
  const [data, setData] = useState<LevelResponse | null>(null);
  const [hud, setHud] = useState({ N: 0, used: 0, fits: false, longest: '' });
  const [term, setTerm] = useState<{ text: string; tone: Tone }>({ text: '', tone: '' });
  const [live, setLive] = useState('');
  const [offline, setOffline] = useState(0);
  const [pulseReady, setPulseReady] = useState(false);
  const [result, setResult] = useState<CompleteResult | null>(null);
  const [submittedLog, setSubmittedLog] = useState<Pair[]>([]);
  const [rejected, setRejected] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [tour, setTour] = useState<TourPos | null>(null);

  const sceneRef = useRef<GameScene | null>(null);
  const tourRef = useRef<TourPos | null>(null);
  const openTour = useCallback((v: TourPos | null) => {
    tourRef.current = v;
    setTour(v);
  }, []);
  const lastActivity = useRef(0);
  const weakCount = useRef(0);
  const pulseOnStart = useRef(false);
  const submitted = useRef(false);
  const hudRef = useRef(hud);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCoarse(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  }, []);

  const say = useCallback((text: string, tone: Tone = '', announce = true) => {
    setTerm({ text, tone });
    if (announce) setLive(text);
  }, []);

  const statusLine = useCallback(
    (N: number, W: number) => (N <= W ? say(t('term.fits'), 'ok') : say(t('term.overflow', { n: N - W }), 'warn', false)),
    [say, t],
  );

  // ---------------------------------------------------------------- início

  const start = useCallback(
    async (opts: { variant?: string; exclude?: string } = {}) => {
      getSfx().unlock();
      setPhase('loading');
      setRejected(false);
      try {
        const res = await fetchLevel({ locale, id: level, save: getSaveToken(locale), ...opts }, (n) => setOffline(n));
        setOffline(0);
        rememberTitle(locale, res.level.variant.id, res.level.variant.title, level);
        const N = totalTokens(res.level.chunks);
        hudRef.current = { N, used: 0, fits: N <= res.level.window, longest: '' };
        setHud(hudRef.current);
        setResult(null);
        setSubmittedLog([]);
        submitted.current = false;
        weakCount.current = 0;
        lastActivity.current = Date.now();
        setPulseReady(pulseOnStart.current);
        setData(res);
        setPhase('playing');
        const ts = readTour();
        openTour(level === 1 && !ts.done && !ts.skipped ? { phase: 'intro', i: 0 } : null);
        if (res.level.frozen) say(t('term.frozen', { n: res.level.frozen.length }), 'gold');
        else say(t('term.ready'));
      } catch (e) {
        setOffline(0);
        setPhase(e instanceof ApiError && e.status === 403 ? 'locked' : 'error');
      }
    },
    [level, locale, openTour, say, t],
  );

  /** Pulso Térmico liberado; na primeira vez, o tour mostra o balão dele. */
  const armPulse = useCallback(() => {
    setPulseReady(true);
    say(t('term.pulseReady'), 'gold');
    const ts = readTour();
    if (!tourRef.current && ts.done && !ts.skipped && !ts.pulseSeen) openTour({ phase: 'pulse', i: 0 });
  }, [openTour, say, t]);

  // ---------------------------------------------------------------- envio

  const submit = useCallback(async () => {
    if (submitted.current || !data) return;
    const scene = sceneRef.current;
    const log = scene?.getLog() ?? [];
    submitted.current = true;
    scene?.lock();
    setSubmittedLog(log);
    setPhase('submitting');
    say(t('term.sending'));
    try {
      const res = await submitLevel({ session: data.session, save: getSaveToken(locale), log }, (n) => setOffline(n));
      setOffline(0);
      setSaveToken(locale, res.save);
      pulseOnStart.current = res.result.stars === 0;
      setResult(res.result);
      if (res.result.fits) await scene?.revealIds();
      setPhase('results');
    } catch {
      setOffline(0);
      setRejected(true);
      say(t('term.rejected'), 'warn');
      setPhase('error');
    }
  }, [data, locale, say, t]);

  // ---------------------------------------------------------------- eventos da cena

  const describe = useCallback(
    (e: TermEvent) => {
      const h = hudRef.current;
      switch (e.code) {
        case 'pair':
          return say(e.n ? t('term.pair', { a: e.a, b: e.b, n: e.n }) : t('term.pairNone', { a: e.a, b: e.b }));
        case 'pairLocked':
          return say(t('term.pairLocked'), 'warn');
        case 'noSlots':
          return say(t('term.noSlots'), 'warn');
        case 'merged':
          return say(
            e.weak ? t('term.weak', { n: e.n }) : t('term.merged', { id: e.id, token: e.token, n: e.n }),
            e.weak ? '' : 'gold',
          );
        case 'followGuide':
          return say(t('term.followGuide'), 'gold');
        case 'clear':
          if (data) statusLine(h.N, data.level.window);
      }
    },
    [data, say, statusLine, t],
  );

  const events: SceneEvents = useMemo(
    () => ({
      onChange: (s) => {
        const wasFit = hudRef.current.fits;
        hudRef.current = { N: s.N, used: s.used, fits: s.fits, longest: s.longest };
        setHud(hudRef.current);
        if (s.fits && !wasFit && s.used > 0) setTimeout(() => say(t('term.fits'), 'ok'), 900);
      },
      onTerm: describe,
      onMerge: (weak) => {
        lastActivity.current = Date.now();
        // fim da jogada guiada: os balões seguintes esperam o Crush terminar
        if (tourRef.current?.phase === 'intro') {
          openTour(null);
          setTimeout(() => {
            if (!submitted.current) openTour({ phase: 'after', i: 0 });
          }, 1100);
          return;
        }
        if (weak) {
          weakCount.current++;
          if (weakCount.current >= 2 && !pulseReady) armPulse();
        }
      },
      onSlotsExhausted: () => void submit(),
    }),
    [armPulse, describe, openTour, pulseReady, say, submit, t],
  );

  // Pulso Térmico aparece para quem travou: 20 s sem fundir nada (o tempo do tour não conta).
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => {
      if (tourRef.current) {
        lastActivity.current = Date.now();
        return;
      }
      if (!pulseReady && Date.now() - lastActivity.current > STUCK_MS) armPulse();
    }, 1000);
    return () => clearInterval(id);
  }, [phase, pulseReady, armPulse]);

  // Jogada guiada: liga o modo guiado uma única vez, assim que a cena existir
  // (a cena ignora pedidos depois da fusão guiada — ver GameScene.setGuide).
  const guideActive = tour?.phase === 'intro' && SEQ.intro[tour.i] === 'guide';
  useEffect(() => {
    if (!guideActive) return;
    const id = setInterval(() => {
      const s = sceneRef.current;
      const cur = tourRef.current;
      if (!s || cur?.phase !== 'intro' || SEQ.intro[cur.i] !== 'guide') return;
      s.setGuide(true);
      clearInterval(id);
    }, 100);
    return () => clearInterval(id);
  }, [guideActive]);

  const tourNext = useCallback(() => {
    const cur = tourRef.current;
    if (!cur) return;
    const seq = SEQ[cur.phase];
    // pula passos sem alvo nesta fase (o boss não tem Prompt surpresa)
    let nextI = cur.i + 1;
    while (nextI < seq.length && seq[nextI] === 'proof' && !document.getElementById('hud-proof')) nextI++;
    if (nextI < seq.length) {
      if (seq[nextI] === 'guide') say(t('term.tutorial'), 'gold');
      openTour({ ...cur, i: nextI });
      return;
    }
    if (cur.phase === 'after') writeTour({ done: true });
    if (cur.phase === 'pulse') writeTour({ pulseSeen: true });
    lastActivity.current = Date.now();
    openTour(null);
  }, [openTour, say, t]);

  const tourSkip = useCallback(() => {
    const cur = tourRef.current;
    if (!cur) return;
    sceneRef.current?.setGuide(false);
    if (cur.phase !== 'replay') writeTour({ done: true, skipped: true, pulseSeen: true });
    lastActivity.current = Date.now();
    openTour(null);
    say(t('term.ready'));
  }, [openTour, say, t]);

  const pulse = useCallback(() => {
    if (!pulseReady || !sceneRef.current) return;
    sceneRef.current.heatPulse();
    setPulseReady(false);
    weakCount.current = 0;
    lastActivity.current = Date.now();
    say(t('term.pulse'), 'gold');
  }, [pulseReady, say, t]);

  const onKey = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const s = sceneRef.current;
      if (!s || phase !== 'playing') return;
      // durante um balão explicativo o tabuleiro não responde (na jogada guiada, sim)
      const cur = tourRef.current;
      if (cur && SEQ[cur.phase][cur.i] !== 'guide') return;
      const dirs: Record<string, 'left' | 'right' | 'up' | 'down'> = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
      };
      if (dirs[e.key]) {
        e.preventDefault();
        s.moveSelection(dirs[e.key]);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        s.crushSelected();
      } else if (e.key === 'h' || e.key === 'H') pulse();
    },
    [phase, pulse],
  );

  // ---------------------------------------------------------------- navegação depois do resultado

  const card: SeenCard | null = useMemo(() => {
    if (!data?.level.card) return null;
    return {
      id: data.level.card,
      example: hud.longest || undefined,
      pt: result?.compare?.pt.tokens,
      en: result?.compare?.en.tokens,
    };
  }, [data, result, hud.longest]);

  const goNext = useCallback(() => {
    if (level >= TOTAL_LEVELS) router.push('/play');
    else router.push({ pathname: '/play/[level]', params: { level: String(level + 1) } });
  }, [level, router]);

  const afterResults = useCallback(() => {
    if (card) {
      markCardSeen(locale, card);
      setPhase('card');
    } else goNext();
  }, [card, goNext, locale]);

  const labels = useMemo(
    () => ({ limit: t('hud.limit'), truncated: t('hud.truncated'), tube: t('hud.tube'), crunch: t('hud.crunch') }),
    [t],
  );

  const level_ = data?.level;
  const tubeLabels = level_?.frozen ? { ...labels, tube: t('hud.tubeFrozen', { n: level_.frozen.length }) } : labels;
  const W = level_?.window ?? 0;
  const N0 = level_ ? totalTokens(level_.chunks) : 1;
  const over = hud.N > W;
  const saved = N0 - hud.N;

  const steps = useMemo((): Record<StepKey, SpotStep> => {
    return {
      board: { key: 'board', title: t('tour.board.title'), game: t('tour.board.game'), real: t('tour.board.real') },
      term: { key: 'term', title: t('tour.term.title'), game: t('tour.term.game') },
      guide: {
        key: 'guide',
        title: t('tour.guide.title'),
        game: coarse ? t('tour.guide.gameTouch') : t('tour.guide.gameMouse'),
        real: t('tour.guide.real'),
        guided: true,
      },
      window: {
        key: 'window',
        title: t('tour.window.title'),
        game: `${tour?.phase === 'after' && saved > 0 ? `${t('tour.saved', { n: saved })} ` : ''}${t('tour.window.game')}`,
        real: t('tour.window.real'),
      },
      cost: { key: 'cost', title: t('tour.cost.title'), game: t('tour.cost.game'), real: t('tour.cost.real') },
      slots: {
        key: 'slots',
        title: t('tour.slots.title'),
        game: t('tour.slots.game', { n: level_?.slots ?? 0 }),
        real: t('tour.slots.real'),
      },
      proof: { key: 'proof', title: t('tour.proof.title'), game: t('tour.proof.game'), real: t('tour.proof.real') },
      pulse: { key: 'pulse', title: t('tour.pulse.title'), game: t('tour.pulse.game') },
    };
  }, [t, coarse, tour?.phase, saved, level_?.slots]);

  const getRect = useCallback((key: string): Rect | null => {
    const what = SCENE_TARGET[key as StepKey];
    if (what) return sceneRef.current?.rectOf(what) ?? null;
    const id = DOM_TARGET[key as StepKey];
    const r = id ? document.getElementById(id)?.getBoundingClientRect() : undefined;
    return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
  }, []);

  const tourLabels = useMemo(
    () => ({ next: t('tour.next'), done: t('tour.done'), skip: t('tour.skip'), inGame: t('tour.inGame'), inLife: t('tour.inLife') }),
    [t],
  );
  // numeração única para o tour da fase 1 (intro + after = 6 passos)
  const tourIndex = tour ? (tour.phase === 'after' ? SEQ.intro.length + tour.i : tour.i) : 0;
  const tourTotal = tour ? (tour.phase === 'intro' || tour.phase === 'after' ? SEQ.intro.length + SEQ.after.length : SEQ[tour.phase].length) : 0;

  return (
    <main className="game">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {live}
      </div>

      <header className="hud">
        <div className="hud-top">
          <Link className="btn btn-ghost btn-sm" href="/play" aria-label={t('common.map')}>
            ← {t('common.map')}
          </Link>
          <div className="hud-title">
            {t('common.level', { n: level })}
            {level_ && <span> · {level_.variant.title}</span>}
          </div>
          {level_ && phase === 'playing' && (
            <button
              type="button"
              className="btn btn-ghost btn-sm help-btn"
              aria-label={t('common.help')}
              title={t('common.help')}
              onClick={() => openTour({ phase: 'replay', i: 0 })}
            >
              ?
            </button>
          )}
        </div>
        {level_ && (
          <>
            <div className="hud-meters">
              <div id="hud-tokens">
                <div className="meter-label">
                  <span>
                    {t('hud.tokens')} <b className={over ? 'over' : 'ok'}>{hud.N}</b> · {t('hud.window')} <b>{W}</b>
                  </span>
                  <span>{t('hud.cost')}</span>
                </div>
                <div className="bar" role="meter" aria-valuemin={0} aria-valuemax={N0} aria-valuenow={hud.N} aria-label={t('hud.tokens')}>
                  <div className={`bar-fill${over ? '' : ' ok'}`} style={{ width: `${Math.min(100, (hud.N / N0) * 100)}%` }} />
                  <div className="bar-mark" style={{ left: `${(W / N0) * 100}%` }} />
                </div>
              </div>
              <div id="hud-slots">
                <div className="meter-label">
                  <span>{t('hud.vocab')}</span>
                  <b>{t('hud.slots', { used: hud.used, total: level_.slots })}</b>
                </div>
                <div className="slots" aria-hidden="true">
                  {Array.from({ length: level_.slots }, (_, i) => (
                    <span key={i} className={i < hud.used ? 'slot used' : 'slot'} />
                  ))}
                </div>
              </div>
            </div>
            <div className="term-row">
              <div id="hud-term" className={`term ${term.tone}`}>
                {term.text}
              </div>
              {level_.proofHint && (
                <div id="hud-proof" className="proof-chip" title={level_.proofHint}>
                  ★ {t('hud.proof')} · {level_.proofHint}
                </div>
              )}
            </div>
          </>
        )}
      </header>

      {level_ && (phase === 'playing' || phase === 'submitting' || phase === 'results' || phase === 'card' || rejected) ? (
        <GameCanvas
          level={level_}
          reducedMotion={reducedMotion}
          labels={tubeLabels}
          ariaLabel={t('hud.board', { n: hud.N, w: W })}
          events={events}
          sceneRef={sceneRef}
          onKey={onKey}
        />
      ) : (
        <div className="board" />
      )}

      {level_ && (
        <footer className="actions">
          <button
            id="btn-pulse"
            type="button"
            className={`btn btn-sm${pulseReady ? ' pulse-ready' : ''}`}
            disabled={!pulseReady || phase !== 'playing'}
            onClick={pulse}
          >
            {t('hud.pulse')}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            disabled={phase !== 'playing' || hud.used === 0}
            onClick={() => {
              sceneRef.current?.reset();
              say(t('term.ready'));
            }}
          >
            {t('hud.restart')}
          </button>
          <span className="spacer" />
          <button type="button" className="btn btn-primary" disabled={!hud.fits || phase !== 'playing'} onClick={() => void submit()}>
            {t('hud.send')} ▶
          </button>
        </footer>
      )}

      {(phase === 'intro' || phase === 'loading' || phase === 'locked' || phase === 'error') && (
        <div className="overlay intro">
          <section className="panel" role="dialog" aria-modal="true" aria-labelledby="intro-title">
            <div className="kicker">
              {t('common.act', { n: ROMAN[actOf(level)] })} · {t(`map.acts.${actOf(level)}`)}
            </div>
            <h2 id="intro-title">{t('common.level', { n: level })}</h2>
            {phase === 'locked' ? (
              <p>{t('intro.locked')}</p>
            ) : phase === 'error' ? (
              <p className="term warn">{rejected ? t('term.rejected') : t('intro.error')}</p>
            ) : (
              <>
                {level === 1 ? (
                  <>
                    <div className="kicker" style={{ color: 'var(--amber-2)' }}>
                      {t('intro.missionTitle')}
                    </div>
                    <p className="intro-mission">{t('intro.mission')}</p>
                    <MiniDemo reduced={reducedMotion} />
                  </>
                ) : (
                  <p className="intro-hint">{t(`levels.${level}`)}</p>
                )}
                {level !== BOSS_LEVEL && <p className="intro-proof">★ {t('intro.proofNote')}</p>}
                <p className="intro-controls">
                  {coarse ? t('intro.controlsTouch') : t('intro.controlsMouse')}
                  <br />
                  {t('intro.controlsKeys')}
                </p>
              </>
            )}
            <div className="panel-actions" style={{ justifyContent: 'center' }}>
              {phase === 'locked' || phase === 'error' ? (
                <>
                  <Link className="btn" href="/play">
                    {t('common.map')}
                  </Link>
                  {phase === 'error' && (
                    <button type="button" className="btn btn-primary" onClick={() => void start()}>
                      {t('results.retry')}
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  disabled={phase === 'loading'}
                  onClick={() => void start()}
                  autoFocus
                >
                  {phase === 'loading' ? t('intro.loading') : t('intro.start')}
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {phase === 'results' && result && level_ && (
        <ResultsPanel
          result={result}
          level={level_}
          log={submittedLog}
          reducedMotion={reducedMotion}
          isLast={level >= TOTAL_LEVELS}
          onContinue={afterResults}
          onRetry={() => void start({ variant: level_.variant.id })}
          onOther={() => void start({ exclude: level_.variant.id })}
          onMap={() => router.push('/play')}
        />
      )}

      {phase === 'card' && card && <CardOverlay card={card} onClose={goNext} closeLabel={t('common.continue')} countdown />}

      {phase === 'playing' && tour && (
        <Spotlight
          step={steps[SEQ[tour.phase][tour.i]]}
          getRect={getRect}
          index={tourIndex}
          total={tourTotal}
          isLast={tour.i === SEQ[tour.phase].length - 1}
          onNext={tourNext}
          onSkip={tourSkip}
          labels={tourLabels}
        />
      )}

      {offline > 0 && (
        <div className="offline" role="status">
          {t('term.offline', { n: offline })}
        </div>
      )}
    </main>
  );
}
