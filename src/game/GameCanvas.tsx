'use client';

import { useEffect, useRef, type KeyboardEvent, type MutableRefObject } from 'react';
import type { LevelPayload } from '@/shared/api';
import { getSfx } from './audio/sfx';
import type { GameScene, SceneEvents, SceneLabels } from './scene/GameScene';

/** O que a cena precisa de uma fase. O Laboratório monta isto no navegador, sem janela. */
export type CanvasLevel = Pick<LevelPayload, 'chunks' | 'segments' | 'rules' | 'slots' | 'showPairCount' | 'frozen'> & {
  window: number | null;
};

interface Props {
  level: CanvasLevel;
  reducedMotion: boolean;
  labels: SceneLabels;
  ariaLabel: string;
  events: SceneEvents;
  sceneRef: MutableRefObject<GameScene | null>;
  onKey: (e: KeyboardEvent<HTMLDivElement>) => void;
}

/** Ponte React ↔ Pixi: o Pixi só é carregado no navegador, dentro do efeito. */
export function GameCanvas({ level, reducedMotion, labels, ariaLabel, events, sceneRef, onKey }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const eventsRef = useRef(events);
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    let scene: GameScene | null = null;
    const proxy: SceneEvents = {
      onChange: (s) => eventsRef.current.onChange(s),
      onTerm: (e) => eventsRef.current.onTerm(e),
      onMerge: (w) => eventsRef.current.onMerge(w),
      onSlotsExhausted: () => eventsRef.current.onSlotsExhausted(),
    };
    (async () => {
      const { GameScene } = await import('./scene/GameScene');
      const family = getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() || 'monospace';
      const s = await GameScene.create(
        {
          host: el,
          chunks: level.chunks,
          segments: level.segments,
          rules: level.rules,
          window: level.window,
          slots: level.slots,
          showPairCount: level.showPairCount,
          frozen: level.frozen,
          fontFamily: family,
          reducedMotion,
          labels,
          sfx: getSfx(),
        },
        proxy,
      );
      if (cancelled) {
        s.destroy();
        return;
      }
      scene = s;
      sceneRef.current = s;
      // Gancho de teste automatizado — só existe em desenvolvimento.
      if (process.env.NODE_ENV !== 'production') (window as unknown as { __tcScene?: GameScene }).__tcScene = s;
    })();
    return () => {
      cancelled = true;
      scene?.destroy();
      if (sceneRef.current === scene) sceneRef.current = null;
    };
    // A cena é recriada só quando muda a fase/tentativa (o objeto `level`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  return <div ref={host} className="board" tabIndex={0} role="application" aria-label={ariaLabel} onKeyDown={onKey} />;
}
