'use client';

import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { Link } from '@/i18n/navigation';
import { getSaveToken, nextLevel, readProgress } from '@/lib/progress';
import { RestartButton } from './RestartButton';

function subscribe(cb: () => void) {
  window.addEventListener('tokencrunch:save', cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener('tokencrunch:save', cb);
    window.removeEventListener('storage', cb);
  };
}

/** Token do save como string estável (para useSyncExternalStore); null no servidor. */
export function useSaveToken(): string | null {
  return useSyncExternalStore(subscribe, getSaveToken, () => null);
}

export function HomeActions() {
  const t = useTranslations('home');
  const token = useSaveToken();
  const progress = readProgress(token);
  const started = Boolean(token) && progress.stars.some((s) => s > 0);
  const next = nextLevel(progress);
  return (
    <div className="home-actions">
      {started ? (
        <>
          <Link className="btn btn-primary btn-lg" href={{ pathname: '/play/[level]', params: { level: String(next) } }}>
            {t('continue', { n: next })}
          </Link>
          <Link className="btn btn-lg" href="/play">
            {t('map')}
          </Link>
          <div className="home-restart">
            <RestartButton />
          </div>
        </>
      ) : (
        <Link className="btn btn-primary btn-lg" href={{ pathname: '/play/[level]', params: { level: '1' } }}>
          {t('play')}
        </Link>
      )}
    </div>
  );
}
