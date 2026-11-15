'use client';

import { useEffect, useState } from 'react';

const BEFORE = ['b', 'a', 'n', 'a', 'n', 'a'];
const AFTER = ['b', 'an', 'an', 'a'];
const LIT = new Set([1, 2, 3, 4]);

/** Mini-animação do briefing: [b][a][n][a][n][a] → [b][an][an][a]. */
export function MiniDemo({ reduced }: { reduced: boolean }) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setPhase((p) => (p + 1) % 3), 1300);
    return () => clearInterval(id);
  }, [reduced]);

  const row = (tokens: string[], lit: boolean) => (
    <span className="demo-row">
      {tokens.map((t, i) => (
        <span key={`${i}-${t}`} className={`cap t${t.length > 1 ? 1 : 0}${lit && LIT.has(i) ? ' lit' : ''}`}>
          {t}
        </span>
      ))}
      <span className="demo-count">{tokens.length} tokens</span>
    </span>
  );

  if (reduced) {
    return (
      <div className="demo" aria-hidden="true">
        {row(BEFORE, false)}
        <span className="demo-arrow">↓</span>
        {row(AFTER, false)}
      </div>
    );
  }
  return (
    <div className="demo" aria-hidden="true">
      {phase === 2 ? row(AFTER, false) : row(BEFORE, phase === 1)}
    </div>
  );
}
