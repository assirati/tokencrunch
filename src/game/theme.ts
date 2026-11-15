/** Cores das cápsulas por nível (número de símbolos base: 1 · 2 · 3–4 · 5+). */
export const TIER = [
  { fill: 0x334155, stroke: 0x64748b, text: 0xe2e8f0, border: 1.5 },
  { fill: 0x06b6d4, stroke: 0x67e8f9, text: 0x03141b, border: 2 },
  { fill: 0x8b5cf6, stroke: 0xc4b5fd, text: 0xffffff, border: 2.5 },
  { fill: 0xf59e0b, stroke: 0xfde68a, text: 0x1c1305, border: 3 },
] as const;

export const C = {
  bg: 0x0b0f19,
  panel: 0x111827,
  frame: 0x1e293b,
  laser: 0xef4444,
  laserOk: 0x22c55e,
  lens: 0x67e8f9,
  lensCore: 0xe0faff,
  clamp: 0x94a3b8,
  clampHot: 0xf87171,
  gold: 0xfbbf24,
  overflowFill: 0x2a0f16,
  overflowStroke: 0xf87171,
  overflowText: 0xfca5a5,
  byte: 0xfbbf24,
  heatCold: 0x3b82f6,
  heatHot: 0xef4444,
  muted: 0x64748b,
  text: 0xe2e8f0,
} as const;

export function lerpColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255,
    ag = (a >> 8) & 255,
    ab = a & 255;
  const br = (b >> 16) & 255,
    bg = (b >> 8) & 255,
    bb = b & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}
