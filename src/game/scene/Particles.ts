import { Container, Graphics, Sprite, type Renderer, type Texture } from 'pixi.js';

interface P {
  s: Sprite;
  vx: number;
  vy: number;
  life: number;
  max: number;
  spin: number;
}

/** Faíscas reaproveitadas (pool), para o Crush não alocar nada no meio do jogo. */
export class Particles extends Container {
  private readonly texture: Texture;
  private readonly pool: Sprite[] = [];
  private live: P[] = [];

  constructor(renderer: Renderer) {
    super();
    const g = new Graphics().circle(8, 8, 8).fill(0xffffff);
    this.texture = renderer.generateTexture(g);
    g.destroy();
  }

  burst(x: number, y: number, n: number, colors: number[], power = 1) {
    for (let i = 0; i < n; i++) {
      const s = this.pool.pop() ?? new Sprite(this.texture);
      s.anchor.set(0.5);
      s.position.set(x, y);
      s.tint = colors[i % colors.length];
      const size = (0.12 + Math.random() * 0.28) * (0.8 + power * 0.3);
      s.scale.set(size);
      s.alpha = 1;
      s.visible = true;
      this.addChild(s);
      const a = Math.random() * Math.PI * 2;
      const speed = (80 + Math.random() * 260) * (0.7 + power * 0.25);
      const life = 0.35 + Math.random() * 0.45;
      this.live.push({ s, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60, life, max: life, spin: 0 });
    }
  }

  step(dt: number) {
    if (!this.live.length) return;
    const keep: P[] = [];
    for (const p of this.live) {
      p.life -= dt;
      if (p.life <= 0) {
        p.s.visible = false;
        this.removeChild(p.s);
        this.pool.push(p.s);
        continue;
      }
      p.vy += 420 * dt;
      p.vx *= 0.96;
      p.s.x += p.vx * dt;
      p.s.y += p.vy * dt;
      p.s.alpha = p.life / p.max;
      keep.push(p);
    }
    this.live = keep;
  }

  override destroy() {
    this.texture.destroy(true);
    super.destroy({ children: true });
  }
}
