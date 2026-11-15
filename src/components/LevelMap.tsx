'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { formatTime, isUnlocked, knownTitles, nextLevel, readProgress, seenCards, type SeenCard } from '@/lib/progress';
import { CardOverlay } from './CardOverlay';
import { useSaveToken } from './HomeActions';
import { RestartButton } from './RestartButton';
import { Stars } from './Stars';

const ACTS: Array<{ act: 1 | 2 | 3; levels: number[] }> = [
  { act: 1, levels: [1, 2, 3] },
  { act: 2, levels: [4, 5, 6, 7] },
  { act: 3, levels: [8, 9, 10] },
];
const ROMAN = { 1: 'I', 2: 'II', 3: 'III' } as const;

export function LevelMap() {
  const t = useTranslations();
  const token = useSaveToken();
  const [open, setOpen] = useState<SeenCard | null>(null);
  // Antes da hidratação (token null no servidor) tudo aparece como novo; depois lê o save local.
  const hydrated = token !== null;
  const progress = readProgress(token);
  const titles = hydrated ? knownTitles() : {};
  const cards = hydrated ? seenCards() : [];
  const next = nextLevel(progress);
  const done = progress.stars.every((s) => s > 0);

  return (
    <>
      {done && <p className="banner">{t('map.complete')}</p>}
      {ACTS.map(({ act, levels }) => (
        <section key={act} className="act" aria-labelledby={`act-${act}`}>
          <h2 id={`act-${act}`} className="act-title">
            <span className="kicker">{t('common.act', { n: ROMAN[act] })}</span>
            {t(`map.acts.${act}`)}
          </h2>
          <div className="levels">
            {levels.map((lvl) => {
              const unlocked = isUnlocked(progress, lvl);
              const stars = progress.stars[lvl - 1] ?? 0;
              const records = Object.entries(progress.best)
                .filter(([id]) => titles[id]?.level === lvl)
                .map(([id, ms]) => `${titles[id].title} ${formatTime(ms)}`);
              const body = (
                <>
                  <span className="level-num">{t('common.level', { n: lvl })}</span>
                  <Stars n={stars} label={`${stars}/3`} />
                  <span className="level-hint">{unlocked ? t(`levels.${lvl}`) : t('map.lockedHint')}</span>
                  {records.length > 0 && (
                    <span className="records">
                      {records.map((r) => (
                        <span key={r} style={{ display: 'block' }}>
                          ⏱ {r}
                        </span>
                      ))}
                    </span>
                  )}
                </>
              );
              return unlocked ? (
                <Link
                  key={lvl}
                  className={`level-tile${lvl === next && !done ? ' is-next' : ''}`}
                  href={{ pathname: '/play/[level]', params: { level: String(lvl) } }}
                >
                  {body}
                </Link>
              ) : (
                <div key={lvl} className="level-tile is-locked" aria-disabled="true">
                  {body}
                  <span className="sr-only">{t('map.locked')}</span>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <section className="act" aria-labelledby="archive">
        <h2 id="archive" className="act-title">
          <span className="kicker">{t('cards.kicker')}</span>
          {t('map.archive')}
        </h2>
        {cards.length ? (
          <div className="archive">
            {cards.map((c) => (
              <button key={c.id} type="button" className="archive-item" onClick={() => setOpen(c)}>
                {t(`cards.${c.id}.title`)}
              </button>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--dim)' }}>{t('map.archiveEmpty')}</p>
        )}
      </section>
      {progress.stars.some((s) => s > 0) && (
        <div className="map-restart">
          <RestartButton />
        </div>
      )}
      {open && <CardOverlay card={open} onClose={() => setOpen(null)} closeLabel={t('common.close')} />}
    </>
  );
}
