'use client';

import { useEffect, useRef, useState } from 'react';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpotStep {
  key: string;
  title: string;
  game: string;
  real?: string;
  /** Passo em que o jogador age (a jogada guiada): sem bloqueio de cliques e sem botão "Próximo". */
  guided?: boolean;
}

interface Props {
  step: SpotStep;
  /** Onde está o alvo agora (chamado a cada quadro, fora da renderização). */
  getRect: (key: string) => Rect | null;
  index: number;
  total: number;
  isLast: boolean;
  onNext: () => void;
  onSkip: () => void;
  labels: { next: string; done: string; skip: string; inGame: string; inLife: string };
}

const sameRect = (a: Rect | null, b: Rect | null) =>
  a === b ||
  (!!a &&
    !!b &&
    Math.abs(a.x - b.x) < 0.5 &&
    Math.abs(a.y - b.y) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5);

/** Spotlight Tour: escurece a tela, recorta o alvo e mostra um balão "No jogo / Na vida real". */
export function Spotlight({ step, getRect, index, total, isLast, onNext, onSkip, labels }: Props) {
  const [rect, setRect] = useState<Rect | null>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const last = useRef<Rect | null>(null);

  // o alvo pode se mexer (molas, redimensionamento): acompanha a cada quadro
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const r = getRect(step.key);
      if (!sameRect(r, last.current)) {
        last.current = r;
        setRect(r);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [step, getRect]);

  useEffect(() => {
    if (rect) primary.current?.focus();
  }, [rect, step.key]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSkip();
      else if (e.key === 'Enter' && !step.guided && document.activeElement === primary.current) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNext, onSkip, step.guided]);

  if (!rect) return null;
  const pad = 6;
  const hole = { left: rect.x - pad, top: rect.y - pad, width: rect.width + 2 * pad, height: rect.height + 2 * pad };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bw = Math.min(360, vw - 24);
  const left = Math.max(12, Math.min(vw - bw - 12, rect.x + rect.width / 2 - bw / 2));
  const below = rect.y + rect.height / 2 < vh * 0.5;
  const balloon = below
    ? { top: Math.min(vh - 120, hole.top + hole.height + 14), left, width: bw }
    : { bottom: Math.min(vh - 120, vh - hole.top + 14), left, width: bw };

  return (
    <div className="tour" role="dialog" aria-modal={!step.guided} aria-labelledby="tour-title" aria-describedby="tour-body">
      {!step.guided && <div className="tour-blocker" />}
      <div className={`tour-hole${step.guided ? ' guided' : ''}`} style={hole} />
      <div className={`tour-balloon ${below ? 'below' : 'above'}`} style={balloon}>
        <div className="kicker">
          {index + 1}/{total}
        </div>
        <h3 id="tour-title">{step.title}</h3>
        <div id="tour-body" aria-live="polite">
          {step.real ? (
            <>
              <p>
                <b>{labels.inGame}:</b> {step.game}
              </p>
              <p>
                <b>{labels.inLife}:</b> {step.real}
              </p>
            </>
          ) : (
            <p>{step.game}</p>
          )}
        </div>
        <div className="tour-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onSkip}>
            {labels.skip}
          </button>
          {!step.guided && (
            <button ref={primary} type="button" className="btn btn-primary btn-sm" onClick={onNext}>
              {isLast ? labels.done : labels.next}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
