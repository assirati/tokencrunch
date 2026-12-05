import { displayToken, tierOf } from '@/engine/encoding';
import type { DisplayRules, Token } from '@/engine/types';

/** Cápsula em HTML (usada fora do canvas: Prompt surpresa, strawberry). */
export function Capsule({ token, rules, label, prev }: { token: Token; rules: DisplayRules; label?: string; prev?: Token }) {
  const d = displayToken(token, rules, prev);
  const cls = `cap t${tierOf(token)}${d.rawBytes ? ' raw' : ''}${d.text === '▁' ? ' space' : ''}`;
  return <span className={cls}>{label ?? d.text}</span>;
}
