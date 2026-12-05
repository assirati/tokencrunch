import { BitmapText, Container, Graphics } from 'pixi.js';
import { displayToken, hasEmoji, tierOf } from '@/engine/encoding';
import type { DisplayRules, Token } from '@/engine/types';
import type { Metrics } from '../layout';
import { blockWidth } from '../layout';
import { Spring2D } from '../motion';
import { C, lerpColor, TIER } from '../theme';

export interface LabelFactory {
  (text: string, size: number): BitmapText;
}

/** Cápsula de um token: fundo arredondado + brilho + texto monoespaçado. */
export class TokenBlock extends Container {
  readonly token: Token;
  readonly display: string;
  readonly rawBytes: boolean;
  readonly tier: 0 | 1 | 2 | 3;
  readonly spring = new Spring2D();
  w = 0;
  h = 0;
  /** Texto mostrado (o token ou, na vitória, o ID). */
  shown: string;
  overflow = false;
  /** 0–1: Lente de Inspeção acesa sobre este bloco. */
  highlight = 0;
  highlightTarget = 0;
  /** null = cor normal; 0–1 = Pulso Térmico. */
  heat: number | null = null;
  /** Deslocamento horizontal fora da mola (o "tranco" que ensina o arrasto na jogada guiada). */
  nudge = 0;

  private readonly bg = new Graphics();
  private readonly glow = new Graphics();
  private caption: BitmapText;
  private m: Metrics | null = null;

  /** `prev`: o token anterior no trecho, que decide como aparece um byte de continuação sozinho. */
  constructor(token: Token, rules: DisplayRules, makeLabel: LabelFactory, prev?: Token) {
    super();
    this.token = token;
    const d = displayToken(token, rules, prev);
    this.display = d.text;
    this.rawBytes = d.rawBytes;
    this.shown = d.text;
    this.tier = tierOf(token);
    this.caption = makeLabel(this.shown, 16);
    this.caption.anchor.set(0.5);
    this.addChild(this.glow, this.bg, this.caption);
    this.glow.alpha = 0;
  }

  get chars() {
    return [...this.shown].length;
  }

  setMetrics(m: Metrics) {
    this.m = m;
    this.w = blockWidth(this.chars, m);
    this.h = m.h;
    this.caption.style.fontSize = m.font;
    this.caption.position.set(this.w / 2, this.h / 2 + 1);
    this.pivot.set(this.w / 2, this.h / 2);
    this.redraw();
  }

  setShown(text: string) {
    this.shown = text;
    this.caption.text = text;
    if (this.m) this.setMetrics(this.m);
  }

  setOverflow(v: boolean) {
    if (v === this.overflow) return;
    this.overflow = v;
    this.redraw();
  }

  setHeat(v: number | null) {
    this.heat = v;
    this.redraw();
  }

  redraw() {
    if (!this.m) return;
    const { w, h } = this;
    const r = h / 2;
    const t = TIER[this.tier];
    let fill: number = t.fill;
    let stroke: number = t.stroke;
    let text: number = t.text;
    let fillAlpha = 0.92;
    if (this.heat !== null) {
      fill = lerpColor(C.heatCold, C.heatHot, this.heat);
      stroke = 0xffffff;
      text = 0xffffff;
    } else if (this.overflow) {
      fill = C.overflowFill;
      stroke = C.overflowStroke;
      text = C.overflowText;
      fillAlpha = 1;
    } else if (this.rawBytes) {
      stroke = C.byte;
      fillAlpha = 0.55;
    }
    // A cor do texto tinge o glifo inteiro: num emoji colorido, uma cor escura vira silhueta preta.
    if (!this.overflow && hasEmoji(this.shown)) text = 0xffffff;
    this.bg.clear();
    this.bg.roundRect(0, 0, w, h, r).fill({ color: fill, alpha: fillAlpha }).stroke({ width: t.border, color: stroke, alpha: 0.95 });
    // brilho superior (efeito de cápsula)
    this.bg.roundRect(3, 2, Math.max(0, w - 6), h * 0.38, r * 0.8).fill({ color: 0xffffff, alpha: this.overflow ? 0.04 : 0.13 });
    this.caption.tint = text;
    this.caption.alpha = this.display === '▁' && this.shown === '▁' ? 0.55 : 1;

    this.glow.clear();
    this.glow.roundRect(-4, -4, w + 8, h + 8, r + 4).stroke({ width: 3, color: C.lens, alpha: 0.9 });
    this.glow.roundRect(-8, -8, w + 16, h + 16, r + 8).stroke({ width: 4, color: C.lens, alpha: 0.25 });
  }

  /** Atualização por quadro: mola, brilho pulsante da Lente. */
  tick(dt: number, time: number, reduced: boolean) {
    if (reduced) this.spring.snap();
    else this.spring.step(dt);
    this.position.set(this.spring.x + this.w / 2 + this.nudge, this.spring.y + this.h / 2);
    this.highlight += (this.highlightTarget - this.highlight) * Math.min(1, dt * 14);
    this.glow.alpha = this.highlight * (reduced ? 1 : 0.75 + 0.25 * Math.sin(time * 9));
  }
}
