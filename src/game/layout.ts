/** Métricas da cápsula para um tamanho de fonte (JetBrains Mono: avanço de 0,6 em). */
export function metrics(font: number) {
  return {
    font,
    charW: font * 0.6,
    h: Math.round(font * 1.8),
    padX: Math.round(font * 0.5),
    gapX: Math.max(3, Math.round(font * 0.22)),
    gapY: Math.max(6, Math.round(font * 0.55)),
    clampW: Math.max(6, Math.round(font * 0.45)),
  };
}
export type Metrics = ReturnType<typeof metrics>;

export const blockWidth = (chars: number, m: Metrics) => Math.round(chars * m.charW + 2 * m.padX);

export interface FlowItem {
  chars: number;
  /** Fronteira de chunk antes deste item (grampo: espaço extra). */
  boundary: boolean;
  /** Começo de um novo texto (corpus/boss): força nova linha. */
  paragraph: boolean;
}

export interface FlowResult {
  xs: number[];
  ys: number[];
  ws: number[];
  rows: number[];
  /** y da linha laser (base da janela de contexto). */
  laserY: number;
  /** Altura total usada. */
  height: number;
  overflowTop: number;
}

/**
 * Fluxo em linhas. Os `window` primeiros tokens ficam na câmara; os demais
 * descem para a zona de truncamento, abaixo da linha laser.
 */
export function flow(items: FlowItem[], width: number, window: number, m: Metrics): FlowResult {
  const xs: number[] = [];
  const ys: number[] = [];
  const ws: number[] = [];
  const rows: number[] = [];
  let x = 0;
  let y = 0;
  let row = 0;
  let laserY = 0;
  let overflowTop = 0;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const w = blockWidth(it.chars, m);
    if (i === window && i > 0) {
      // Fim da câmara: a linha laser fica logo abaixo e o resto desce.
      laserY = y + m.h + m.gapY;
      overflowTop = laserY + m.gapY * 1.6;
      x = 0;
      y = overflowTop;
      row++;
    } else if (i > 0) {
      const gap = m.gapX + (it.boundary ? m.clampW : 0);
      if (it.paragraph || x + gap + w > width) {
        x = 0;
        y += m.h + m.gapY + (it.paragraph ? m.gapY * 0.6 : 0);
        row++;
      } else x += gap;
    }
    xs.push(x);
    ys.push(y);
    ws.push(w);
    rows.push(row);
    x += w;
  }
  const bottom = items.length ? y + m.h : 0;
  if (items.length <= window) {
    laserY = bottom + m.gapY;
    overflowTop = laserY;
  }
  return { xs, ys, ws, rows, laserY, overflowTop, height: Math.max(bottom, laserY) };
}

/** Maior fonte (entre min e max) em que o texto inteiro cabe na área. */
export function fitFont(items: FlowItem[], width: number, height: number, window: number, min: number, max: number): number {
  for (let f = max; f > min; f -= 1) {
    const r = flow(items, width, window, metrics(f));
    if (r.height <= height && r.xs.every((x, i) => x + r.ws[i] <= width + 0.5)) return f;
  }
  return min;
}
