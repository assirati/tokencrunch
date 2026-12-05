import { Application, BitmapFont, BitmapText, Container, Graphics, type FederatedPointerEvent } from 'pixi.js';
import { bestPair, countPairs, mergePair, occurrences, totalTokens } from '@/engine/bpe';
import { displayToken } from '@/engine/encoding';
import { FIRST_MERGE_ID, type Chunks, type Pair, type Rules } from '@/engine/types';
import { buildVocabIndex, tokenId } from '@/engine/vocab';
import type { Sfx } from '../audio/sfx';
import { fitFont, flow, metrics, type FlowItem, type FlowResult, type Metrics } from '../layout';
import { ease, Tweens } from '../motion';
import { C } from '../theme';
import { Particles } from './Particles';
import { TokenBlock, type LabelFactory } from './TokenBlock';
import { VocabTube } from './VocabTube';

export interface SceneLabels {
  limit: string;
  truncated: string;
  tube: string;
  crunch: string;
}

export interface SceneOptions {
  host: HTMLElement;
  chunks: Chunks;
  segments: number[];
  rules: Rules;
  /** Janela de contexto. `null` (Laboratório): sem limite, sem linha laser. */
  window: number | null;
  slots: number;
  showPairCount: boolean;
  frozen?: Pair[];
  fontFamily: string;
  reducedMotion: boolean;
  labels: SceneLabels;
  sfx: Sfx;
}

export type TermEvent =
  | { code: 'pair'; a: string; b: string; n: number }
  | { code: 'pairLocked' }
  | { code: 'merged'; token: string; id: number; n: number; weak: boolean }
  | { code: 'noSlots' }
  | { code: 'clear' }
  | { code: 'followGuide' };

export interface SceneEvents {
  onChange(s: { N: number; used: number; fits: boolean; log: Pair[]; longest: string }): void;
  onTerm(e: TermEvent): void;
  onMerge(weak: boolean): void;
  onSlotsExhausted(): void;
}

interface FlatItem {
  block: TokenBlock;
  ci: number;
  ti: number;
}

interface Lens {
  locked: boolean;
  a: string;
  b: string;
  starts: number[];
  count: number;
}

/** Arrasto de um bloco até o vizinho: é assim que se funde no toque (e também com o mouse). */
interface Drag {
  id: number;
  /** Índice, em `flat`, do bloco agarrado. */
  k: number;
  x0: number;
  y0: number;
  /** Passou do limiar: deixou de ser um toque. */
  moved: boolean;
  /** -1 = vizinho da esquerda, 1 = da direita, 0 = nenhum. */
  side: -1 | 0 | 1;
  /** O par desse lado pode ser fundido (não é grampo, nem borda, e o guia permite). */
  ok: boolean;
  locked: boolean;
  /** Já bateu no grampo nesta direção (o "clang" toca uma vez só). */
  bumped: boolean;
  /** Perto o bastante do vizinho: soltar funde. */
  armed: boolean;
}

/** Distância (px) que separa um toque de um arrasto. */
const DRAG_START = 8;

const FONT_NAME = 'TC-Mono';
let installedFor: string | null = null;

/** Fonte bitmap gerada uma vez a partir da JetBrains Mono (ASCII + Latin-1 + símbolos do jogo). */
function ensureFont(family: string) {
  if (installedFor === family) return;
  let chars = '';
  for (let c = 0x20; c < 0x7f; c++) chars += String.fromCharCode(c);
  for (let c = 0xa0; c <= 0xff; c++) chars += String.fromCharCode(c);
  chars += '▁◌×·•▼▲→←…“”‘’';
  BitmapFont.install({
    name: FONT_NAME,
    style: { fontFamily: family, fontSize: 48, fill: 0xffffff },
    chars: [chars],
    resolution: 2,
    padding: 6,
  });
  installedFor = family;
}

export class GameScene {
  private readonly app: Application;
  private readonly opts: SceneOptions;
  private readonly ev: SceneEvents;
  private readonly root = new Container();
  private readonly chamberG = new Graphics();
  private readonly laserG = new Graphics();
  private readonly clampsG = new Graphics();
  private readonly linesG = new Graphics();
  private readonly blocksLayer = new Container();
  private readonly fx = new Container();
  private readonly particles: Particles;
  private readonly tube: VocabTube;
  private readonly tweens = new Tweens();
  private readonly makeLabel: LabelFactory;
  private readonly limitLabel: BitmapText;
  private readonly truncLabel: BitmapText;
  private readonly badge: BitmapText;
  private readonly ghost = new Graphics();
  private readonly resizeObserver: ResizeObserver;

  private initial: Chunks;
  private chunks: Chunks;
  private blocks: TokenBlock[][] = [];
  private flat: FlatItem[] = [];
  private chunkOffset: number[] = [];
  private segmentStarts = new Set<number>();
  private log: Pair[] = [];
  private vocab = new Map<string, number>();
  private m: Metrics = metrics(18);
  private board = { x: 0, y: 0, w: 100, h: 100 };
  private flowR: FlowResult | null = null;
  private selected: number | null = null;
  private lens: Lens | null = null;
  private pointer: { x: number; y: number; inside: boolean } = { x: 0, y: 0, inside: false };
  private busy = false;
  private finished = false;
  private time = 0;
  private shakeT = 0;
  private shakeDur = 0.25;
  private shakeAmp = 0;
  private clampFlash = 0;
  private heatUntil = 0;
  private boltSeed = 0;
  /** Jogada guiada do tutorial: só este par pode ser fundido. */
  private guide: Pair | null = null;
  private guideDone = false;
  private guideBoost = 0;
  private drag: Drag | null = null;
  /** O pointertap que vem depois de um arrasto não conta como clique. */
  private suppressTap = false;
  private nudged: TokenBlock[] = [];
  private destroyed = false;
  private rafPending = false;

