'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { SeenCard } from '@/lib/progress';

/** Segundos de leitura antes de liberar o "Continuar": ~0,1 s por palavra, entre 4 e 12 s. */
export function readingSeconds(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.min(12, Math.max(4, Math.round(words * 0.1)));
}

/**
 * Card de "Conhecimento desbloqueado".
 * Com `countdown` (entre as fases), o botão só libera depois de alguns segundos, com um anel de contagem.
 * Sem `countdown` (relendo pelo mapa), fecha na hora: botão, Esc ou toque fora.
 */
export function CardOverlay({
  card,
  onClose,
  closeLabel,
  countdown = false,
}: {
  card: SeenCard;
  onClose: () => void;
  closeLabel?: string;
  countdown?: boolean;
}) {
  const t = useTranslations('cards');
  const common = useTranslations('common');
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  const example = card.example ? t('example', { token: card.example }) : '';
  const body = t(`${card.id}.body`, { example, pt: card.pt ?? 0, en: card.en ?? 0 });
  const total = countdown ? readingSeconds(body) : 0;
  const [left, setLeft] = useState(total);
  const locked = left > 0;

  useEffect(() => {
    if (!total) return;
    const started = Date.now();
    const id = setInterval(() => {
      const l = Math.max(0, total - Math.floor((Date.now() - started) / 1000));
      setLeft(l);
      if (l === 0) clearInterval(id);
    }, 200);
    return () => clearInterval(id);
  }, [total]);

  useEffect(() => {
    if (locked) panel.current?.focus();
    else btn.current?.focus();
  }, [locked]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !locked && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, locked]);

  return (
    <div className="overlay" onClick={() => !locked && onClose()} role="presentation">
      <section
        ref={panel}
        tabIndex={-1}
        className="panel card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="kicker">{t('kicker')}</div>
        <h2 id="card-title">{t(`${card.id}.title`)}</h2>
        <p>{body}</p>
        <div className="panel-actions">
          <button
            ref={btn}
            type="button"
            className="btn btn-primary"
            onClick={onClose}
            disabled={locked}
            aria-label={locked ? t('wait', { n: left }) : undefined}
          >
            {locked && (
              <span className="countdown" aria-hidden="true">
                <svg viewBox="0 0 36 36">
                  <circle className="cd-track" cx="18" cy="18" r="16" />
                  <circle className="cd-ring" cx="18" cy="18" r="16" style={{ animationDuration: `${total}s` }} />
                </svg>
                <span className="cd-num">{left}</span>
              </span>
            )}
            {closeLabel ?? common('skip')}
          </button>
        </div>
      </section>
    </div>
  );
}
