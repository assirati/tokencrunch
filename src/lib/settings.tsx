'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getSfx } from '@/game/audio/sfx';
import { readJSON, writeJSON } from './storage';

export interface Settings {
  sound: boolean;
  reducedMotion: boolean;
}

const KEY = 'tokencrunch.settings.v1';

interface Ctx extends Settings {
  set: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<Ctx>({ sound: true, reducedMotion: false, set: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>({ sound: true, reducedMotion: false });

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const stored = readJSON<Partial<Settings>>(KEY, {});
    // Carrega preferências salvas depois da hidratação (o servidor não conhece o navegador).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings({ sound: stored.sound ?? true, reducedMotion: stored.reducedMotion ?? prefersReduced });
  }, []);

  useEffect(() => {
    getSfx().muted = !settings.sound;
    document.documentElement.dataset.motion = settings.reducedMotion ? 'reduced' : 'full';
  }, [settings]);

  const set = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      writeJSON(KEY, next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ ...settings, set }), [settings, set]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
