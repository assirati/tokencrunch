/**
 * Efeitos sonoros sintetizados com Web Audio — nenhum arquivo de áudio.
 * O AudioContext só é criado/destravado num gesto do usuário (exigência dos navegadores).
 */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;

  unlock() {
    if (typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 0.4;
        this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || !this.master || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; to?: number; delay?: number } = {}) {
    const ctx = this.ready();
    if (!ctx) return;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.2, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master!);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private burst(dur: number, freq: number, gain: number, delay = 0) {
    const ctx = this.ready();
    if (!ctx || !this.noise) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq / 6), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master!);
    src.start(t0);
    src.stop(t0 + dur);
  }

  /** Lente: o tom sobe com o número de ocorrências do par. */
  tick(count: number) {
    this.tone(320 + Math.min(count, 14) * 70, 0.05, { type: 'triangle', gain: 0.06 });
  }

  crush(count: number) {
    const n = Math.min(count, 14);
    this.burst(0.18 + n * 0.015, 2400 + n * 150, 0.25 + n * 0.02);
    this.tone(180 + n * 40, 0.22, { type: 'square', gain: 0.07, to: 90 });
    this.tone(520 + n * 60, 0.25, { type: 'triangle', gain: 0.08, to: 900 + n * 80, delay: 0.03 });
  }

  weak() {
    this.tone(220, 0.15, { type: 'sine', gain: 0.07, to: 170 });
  }

  clang() {
    this.tone(880, 0.12, { type: 'square', gain: 0.05 });
    this.tone(1320, 0.18, { type: 'square', gain: 0.03, delay: 0.01 });
    this.burst(0.08, 5000, 0.1);
  }

  chip() {
    this.tone(1200, 0.06, { type: 'sine', gain: 0.05, to: 1600, delay: 0.12 });
  }

  step(i: number) {
    this.tone(440 + i * 45, 0.07, { type: 'triangle', gain: 0.07 });
  }

  flip(i: number) {
    this.tone(700 + (i % 8) * 30, 0.03, { type: 'sine', gain: 0.025 });
  }

  star(i: number) {
    const notes = [523.25, 659.25, 783.99];
    this.tone(notes[i] ?? 880, 0.35, { type: 'triangle', gain: 0.12 });
    this.tone((notes[i] ?? 880) * 2, 0.3, { type: 'sine', gain: 0.04, delay: 0.02 });
  }

  fail() {
    this.tone(330, 0.25, { type: 'triangle', gain: 0.08, to: 220 });
    this.tone(247, 0.35, { type: 'triangle', gain: 0.06, to: 165, delay: 0.12 });
  }

  pulse() {
    this.tone(160, 0.5, { type: 'sine', gain: 0.1, to: 320 });
  }

  click() {
    this.tone(900, 0.03, { type: 'square', gain: 0.03 });
  }
}

let shared: Sfx | null = null;
export function getSfx(): Sfx {
  shared ??= new Sfx();
  return shared;
}
