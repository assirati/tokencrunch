/** Mola 2D criticamente amortecida: o bloco persegue (tx, ty). */
export class Spring2D {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  tx = 0;
  ty = 0;

  constructor(x = 0, y = 0) {
    this.x = this.tx = x;
    this.y = this.ty = y;
  }

  set(tx: number, ty: number, snap = false) {
    this.tx = tx;
    this.ty = ty;
    if (snap) this.snap();
  }

  snap() {
    this.x = this.tx;
    this.y = this.ty;
    this.vx = this.vy = 0;
  }

  /** dt em segundos. Rigidez/amortecimento dão um leve "quique" sem oscilar demais. */
  step(dt: number, k = 240, c = 24) {
    const ax = k * (this.tx - this.x) - c * this.vx;
    const ay = k * (this.ty - this.y) - c * this.vy;
    this.vx += ax * dt;
    this.vy += ay * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  get settled() {
    return Math.abs(this.tx - this.x) < 0.3 && Math.abs(this.ty - this.y) < 0.3 && Math.abs(this.vx) + Math.abs(this.vy) < 1;
  }
}

export const ease = {
  outCubic: (t: number) => 1 - (1 - t) ** 3,
  inCubic: (t: number) => t ** 3,
  outBack: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  },
  linear: (t: number) => t,
};

interface Tween {
  t: number;
  dur: number;
  update: (k: number) => void;
  done?: () => void;
  ease: (t: number) => number;
}

/** Tweens simples dirigidos pelo ticker da cena. */
export class Tweens {
  private list: Tween[] = [];

  add(dur: number, update: (k: number) => void, opts: { ease?: (t: number) => number; done?: () => void } = {}) {
    const tw: Tween = { t: 0, dur: Math.max(1, dur), update, done: opts.done, ease: opts.ease ?? ease.outCubic };
    this.list.push(tw);
    update(tw.ease(0));
    return tw;
  }

  wait(ms: number) {
    return new Promise<void>((resolve) => this.add(ms, () => {}, { done: resolve, ease: ease.linear }));
  }

  run(dur: number, update: (k: number) => void, e?: (t: number) => number) {
    return new Promise<void>((resolve) => this.add(dur, update, { ease: e, done: resolve }));
  }

  step(ms: number) {
    if (!this.list.length) return;
    const finished: Tween[] = [];
    for (const tw of this.list) {
      tw.t += ms;
      const k = Math.min(1, tw.t / tw.dur);
      tw.update(tw.ease(k));
      if (k >= 1) finished.push(tw);
    }
    if (finished.length) {
      this.list = this.list.filter((tw) => !finished.includes(tw));
      for (const tw of finished) tw.done?.();
    }
  }

  clear() {
    this.list = [];
  }
}
