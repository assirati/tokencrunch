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
import { getSaveToken, markCardSeen, rememberTitle, setSaveToken, type SeenCard } from '@/lib/progress';
import { useSettings } from '@/lib/settings';
import { TOTAL_LEVELS, type CompleteResult, type LevelResponse } from '@/shared/api';
import { CardOverlay } from './CardOverlay';
import { ResultsPanel } from './ResultsPanel';

type Phase = 'intro' | 'loading' | 'playing' | 'submitting' | 'results' | 'card' | 'locked' | 'error';
type Tone = '' | 'warn' | 'ok' | 'gold';

const STUCK_MS = 20_000;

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

  const sceneRef = useRef<GameScene | null>(null);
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
        const res = await fetchLevel({ locale, id: level, save: getSaveToken(), ...opts }, (n) => setOffline(n));
        setOffline(0);
        rememberTitle(res.level.variant.id, res.level.variant.title, level);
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
        if (res.level.frozen) say(t('term.frozen', { n: res.level.frozen.length }), 'gold');
        else if (level === 1) say(t('term.tutorial'), 'gold');
        else say(t('term.ready'));
      } catch (e) {
        setOffline(0);
        setPhase(e instanceof ApiError && e.status === 403 ? 'locked' : 'error');
      }
    },
    [level, locale, say, t],
  );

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
      const res = await submitLevel({ session: data.session, save: getSaveToken(), log }, (n) => setOffline(n));
      setOffline(0);
      setSaveToken(res.save);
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
  }, [data, say, t]);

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
        if (weak) {
          weakCount.current++;
          if (weakCount.current >= 2) setPulseReady(true);
        }
      },
      onSlotsExhausted: () => void submit(),
    }),
    [describe, say, submit, t],
  );

  // Pulso Térmico aparece para quem travou: 20 s sem fundir nada.
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => {
      if (!pulseReady && Date.now() - lastActivity.current > STUCK_MS) {
        setPulseReady(true);
        say(t('term.pulseReady'), 'gold');
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, pulseReady, say, t]);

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
      markCardSeen(card);
      setPhase('card');
    } else goNext();
  }, [card, goNext]);

  const labels = useMemo(
    () => ({ limit: t('hud.limit'), truncated: t('hud.truncated'), tube: t('hud.tube'), crunch: t('hud.crunch') }),
    [t],
  );

  const level_ = data?.level;
  const tubeLabels = level_?.frozen ? { ...labels, tube: t('hud.tubeFrozen', { n: level_.frozen.length }) } : labels;
  const W = level_?.window ?? 0;
  const N0 = level_ ? totalTokens(level_.chunks) : 1;
  const over = hud.N > W;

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
        </div>
        {level_ && (
          <>
            <div className="hud-meters">
              <div>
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
              <div>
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
            <div className={`term ${term.tone}`}>{term.text}</div>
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
              {t('common.act', { n: level <= 3 ? 'I' : level <= 7 ? 'II' : 'III' })} ·{' '}
              {t(`map.acts.${level <= 3 ? 1 : level <= 7 ? 2 : 3}`)}
            </div>
            <h2 id="intro-title">{t('common.level', { n: level })}</h2>
            {phase === 'locked' ? (
              <p>{t('intro.locked')}</p>
            ) : phase === 'error' ? (
              <p className="term warn">{rejected ? t('term.rejected') : t('intro.error')}</p>
            ) : (
              <>
                <p className="intro-hint">{t(`levels.${level}`)}</p>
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

      {phase === 'card' && card && <CardOverlay card={card} onClose={goNext} closeLabel={t('common.continue')} />}

      {offline > 0 && (
        <div className="offline" role="status">
          {t('term.offline', { n: offline })}
        </div>
      )}
    </main>
  );
}