  static async create(opts: SceneOptions, ev: SceneEvents): Promise<GameScene> {
    await document.fonts.load(`32px ${opts.fontFamily}`).catch(() => undefined);
    const app = new Application();
    await app.init({
      resizeTo: opts.host,
      background: C.bg,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: 'webgl',
    });
    return new GameScene(app, opts, ev);
  }

  private constructor(app: Application, opts: SceneOptions, ev: SceneEvents) {
    this.app = app;
    this.opts = opts;
    this.ev = ev;
    ensureFont(opts.fontFamily);
    this.makeLabel = (text, size) => new BitmapText({ text, style: { fontFamily: FONT_NAME, fontSize: size } });

    opts.host.appendChild(app.canvas);
    // Sem isso o navegador trata o arrasto como rolagem (ou "puxar para atualizar") e cancela o gesto.
    app.canvas.style.touchAction = 'none';
    app.canvas.setAttribute('aria-hidden', 'true');

    this.initial = opts.chunks;
    this.chunks = opts.chunks;
    this.vocab = buildVocabIndex(opts.frozen ?? []);
    let acc = 0;
    for (const n of opts.segments) {
      this.segmentStarts.add(acc);
      acc += n;
    }

    this.particles = new Particles(app.renderer);
    this.tube = new VocabTube(this.makeLabel, opts.labels.tube);
    this.limitLabel = this.makeLabel('', 11);
    this.truncLabel = this.makeLabel(opts.labels.truncated, 11);
    this.truncLabel.tint = C.overflowStroke;
    this.badge = this.makeLabel('', 16);
    this.badge.anchor.set(0.5, 1);
    this.badge.tint = C.lensCore;
    this.badge.visible = false;

    this.root.addChild(this.chamberG, this.laserG, this.clampsG, this.linesG, this.blocksLayer, this.ghost, this.fx, this.limitLabel, this.truncLabel, this.badge);
    this.fx.addChild(this.particles);
    app.stage.addChild(this.root, this.tube);

    this.buildBlocks();
    this.geometry();
    this.relayout(true);

    app.stage.eventMode = 'static';
    app.stage.hitArea = app.screen;
    app.stage.on('pointermove', this.onPointerMove);
    app.stage.on('pointertap', this.onPointerTap);
    app.stage.on('pointerdown', this.onPointerDown);
    app.stage.on('globalpointermove', this.onDragMove);
    app.stage.on('pointerup', this.onPointerUp);
    app.stage.on('pointerupoutside', this.onPointerUp);
    app.canvas.addEventListener('pointerleave', this.onPointerLeave);
    app.canvas.addEventListener('pointercancel', this.cancelDrag);
    app.ticker.add((t) => this.update(t.deltaMS));

    this.resizeObserver = new ResizeObserver(() => this.scheduleResize());
    this.resizeObserver.observe(opts.host);
    this.emitChange();
  }

  // ---------------------------------------------------------------- construção e layout

  private newBlock(token: string, prev?: string): TokenBlock {
    const b = new TokenBlock(token, this.opts.rules, this.makeLabel, prev);
    b.setMetrics(this.m);
    this.blocksLayer.addChild(b);
    return b;
  }

  private buildBlocks() {
    for (const row of this.blocks) for (const b of row) b.destroy({ children: true });
    this.blocks = this.chunks.map((chunk) => chunk.map((t, i) => this.newBlock(t, chunk[i - 1])));
  }

  private rebuildFlat() {
    this.flat = [];
    this.chunkOffset = [];
    this.blocks.forEach((row, ci) => {
      this.chunkOffset[ci] = this.flat.length;
      row.forEach((block, ti) => this.flat.push({ block, ci, ti }));
    });
  }

  private items(chunks: { chars: number }[][]): FlowItem[] {
    const out: FlowItem[] = [];
    chunks.forEach((row, ci) =>
      row.forEach((b, ti) => {
        out.push({ chars: b.chars, boundary: ti === 0 && ci > 0, paragraph: ti === 0 && ci > 0 && this.segmentStarts.has(ci) });
      }),
    );
    return out;
  }

  private geometry() {
    const W = this.app.screen.width;
    const H = this.app.screen.height;
    const vertical = W >= 720 && W > H * 0.9;
    const pad = W < 520 ? 10 : 18;
    if (vertical) {
      const tubeW = Math.round(Math.min(210, Math.max(150, W * 0.17)));
      this.tube.setRect(W - pad - tubeW, pad, tubeW, H - 2 * pad, true);
      this.board = { x: pad + 10, y: pad + 22, w: W - tubeW - 3 * pad - 20, h: H - 2 * pad - 40 };
    } else {
      const tubeH = 44;
      this.tube.setRect(pad, H - pad - tubeH, W - 2 * pad, tubeH, false);
      this.board = { x: pad + 8, y: pad + 20, w: W - 2 * pad - 16, h: H - tubeH - 3 * pad - 34 };
    }
    const initialItems = this.items(this.initial.map((c) => c.map((t) => ({ chars: [...displayToken(t, this.opts.rules).text].length }))));
    const font = fitFont(initialItems, this.board.w, this.board.h, this.win, 11, vertical ? 28 : 22);
    this.m = metrics(font);
    for (const row of this.blocks) for (const b of row) b.setMetrics(this.m);
    this.app.stage.hitArea = this.app.screen;
  }

