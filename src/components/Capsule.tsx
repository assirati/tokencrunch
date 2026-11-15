import { displayToken, tierOf } from '@/engine/encoding';
import type { Token } from '@/engine/types';

/** Cápsula em HTML (usada fora do canvas: Prompt surpresa, strawberry). */
export function Capsule({ token, byteLevel, label }: { token: Token; byteLevel: boolean; label?: string }) {
  const d = displayToken(token, byteLevel);
  const cls = `cap t${tierOf(token)}${d.rawBytes ? ' raw' : ''}${d.text === '▁' ? ' space' : ''}`;
  return <span className={cls}>{label ?? d.text}</span>;
}
