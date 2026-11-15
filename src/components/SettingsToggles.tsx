'use client';

import { useTranslations } from 'next-intl';
import { useSettings } from '@/lib/settings';

export function SettingsToggles() {
  const t = useTranslations('settings');
  const { sound, reducedMotion, set } = useSettings();
  return (
    <div className="toggles">
      <button type="button" className="toggle" aria-pressed={sound} onClick={() => set({ sound: !sound })}>
        {t('sound')}: {sound ? t('on') : t('off')}
      </button>
      <button type="button" className="toggle" aria-pressed={!reducedMotion} onClick={() => set({ reducedMotion: !reducedMotion })}>
        {t('motion')}: {reducedMotion ? t('reduced') : t('full')}
      </button>
    </div>
  );
}
