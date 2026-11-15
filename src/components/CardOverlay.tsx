'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import type { SeenCard } from '@/lib/progress';

/** Card conceitual entre fases: sempre pulável (botão, Esc ou toque fora). */
export function CardOverlay({ card, onClose, closeLabel }: { card: SeenCard; onClose: () => void; closeLabel?: string }) {
  const t = useTranslations('cards');
  const common = useTranslations('common');
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const example = card.example ? t('example', { token: card.example }) : '';
  return (
    <div className="overlay" onClick={onClose} role="presentation">
      <section
        className="panel card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="kicker">{t('kicker')}</div>
        <h2 id="card-title">{t(`${card.id}.title`)}</h2>
        <p>{t(`${card.id}.body`, { example, pt: card.pt ?? 0, en: card.en ?? 0 })}</p>
        <div className="panel-actions">
          <button ref={btn} type="button" className="btn btn-primary" onClick={onClose}>
            {closeLabel ?? common('skip')}
          </button>
        </div>
      </section>
    </div>
  );
}
