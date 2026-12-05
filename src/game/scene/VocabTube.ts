import { Container, Graphics, type BitmapText } from 'pixi.js';
import { hasEmoji, tierOf } from '@/engine/encoding';
import type { Token } from '@/engine/types';
import { Spring2D } from '../motion';
import { C, TIER } from '../theme';
import type { LabelFactory } from './TokenBlock';

interface Chip {
  box: Container;
  spring: Spring2D;
  w: number;
}

/**
 * Tubo de Vocabulário: cada fusão vira uma peça `#256 an` que cai no tubo.
 * Vertical à direita no desktop; faixa horizontal embaixo no celular em retrato.
 */
export class VocabTube extends Container {
  private readonly frame = new Graphics();
  private readonly chipsLayer = new Container();
  private readonly mask_ = new Graphics();
  private chips: Chip[] = [];
  private header: BitmapText;
  private rect = { x: 0, y: 0, w: 0, h: 0 };
  vertical = true;
  private font = 13;

  constructor(
    private readonly makeLabel: LabelFactory,
    headerText: string,
  ) {
    super();
    this.header = makeLabel(headerText, 11);
    this.header.tint = C.muted;
    this.addChild(this.frame, this.header, this.chipsLayer, this.mask_);
    this.chipsLayer.mask = this.mask_;
  }

  setRect(x: number, y: number, w: number, h: number, vertical: boolean) {
    this.rect = { x, y, w, h };
    this.vertical = vertical;
    this.font = vertical ? 13 : 12;
    this.frame.clear();
    this.frame.roundRect(x, y, w, h, 10).fill({ color: C.panel, alpha: 0.85 }).stroke({ width: 1, color: C.frame });
    this.mask_.clear();
    const top = vertical ? 26 : 0;
    const left = vertical ? 0 : 78;
    this.mask_.rect(x + 2 + left, y + 2 + top, w - 4 - left, h - 4 - top).fill(0xffffff);
    this.header.style.fontSize = 11;
    this.header.anchor.set(vertical ? 0.5 : 0, 0.5);
    this.header.position.set(vertical ? x + w / 2 : x + 10, vertical ? y + 14 : y + h / 2);
    this.relayout(true);
  }

  setHeader(text: string) {
    this.header.text = text;
  }

  add(id: number, token: Token, display: string, from?: { x: number; y: number }) {
    const box = new Container();
    const t = TIER[tierOf(token)];
    const idLabel = this.makeLabel(`#${id}`, this.font - 2);
    idLabel.tint = C.muted;
    const tokLabel = this.makeLabel(display, this.font);
    tokLabel.tint = hasEmoji(display) ? 0xffffff : t.text;
    const pad = 6;
    const idW = idLabel.width + 4;
    const pillW = tokLabel.width + pad * 2;
    const h = this.font + 10;
    const w = idW + pillW + 4;
    const g = new Graphics();
    g.roundRect(idW, 0, pillW, h, h / 2).fill({ color: t.fill, alpha: 0.95 }).stroke({ width: 1.5, color: t.stroke });
    idLabel.anchor.set(0, 0.5);
    idLabel.position.set(0, h / 2);
    tokLabel.anchor.set(0.5);
    tokLabel.position.set(idW + pillW / 2, h / 2 + 1);
    box.addChild(g, idLabel, tokLabel);
    const spring = new Spring2D(from?.x ?? this.rect.x + 10, from?.y ?? this.rect.y);
    box.position.set(spring.x, spring.y);
    this.chipsLayer.addChild(box);
    this.chips.push({ box, spring, w });
    this.relayout(false);
  }

  clearChips() {
    for (const c of this.chips) c.box.destroy({ children: true });
    this.chips = [];
  }

  private relayout(snap: boolean) {
    const { x, y, w, h } = this.rect;
    const ch = this.font + 10;
    if (this.vertical) {
      // empilha de baixo para cima; as mais antigas sobem e somem pela máscara
      let cy = y + h - 8 - ch;
      for (let i = this.chips.length - 1; i >= 0; i--) {
        const c = this.chips[i];
        c.spring.set(x + Math.max(6, (w - c.w) / 2), cy, snap);
        cy -= ch + 5;
      }
    } else {
      let cx = x + w - 8;
      for (let i = this.chips.length - 1; i >= 0; i--) {
        const c = this.chips[i];
        cx -= c.w;
        c.spring.set(cx, y + (h - ch) / 2, snap);
        cx -= 8;
      }
    }
  }

  step(dt: number, reduced: boolean) {
    for (const c of this.chips) {
      if (reduced) c.spring.snap();
      else c.spring.step(dt, 180, 20);
      c.box.position.set(c.spring.x, c.spring.y);
    }
  }
}
