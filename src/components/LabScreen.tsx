'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { totalTokens } from '@/engine/bpe';
import { getSfx } from '@/game/audio/sfx';
import { GameCanvas, type CanvasLevel } from '@/game/GameCanvas';
import type { GameScene, SceneEvents, TermEvent } from '@/game/scene/GameScene';
import { Link } from '@/i18n/navigation';
import { byteLength, clampLabText, LAB_MAX_BYTES, LAB_MAX_CHARS, labLevel } from '@/lib/lab';
import { useSettings } from '@/lib/settings';

type Tone = '' | 'warn' | 'ok' | 'gold';

const bold = (chunks: ReactNode) => <b>{chunks}</b>;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Laboratório: texto livre, só no navegador. Sem janela, sem limite de fusões, sem estrelas e sem save.
 * A pessoa funde à mão ou pede ao BPE a próxima fusão (o par mais frequente).
 * `footer` e `languageSwitch` são componentes de servidor e chegam prontos pela página.
 */
export function LabScreen({ footer, languageSwitch }: { footer?: ReactNode; languageSwitch?: ReactNode }) {
  const t = useTranslations();
  const { reducedMotion } = useSettings();

  const [input, setInput] = useState('');
  const [text, setText] = useState('');
  const [level, setLevel] = useState<CanvasLevel | null>(null);
  const [hud, setHud] = useState({ N: 0, used: 0 });
  const [term, setTerm] = useState<{ text: string; tone: Tone }>({ text: '', tone: '' });
  const [live, setLive] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [auto, setAuto] = useState(false);

  const sceneRef = useRef<GameScene | null>(null);
  const autoRef = useRef(false);

  useEffect(
    () => () => {
      autoRef.current = false;
    },
    [],
  );

  const say = useCallback((msg: string, tone: Tone = '') => {
    setTerm({ text: msg, tone });
    setLive(msg);
  }, []);

  const stopAuto = useCallback(() => {
    autoRef.current = false;
    setAuto(false);
  }, []);

  const trimmed = input.trim();
  const tooLong = byteLength(trimmed) > LAB_MAX_BYTES;
  const examples = t.raw('lab.exampleTexts') as string[];

  const load = useCallback(
    (raw: string) => {
      const value = clampLabText(raw).trim();
      if (!value || byteLength(value) > LAB_MAX_BYTES) return;
      getSfx().unlock();
      stopAuto();
      const next = labLevel(value);
      setText(value);
      setLevel(next);
      setHud({ N: totalTokens(next.chunks), used: 0 });
      setRevealed(false);
      say(t('lab.ready'));
    },
    [say, stopAuto, t],
  );

  const describe = useCallback(
    (e: TermEvent) => {
      switch (e.code) {
        case 'pair':
          return say(e.n ? t('term.pair', { a: e.a, b: e.b, n: e.n }) : t('term.pairNone', { a: e.a, b: e.b }));
        case 'pairLocked':
          return say(t('term.pairLocked'), 'warn');
        case 'merged':
          return say(
            e.weak ? t('term.weak', { n: e.n }) : t('term.merged', { id: e.id, token: e.token, n: e.n }),
            e.weak ? '' : 'gold',
          );
        case 'clear':
          return say(t('lab.ready'));
      }
    },
    [say, t],
  );

  const events: SceneEvents = useMemo(
    () => ({
      onChange: (s) => setHud({ N: s.N, used: s.used }),
      onTerm: describe,
      onMerge: () => {},
      onSlotsExhausted: () => {},
    }),
    [describe],
  );

  const nextMerge = useCallback(async () => {
    const s = sceneRef.current;
    if (!s || autoRef.current || revealed) return;
    if (s.bestPairCount() < 2) return say(t('lab.noPair'), 'ok');
    await s.crushBest(2);
  }, [revealed, say, t]);

  /** Deixa o BPE fundir até nenhum par aparecer duas vezes. Clicar de novo para. */
  const runAuto = useCallback(async () => {
    if (autoRef.current) return stopAuto();
    const s = sceneRef.current;
    if (!s || revealed) return;
    autoRef.current = true;
    setAuto(true);
    let misses = 0;
    while (autoRef.current && sceneRef.current === s && s.bestPairCount() >= 2 && misses < 20) {
      // a cena recusa enquanto anima uma fusão feita à mão: espera e tenta de novo
      if (await s.crushBest(2)) misses = 0;
      else {
        misses++;
        await wait(150);
      }
    }
    const finished = autoRef.current && sceneRef.current === s;
    stopAuto();
    if (finished && s.bestPairCount() < 2) say(t('lab.noPair'), 'ok');
  }, [revealed, say, stopAuto, t]);

  const restart = useCallback(() => {
    stopAuto();
    sceneRef.current?.reset();
    setRevealed(false);
    say(t('lab.ready'));
  }, [say, stopAuto, t]);

  const showIds = useCallback(async () => {
    const s = sceneRef.current;
    if (!s || autoRef.current) return;
    setRevealed(true);
    await s.revealIds();
    say(t('lab.idsShown'), 'gold');
  }, [say, t]);

  const onKey = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const s = sceneRef.current;
      if (!s || revealed || autoRef.current) return;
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
      }
    },
    [revealed],
  );

  const labels = useMemo(
    () => ({ limit: t('hud.limit'), truncated: t('hud.truncated'), tube: t('hud.tube'), crunch: t('hud.crunch') }),
    [t],
  );

  return (
    <main className="game lab">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {live}
      </div>

      <header className="hud">
        <div className="hud-top">
          <Link className="btn btn-ghost btn-sm" href="/">
            ← TokenCrunch
          </Link>
          <h1 className="hud-title">{t('lab.title')}</h1>
          <Link className="btn btn-ghost btn-sm lab-play" href="/play">
            {t('lab.play')}
          </Link>
          {languageSwitch}
        </div>

        <form
          className="lab-form"
          onSubmit={(e) => {
            e.preventDefault();
            load(input);
          }}
        >
          <input
            className="lab-input"
            value={input}
            onChange={(e) => setInput([...e.target.value].slice(0, LAB_MAX_CHARS).join(''))}
            placeholder={t('lab.placeholder')}
            aria-label={t('lab.inputLabel')}
            aria-describedby="lab-count"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
          />
          <span id="lab-count" className={`lab-count${tooLong ? ' over' : ''}`}>
            {[...input].length}/{LAB_MAX_CHARS}
          </span>
          <button type="submit" className="btn btn-primary btn-sm" disabled={!trimmed || tooLong}>
            {t('lab.load')}
          </button>
        </form>

        {tooLong ? (
          <p className="lab-note" role="status">
            {t('lab.tooLong')}
          </p>
        ) : (
          <div className="lab-examples">
            <span>{t('lab.examples')}</span>
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                className="lab-example"
                onClick={() => {
                  setInput(ex);
                  load(ex);
                }}
              >
                {ex}
              </button>
            ))}
          </div>
        )}

        {level && (
          <div className="term-row">
            <div className={`term ${term.tone}`}>{term.text}</div>
            <div className="lab-stats">
              <span>{t.rich('lab.chars', { n: [...text].length, b: bold })}</span>
              <span>{t.rich('lab.bytes', { n: byteLength(text), b: bold })}</span>
              <span>{t.rich('lab.tokens', { n: hud.N, b: bold })}</span>
              <span>{t.rich('lab.merges', { n: hud.used, b: bold })}</span>
            </div>
          </div>
        )}
      </header>

      {level ? (
        <GameCanvas
          level={level}
          reducedMotion={reducedMotion}
          labels={labels}
          ariaLabel={t('lab.board', { n: hud.N })}
          events={events}
          sceneRef={sceneRef}
          onKey={onKey}
        />
      ) : (
        <div className="board lab-empty">
          <p>{t('lab.empty')}</p>
          <p className="lab-rules">{t('lab.rules')}</p>
        </div>
      )}

      <footer className="actions">
        <button type="button" className="btn btn-sm" disabled={!level || auto || revealed} onClick={() => void nextMerge()}>
          {t('lab.next')}
        </button>
        <button
          type="button"
          className={`btn btn-sm${auto ? ' btn-amber' : ''}`}
          disabled={!level || revealed}
          onClick={() => void runAuto()}
        >
          {auto ? t('lab.stop') : t('lab.auto')}
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={!level || auto || (hud.used === 0 && !revealed)}
          onClick={restart}
        >
          {t('hud.restart')}
        </button>
        <span className="spacer" />
        <button type="button" className="btn btn-primary" disabled={!level || auto || revealed} onClick={() => void showIds()}>
          {t('lab.ids')}
        </button>
      </footer>
      {footer}
    </main>
  );
}