  private relayout(snap = false) {
    this.rebuildFlat();
    const r = flow(this.items(this.blocks), this.board.w, this.win, this.m);
    this.flowR = r;
    this.flat.forEach((f, k) => {
      f.block.spring.set(this.board.x + r.xs[k], this.board.y + r.ys[k], snap);
      f.block.setOverflow(k >= this.win);
    });
    this.drawChamber();
  }

  private scheduleResize() {
    if (this.rafPending || this.destroyed) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      if (this.destroyed) return;
      this.app.resize();
      this.geometry();
      this.relayout(true);
    });
  }

  /** Janela efetiva: sem janela, tudo cabe. */
  private get win() {
    return this.opts.window ?? Infinity;
  }

  private get laserLineY() {
    const r = this.flowR!;
    return this.board.y + r.laserY - this.m.gapY / 2;
  }

  private drawChamber() {
    const r = this.flowR!;
    const { x, y, w } = this.board;
    const g = this.chamberG;
    g.clear();
    const top = y - 14;
    const ly = this.laserLineY;
    g.roundRect(x - 12, top, w + 24, ly - top, 12).fill({ color: C.panel, alpha: 0.55 }).stroke({ width: 1, color: C.frame });
    const N = this.flat.length;
    if (N > this.win) {
      const bottom = y + r.height + 12;
      g.rect(x - 12, ly, w + 24, bottom - ly).fill({ color: C.laser, alpha: 0.05 });
    }
    const fits = N <= this.win;
    this.limitLabel.visible = this.opts.window !== null;
    this.limitLabel.text = `${this.opts.labels.limit} ${this.opts.window}`;
    this.limitLabel.tint = fits ? C.laserOk : C.laser;
    this.limitLabel.anchor.set(1, 1);
    this.limitLabel.position.set(x + w + 8, ly - 4);
    this.truncLabel.visible = !fits;
    this.truncLabel.anchor.set(1, 0);
    this.truncLabel.position.set(x + w + 8, ly + 4);
  }

  // ---------------------------------------------------------------- entrada

  private onPointerMove = (e: FederatedPointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    this.pointer = { x: e.global.x, y: e.global.y, inside: true };
    if (this.busy || this.finished || this.drag?.moved) return;
    const j = this.junctionAt(e.global.x, e.global.y);
    if (j === null || !this.isGuideJunction(j)) {
      if (this.lens) this.clearSelection();
    } else this.select(j);
  };

  private onPointerTap = (e: FederatedPointerEvent) => {
    if (this.suppressTap) {
      this.suppressTap = false;
      return;
    }
    if (this.busy || this.finished || this.drag) return;
    const j = this.junctionAt(e.global.x, e.global.y);
    if (j !== null && !this.isGuideJunction(j)) return this.refuseGuide();
    if (e.pointerType === 'mouse') {
      if (j === null) return;
      this.select(j);
      this.crushSelected();
      return;
    }
    // toque: só acende a Lente; quem funde é o arrasto
    if (j === null) this.clearSelection();
    else this.select(j);
  };

  private onPointerLeave = (e: PointerEvent) => {
    // No toque, o navegador dispara pointerleave logo depois de o dedo sair da tela.
    // Só o mouse "sai" do tabuleiro; no meio de um arrasto, a Lente fica.
    if (e.pointerType !== 'mouse' || this.drag) return;
    this.pointer.inside = false;
    if (!this.busy && this.lens && !this.lens.locked) this.clearSelection();
  };

  // ---------------------------------------------------------------- arrasto

  private onPointerDown = (e: FederatedPointerEvent) => {
    this.suppressTap = false;
    if (this.drag || this.busy || this.finished) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const k = this.blockAt(e.global.x, e.global.y, e.pointerType !== 'mouse');
    if (k === null) return;
    this.drag = { id: e.pointerId, k, x0: e.global.x, y0: e.global.y, moved: false, side: 0, ok: false, locked: false, bumped: false, armed: false };
  };

  private onDragMove = (e: FederatedPointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (this.busy || this.finished) return this.cancelDrag();
    const dx = e.global.x - d.x0;
    const dy = e.global.y - d.y0;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_START) return;
      d.moved = true;
      // o bloco agarrado passa por cima do vizinho
      const blk = this.flat[d.k]?.block;
      if (blk) this.blocksLayer.addChild(blk);
    }
    const side = Math.abs(dx) >= DRAG_START && Math.abs(dx) >= Math.abs(dy) * 0.5 ? (dx > 0 ? 1 : -1) : 0;
    if (side !== d.side) this.setDragSide(d, side);
    this.dragVisual(d, Math.abs(dx));
  };

  private onPointerUp = (e: FederatedPointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    this.restoreAround(d.k);
    // sem movimento foi um toque: quem decide é o pointertap
    if (!d.moved) return;
    this.suppressTap = true;
    if (d.armed) this.crushSelected();
  };

  private cancelDrag = () => {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    this.restoreAround(d.k);
  };

  /** Bloco sob o ponteiro. No toque aceita uma folga, porque o dedo cobre mais que um bloco pequeno. */
  private blockAt(px: number, py: number, touch: boolean): number | null {
    const slack = touch ? Math.max(10, this.m.gapY) : this.m.gapX / 2 + 1;
    let best: number | null = null;
    let bd = Infinity;
    this.flat.forEach(({ block: b }, k) => {
      const dx = Math.max(b.spring.tx - px, 0, px - (b.spring.tx + b.w));
      const dy = Math.max(b.spring.ty - py, 0, py - (b.spring.ty + b.h));
      const dist = Math.hypot(dx, dy);
      if (dist <= slack && dist < bd) {
        bd = dist;
        best = k;
      }
    });
    return best;
  }

  /** O arrasto mudou de lado: escolhe o par desse lado (ou nenhum). */
  private setDragSide(d: Drag, side: -1 | 0 | 1) {
    this.restoreAround(d.k);
    d.side = side;
    d.ok = d.locked = d.bumped = d.armed = false;
    const j = side > 0 ? d.k : d.k - 1;
    if (side === 0 || j < 0 || j > this.flat.length - 2) {
      if (this.lens) this.clearSelection();
      return;
    }
    if (!this.isGuideJunction(j)) {
      if (this.lens) this.clearSelection();
      this.refuseGuide();
      return;
    }
    this.select(j);
    d.locked = Boolean(this.lens?.locked);
    d.ok = !d.locked;
  }

  /** O bloco segue o dedo até o vizinho; no grampo ele bate e para. */
  private dragVisual(d: Drag, dist: number) {
    const r = this.flowR;
    const A = this.flat[d.k]?.block;
    if (!r || !A || d.side === 0) return;
    const baseX = (k: number) => this.board.x + r.xs[k];
    const n = d.k + d.side;
    const N = this.flat[n]?.block;
    const sameRow = r.rows[n] === r.rows[d.k];
    if (!d.ok || !N) {
      let off = Math.min(dist, 5);
      if (d.locked && N) {
        const gap = d.side > 0 ? baseX(n) - (baseX(d.k) + A.w) : baseX(d.k) - (baseX(n) + N.w);
        const wall = sameRow ? Math.max(0, gap / 2 - 1) : 4;
        off = Math.min(dist, wall);
        if (!d.bumped && dist > wall + 10) {
          d.bumped = true;
          this.opts.sfx.clang();
          this.shake(3, 0.15);
          this.clampFlash = 0.45;
          this.ev.onTerm({ code: 'pairLocked' });
        }
      }
      A.spring.tx = baseX(d.k) + d.side * off;
      return;
    }
    // par quebrado entre linhas: não há para onde ir na tela, então vale uma distância fixa
    const reach = sameRow ? Math.abs(baseX(n) + N.w / 2 - (baseX(d.k) + A.w / 2)) : this.m.h * 1.5;
    const commit = Math.min(34, Math.max(14, reach * 0.45));
    // os dois encostam e se sobrepõem um pouco, mas continuam legíveis
    const off = Math.min(dist, reach * 0.4);
    A.spring.tx = baseX(d.k) + d.side * off;
    N.spring.tx = baseX(n) - d.side * off * 0.25;
    const armed = dist >= commit;
    if (armed !== d.armed) {
      d.armed = armed;
      A.scale.set(armed ? 1.08 : 1);
      N.scale.set(armed ? 1.08 : 1);
      if (armed) this.opts.sfx.click();
    }
  }

  /** Devolve o bloco agarrado e os vizinhos ao lugar deles. */
  private restoreAround(k: number) {
    const r = this.flowR;
    if (!r) return;
    for (let i = k - 1; i <= k + 1; i++) {
      const f = this.flat[i];
      if (!f) continue;
      f.block.spring.tx = this.board.x + r.xs[i];
      f.block.spring.ty = this.board.y + r.ys[i];
      f.block.scale.set(1);
    }
  }

  private junctionAt(px: number, py: number): number | null {
    const n = this.flat.length;
    if (n < 2) return null;
    const { gapX, gapY, clampW } = this.m;
    for (let k = 0; k < n; k++) {
      const b = this.flat[k].block;
      const extraL = k > 0 && this.flat[k - 1].ci !== this.flat[k].ci ? clampW / 2 : 0;
      const x0 = b.spring.tx - gapX / 2 - extraL;
      const x1 = b.spring.tx + b.w + gapX / 2 + clampW / 2;
      const y0 = b.spring.ty - gapY / 2;
      const y1 = b.spring.ty + b.h + gapY / 2;
      if (px >= x0 && px <= x1 && py >= y0 && py <= y1) {
        const cx = b.spring.tx + b.w / 2;
        const j = px < cx ? k - 1 : k;
        return Math.max(0, Math.min(n - 2, j));
      }
    }
    return null;
  }

  private select(j: number) {
    if (j === this.selected && this.lens) return;
    this.selected = j;
    const A = this.flat[j];
    const B = this.flat[j + 1];
    if (!A || !B) return this.clearSelection();
    for (const f of this.flat) f.block.highlightTarget = 0;
    if (A.ci !== B.ci) {
      this.lens = { locked: true, a: A.block.token, b: B.block.token, starts: [], count: 0 };
      this.badge.visible = false;
      this.ev.onTerm({ code: 'pairLocked' });
      return;
    }
    const occ = occurrences(this.chunks, A.block.token, B.block.token);
    const starts = occ.map(([ci, ti]) => this.chunkOffset[ci] + ti);
    for (const s of starts) {
      this.flat[s].block.highlightTarget = 1;
      this.flat[s + 1].block.highlightTarget = 1;
    }
    this.lens = { locked: false, a: A.block.token, b: B.block.token, starts, count: occ.length };
    this.badge.text = `×${occ.length}`;
    this.badge.visible = this.opts.showPairCount && occ.length > 0;
    this.opts.sfx.tick(occ.length);
    this.ev.onTerm({ code: 'pair', a: A.block.display, b: B.block.display, n: occ.length });
  }

  clearSelection() {
    this.selected = null;
    this.lens = null;
    this.badge.visible = false;
    for (const f of this.flat) f.block.highlightTarget = 0;
    this.ev.onTerm({ code: 'clear' });
  }

  /** Teclado: setas movem a Lente entre as junções. */
  moveSelection(dir: 'left' | 'right' | 'up' | 'down') {
    if (this.busy || this.finished || this.flat.length < 2 || !this.flowR) return;
    if (this.guide) {
      const g = this.guideJunction();
      if (g !== null) this.select(g);
      return;
    }
    const n = this.flat.length;
    const cur = this.selected ?? -1;
    let j = cur;
    if (dir === 'right') j = Math.min(n - 2, cur + 1);
    else if (dir === 'left') j = Math.max(0, cur - 1);
    else {
      const rows = this.flowR.rows;
      const from = Math.max(0, cur);
      const target = rows[from] + (dir === 'down' ? 1 : -1);
      const x = this.junctionX(from);
      let best = -1;
      let bd = Infinity;
      for (let k = 0; k < n - 1; k++) {
        if (rows[k] !== target) continue;
        const d = Math.abs(this.junctionX(k) - x);
        if (d < bd) {
          bd = d;
          best = k;
        }
      }
      if (best >= 0) j = best;
    }
    if (j < 0) j = 0;
    this.select(j);
  }

  private junctionX(k: number) {
    const b = this.flat[k].block;
    return b.spring.tx + b.w;
  }

  crushSelected() {
    if (this.busy || this.finished || this.selected === null || !this.lens) return;
    if (!this.isGuideJunction(this.selected)) return this.refuseGuide();
    if (this.lens.locked) {
      this.opts.sfx.clang();
      this.shake(4, 0.18);
      this.clampFlash = 0.45;
      this.ev.onTerm({ code: 'pairLocked' });
      return;
    }
    if (this.log.length >= this.opts.slots) {
      this.opts.sfx.weak();
      this.ev.onTerm({ code: 'noSlots' });
      return;
    }
    void this.crush(this.lens.a, this.lens.b);
  }

  // ---------------------------------------------------------------- tutorial guiado

  /**
   * Liga a jogada guiada: o par mais frequente agora é o único que pode ser fundido.
   * É de uso único — depois da fusão guiada (ou durante a animação dela) não liga de novo.
   */
  setGuide(on: boolean) {
    if (on && (this.guideDone || this.busy)) return;
    const best = on ? bestPair(this.chunks) : null;
    this.guide = best ? [best.a, best.b] : null;
    if (this.lens) this.clearSelection();
  }

  get guided() {
    return this.guide !== null;
  }

  private isGuideJunction(j: number): boolean {
    if (!this.guide) return true;
    // salvaguarda: se o par guiado não existe mais no texto, a trava não pode prender o jogador
    if (this.guideJunction() === null) {
      this.guide = null;
      return true;
    }
    const A = this.flat[j];
    const B = this.flat[j + 1];
    return Boolean(A && B && A.ci === B.ci && A.block.token === this.guide[0] && B.block.token === this.guide[1]);
  }

  private guideJunction(): number | null {
    if (!this.guide) return null;
    const occ = occurrences(this.chunks, this.guide[0], this.guide[1])[0];
    return occ ? this.chunkOffset[occ[0]] + occ[1] : null;
  }

  private refuseGuide() {
    this.guideBoost = 0.9;
    this.opts.sfx.weak();
    this.ev.onTerm({ code: 'followGuide' });
  }

  private toClient(x: number, y: number, w: number, h: number) {
    const r = this.app.canvas.getBoundingClientRect();
    return { x: r.left + x, y: r.top + y, width: w, height: h };
  }

  /** Retângulos em coordenadas da janela, para o Spotlight Tour. */
  rectOf(what: 'board' | 'chamber' | 'guide'): { x: number; y: number; width: number; height: number } | null {
    if (this.destroyed || !this.flowR) return null;
    const { x, y, w } = this.board;
    if (what === 'board') return this.toClient(x - 12, y - 14, w + 24, this.flowR.height + 28);
    if (what === 'chamber') return this.toClient(x - 12, y - 14, w + 24, this.laserLineY - (y - 14) + 6);
    const j = this.guideJunction();
    if (j === null) return null;
    const A = this.flat[j].block;
    const B = this.flat[j + 1].block;
    if (A.spring.ty !== B.spring.ty) return this.toClient(A.spring.tx - 8, A.spring.ty - 8, A.w + 16, A.h + 16);
    return this.toClient(A.spring.tx - 10, A.spring.ty - 10, B.spring.tx + B.w - A.spring.tx + 20, A.h + 20);
  }

  // ---------------------------------------------------------------- o Crush

  private async crush(a: string, b: string) {
    this.busy = true;
    const reduced = this.opts.reducedMotion;
    const best = bestPair(this.chunks)?.count ?? 0;
    const occ = occurrences(this.chunks, a, b);
    const n = occ.length;
    if (!n) {
      this.busy = false;
      return;
    }
    const weak = n < best;
    const pairs = occ.map(([ci, ti]) => [this.blocks[ci][ti], this.blocks[ci][ti + 1]] as const);
    const mids = pairs.map(([A, B]) => ({
      x: (A.spring.x + A.w / 2 + B.spring.x + B.w / 2) / 2,
      y: (A.spring.y + A.h / 2 + B.spring.y + B.h / 2) / 2,
    }));
    this.badge.visible = false;
    this.ghost.clear();
    if (this.guide) this.guideDone = true;
    this.guide = null;

    if (!reduced) {
      const starts = pairs.map(([A, B]) => [
        { x: A.spring.x, y: A.spring.y },
        { x: B.spring.x, y: B.spring.y },
      ]);
      await this.tweens.run(
        110,
        (k) =>
          pairs.forEach(([A, B], i) => {
            const mid = mids[i];
            ([A, B] as const).forEach((blk, side) => {
              const s = starts[i][side];
              const tx = mid.x - blk.w / 2;
              const ty = mid.y - blk.h / 2;
              blk.spring.x = blk.spring.tx = s.x + (tx - s.x) * k;
              blk.spring.y = blk.spring.ty = s.y + (ty - s.y) * k;
              blk.spring.vx = blk.spring.vy = 0;
              blk.scale.set(1 - 0.3 * k);
            });
          }),
        ease.inCubic,
      );
    }
    if (this.destroyed) return;

    const merged = a + b;
    const occKeys = new Map(occ.map(([ci, ti], i) => [`${ci}:${ti}`, i]));
    const created: TokenBlock[] = [];
    this.blocks = this.blocks.map((row, ci) => {
      const out: TokenBlock[] = [];
      for (let i = 0; i < row.length; i++) {
        const idx = occKeys.get(`${ci}:${i}`);
        if (idx !== undefined) {
          const nb = this.newBlock(merged, out.at(-1)?.token);
          nb.spring.set(mids[idx].x - nb.w / 2, mids[idx].y - nb.h / 2, true);
          nb.position.set(mids[idx].x, mids[idx].y);
          created.push(nb);
          out.push(nb);
          row[i].destroy({ children: true });
          row[i + 1].destroy({ children: true });
          i++;
        } else out.push(row[i]);
      }
      return out;
    });
    this.chunks = mergePair(this.chunks, a, b);
    this.log.push([a, b]);
    const id = FIRST_MERGE_ID + (this.opts.frozen?.length ?? 0) + this.log.length - 1;
    if (!this.vocab.has(merged)) this.vocab.set(merged, id);

    this.selected = null;
    this.lens = null;
    for (const row of this.blocks) for (const blk of row) blk.highlightTarget = 0;
    this.relayout(false);

    // efeitos
    const power = Math.min(n, 12);
    const colors = weak ? [C.muted, 0x94a3b8] : [C.gold, 0x67e8f9, 0xffffff, 0xc4b5fd];
    for (const mid of mids) this.particles.burst(mid.x, mid.y, reduced ? 3 : weak ? 5 : 8 + power, colors, weak ? 0.5 : power / 3);
    if (!reduced) {
      // A próxima fusão pode destruir o bloco antes do fim do pulo (fusões rápidas, BPE até o fim).
      for (const nb of created) this.tweens.add(280, (k) => !nb.destroyed && nb.scale.set(1.35 - 0.35 * k), { ease: ease.outBack });
      if (!weak) this.shake(Math.min(2 + n * 1.3, 15), 0.22 + power * 0.02);
    }
    this.comboText(mids[0], weak ? `+${n}` : `${this.opts.labels.crunch} ×${n}`, weak, n);
    if (weak) {
      this.opts.sfx.crush(1);
      this.opts.sfx.weak();
    } else this.opts.sfx.crush(n);
    const display = displayToken(merged, this.opts.rules).text;
    this.tube.add(this.vocab.get(merged) ?? id, merged, display);
    this.opts.sfx.chip();
    this.ev.onTerm({ code: 'merged', token: display, id: this.vocab.get(merged) ?? id, n, weak });
    this.ev.onMerge(weak);
    this.emitChange();

    await this.tweens.wait(reduced ? 30 : 160);
    this.busy = false;
    if (this.pointer.inside) {
      const j = this.junctionAt(this.pointer.x, this.pointer.y);
      if (j !== null) this.select(j);
    }
    if (this.log.length >= this.opts.slots) setTimeout(() => !this.destroyed && this.ev.onSlotsExhausted(), 650);
  }

  private comboText(at: { x: number; y: number }, text: string, weak: boolean, n: number) {
    const t = this.makeLabel(text, weak ? 16 : Math.min(18 + n * 1.6, 36));
    t.anchor.set(0.5);
    t.tint = weak ? C.muted : C.gold;
    t.position.set(at.x, at.y - this.m.h * 0.6);
    this.fx.addChild(t);
    const y0 = t.y;
    this.tweens.add(
      this.opts.reducedMotion ? 500 : 750,
      (k) => {
        t.y = y0 - (this.opts.reducedMotion ? 0 : 36 * k);
        t.alpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        if (!this.opts.reducedMotion) t.scale.set(k < 0.15 ? 0.6 + (k / 0.15) * 0.5 : 1.1 - k * 0.1);
      },
      { ease: ease.linear, done: () => t.destroy() },
    );
  }

  private shake(amp: number, dur: number) {
    if (this.opts.reducedMotion) return;
    this.shakeAmp = amp;
    this.shakeDur = dur;
    this.shakeT = dur;
  }

  private emitChange() {
    const N = totalTokens(this.chunks);
    let longest = '';
    for (const [x, y] of this.log) if ((x + y).length > longest.length) longest = x + y;
    this.ev.onChange({
      N,
      used: this.log.length,
      fits: N <= this.win,
      log: [...this.log],
      longest: longest ? displayToken(longest, this.opts.rules).text : '',
    });
  }

  // ---------------------------------------------------------------- ajuda, reinício, vitória

  /** Pulso Térmico: por 3 s, cada bloco mostra a frequência do par mais comum em que participa. */
  heatPulse() {
    const stats = countPairs(this.chunks);
    const counts = new Map<TokenBlock, number>();
    for (const row of this.blocks) {
      for (let i = 0; i < row.length - 1; i++) {
        const c = stats.get(`${row[i].token}\u0000${row[i + 1].token}`)?.count ?? 0;
        counts.set(row[i], Math.max(counts.get(row[i]) ?? 0, c));
        counts.set(row[i + 1], Math.max(counts.get(row[i + 1]) ?? 0, c));
      }
    }
    const max = Math.max(1, ...counts.values());
    for (const f of this.flat) {
      const c = counts.get(f.block) ?? 0;
      f.block.setHeat(max > 1 ? Math.max(0, (c - 1) / (max - 1)) : 0);
    }
    this.heatUntil = this.time + 3;
    this.opts.sfx.pulse();
  }

  reset() {
    if (this.busy) return;
    this.tweens.clear();
    this.drag = null;
    this.suppressTap = false;
    this.chunks = this.initial;
    this.log = [];
    this.vocab = buildVocabIndex(this.opts.frozen ?? []);
    this.tube.clearChips();
    this.finished = false;
    this.selected = null;
    this.lens = null;
    this.badge.visible = false;
    this.buildBlocks();
    this.relayout(true);
    this.emitChange();
  }

  /**
   * Funde o par mais frequente (o que o BPE faria), se ele aparece pelo menos `minCount` vezes.
   * Usado pelo Laboratório e pelos testes automatizados. Diz se houve fusão.
   */
  /** Quantas vezes aparece o par mais frequente agora (0 se não há par). */
  bestPairCount(): number {
    return bestPair(this.chunks)?.count ?? 0;
  }

  async crushBest(minCount = 1): Promise<boolean> {
    const best = bestPair(this.chunks);
    if (!best || best.count < minCount || this.busy || this.finished || this.log.length >= this.opts.slots) return false;
    await this.crush(best.a, best.b);
    return true;
  }

  getLog(): Pair[] {
    return [...this.log];
  }

  lock() {
    this.finished = true;
    this.cancelDrag();
    this.clearSelection();
  }

  /** Vitória: os blocos giram e mostram os IDs numéricos que o modelo recebe. */
  async revealIds() {
    this.finished = true;
    this.cancelDrag();
    this.clearSelection();
    const reduced = this.opts.reducedMotion;
    const blocks = this.flat.map((f) => f.block);
    const stagger = Math.min(22, 900 / Math.max(1, blocks.length));
    await Promise.all(
      blocks.map(async (blk, i) => {
        if (!reduced) await this.tweens.wait(i * stagger);
        if (this.destroyed) return;
        if (!reduced) await this.tweens.run(80, (k) => (blk.scale.x = 1 - k), ease.inCubic);
        blk.setShown(String(tokenId(blk.token, this.vocab, this.opts.rules.byteLevel)));
        if (i % 4 === 0) this.opts.sfx.flip(i);
        if (!reduced) await this.tweens.run(110, (k) => (blk.scale.x = k), ease.outCubic);
        else blk.scale.x = 1;
      }),
    );
    if (!this.destroyed) this.relayout(false);
  }

  // ---------------------------------------------------------------- quadro a quadro

  private update(ms: number) {
    if (this.destroyed) return;
    const dt = Math.min(ms, 50) / 1000;
    this.time += dt;
    const reduced = this.opts.reducedMotion;
    this.tweens.step(ms);
    for (const row of this.blocks) for (const b of row) b.tick(dt, this.time, reduced);
    this.tube.step(dt, reduced);
    this.particles.step(dt);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeAmp * Math.max(0, this.shakeT / this.shakeDur);
      this.root.position.set((Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a);
    } else this.root.position.set(0, 0);
    if (this.clampFlash > 0) this.clampFlash -= dt;
    if (this.guideBoost > 0) this.guideBoost -= dt;
    if (this.heatUntil && this.time > this.heatUntil) {
      this.heatUntil = 0;
      for (const f of this.flat) f.block.setHeat(null);
    }
    this.drawLaser();
    this.drawClamps();
    this.drawLens(dt);
    this.drawGhost();
    this.drawNudge();
  }

  /** Jogada guiada: de tempos em tempos, o par indicado dá um tranco um na direção do outro. */
  private drawNudge() {
    for (const b of this.nudged) b.nudge = 0;
    this.nudged = [];
    if (!this.guide || this.busy || this.finished || this.drag?.moved || this.opts.reducedMotion) return;
    const s = this.guideJunction();
    const A = s === null ? undefined : this.flat[s]?.block;
    const B = s === null ? undefined : this.flat[s + 1]?.block;
    if (!A || !B) return;
    const p = (this.time % 1.6) / 1.6;
    if (p > 0.3) return;
    const amp = Math.max(4, this.m.gapX + 3) * Math.sin((p / 0.3) * Math.PI);
    A.nudge = amp;
    B.nudge = -amp * 0.5;
    this.nudged = [A, B];
  }

  private drawLaser() {
    const g = this.laserG;
    g.clear();
    if (!this.flowR || this.opts.window === null) return;
    const fits = this.flat.length <= this.win;
    const color = fits ? C.laserOk : C.laser;
    const y = this.laserLineY;
    const x0 = this.board.x - 12;
    const x1 = this.board.x + this.board.w + 12;
    const dash = 10;
    const gap = 6;
    const offset = this.opts.reducedMotion ? 0 : (this.time * 40) % (dash + gap);
    g.moveTo(x0, y).lineTo(x1, y).stroke({ width: 6, color, alpha: 0.12 });
    for (let x = x0 - dash - gap + offset; x < x1; x += dash + gap) {
      const a = Math.max(x0, x);
      const b = Math.min(x1, x + dash);
      if (b > a) g.moveTo(a, y).lineTo(b, y);
    }
    g.stroke({ width: 2, color, alpha: 0.95 });
  }

  private drawClamps() {
    const g = this.clampsG;
    g.clear();
    if (!this.flowR) return;
    const rows = this.flowR.rows;
    const { h, clampW } = this.m;
    for (let k = 1; k < this.flat.length; k++) {
      const prev = this.flat[k - 1];
      const cur = this.flat[k];
      if (prev.ci === cur.ci || rows[k] !== rows[k - 1]) continue;
      const hot = this.clampFlash > 0 && this.selected === k - 1;
      const right = prev.block.spring.x + prev.block.w;
      const x = (right + cur.block.spring.x) / 2;
      const yc = (prev.block.spring.y + cur.block.spring.y) / 2 + h / 2;
      const half = h * 0.36;
      const color = hot ? C.clampHot : C.clamp;
      g.moveTo(x, yc - half).lineTo(x, yc + half);
      g.moveTo(x - clampW * 0.35, yc - half).lineTo(x + clampW * 0.35, yc - half);
      g.moveTo(x - clampW * 0.35, yc + half).lineTo(x + clampW * 0.35, yc + half);
      g.stroke({ width: hot ? 2.5 : 1.5, color, alpha: hot ? 1 : 0.7 });
    }
    // grampo selecionado: destaque mesmo quando não piscando
    if (this.lens?.locked && this.selected !== null) {
      const a = this.flat[this.selected]?.block;
      const b = this.flat[this.selected + 1]?.block;
      if (a && b) {
        const x = (a.spring.x + a.w + b.spring.x) / 2;
        const y = a.spring.y + a.h / 2;
        g.circle(x, y, h * 0.55).stroke({ width: 2, color: C.clampHot, alpha: 0.8 });
      }
    }
  }

  private drawLens(dt: number) {
    const g = this.linesG;
    g.clear();
    const lens = this.lens;
    if (!lens || lens.locked || !lens.starts.length) return;
    const reduced = this.opts.reducedMotion;
    this.boltSeed += dt;
    const mids = lens.starts
      .map((s) => {
        const A = this.flat[s]?.block;
        const B = this.flat[s + 1]?.block;
        if (!A || !B) return null;
        return { x: (A.spring.x + A.w + B.spring.x) / 2, y: (A.spring.y + B.spring.y) / 2 + A.h / 2 };
      })
      .filter((p): p is { x: number; y: number } => p !== null);
    const jitter = reduced ? 0 : this.m.h * 0.35;
    const seed = Math.floor(this.boltSeed * 18);
    let rnd = seed * 9301 + 49297;
    const random = () => {
      rnd = (rnd * 9301 + 49297) % 233280;
      return rnd / 233280;
    };
    // raio em zigue-zague entre ocorrências consecutivas (mesmos pontos para o brilho e o núcleo)
    const bolts: Array<Array<{ x: number; y: number }>> = [];
    for (let i = 1; i < mids.length; i++) {
      const p = mids[i - 1];
      const q = mids[i];
      const steps = 7;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const pts = [p];
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const off = (random() * 2 - 1) * jitter;
        pts.push({ x: p.x + dx * t + nx * off, y: p.y + dy * t + ny * off });
      }
      pts.push(q);
      bolts.push(pts);
    }
    const trace = () => {
      for (const pts of bolts) {
        g.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
      }
    };
    if (bolts.length) {
      trace();
      g.stroke({ width: 7, color: C.lens, alpha: 0.22 });
      trace();
      g.stroke({ width: 2, color: C.lensCore, alpha: 0.9 });
    }
    for (const p of mids) g.circle(p.x, p.y, this.m.h * 0.16).fill({ color: C.lensCore, alpha: 0.95 });
    if (this.badge.visible && this.selected !== null) {
      const a = this.flat[this.selected]?.block;
      const b = this.flat[this.selected + 1]?.block;
      if (a && b) this.badge.position.set((a.spring.x + a.w + b.spring.x) / 2, Math.min(a.spring.y, b.spring.y) - 6);
    }
  }

  private drawGhost() {
    const g = this.ghost;
    g.clear();
    if (!this.guide || this.busy || this.finished) return;
    const s = this.guideJunction();
    if (s === null) return;
    const A = this.flat[s]?.block;
    const B = this.flat[s + 1]?.block;
    if (!A || !B) return;
    const x = (A.spring.x + A.w + B.spring.x) / 2;
    // Só a seta dourada: o Spotlight do tour já recorta o par. Ao clicar no par errado, ela cresce e quica.
    const pulse = this.opts.reducedMotion ? 0.5 : (Math.sin(this.time * 4) + 1) / 2;
    const boost = Math.max(0, this.guideBoost);
    const size = 1 + boost * 0.8;
    // quando a Lente está no par, a seta sobe para não cobrir o "×N"
    const lift = this.selected === s && this.badge.visible ? 20 : 0;
    const ty = Math.min(A.spring.y, B.spring.y) - 8 - lift - pulse * 6 - boost * 10;
    g.moveTo(x, ty)
      .lineTo(x - 7 * size, ty - 10 * size)
      .lineTo(x + 7 * size, ty - 10 * size)
      .closePath()
      .fill({ color: C.gold, alpha: 0.95 });
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.resizeObserver.disconnect();
    this.app.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.app.canvas.removeEventListener('pointercancel', this.cancelDrag);
    this.tweens.clear();
    this.app.destroy({ removeView: true }, { children: true });
  }
}
