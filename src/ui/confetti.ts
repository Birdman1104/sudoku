import { Container, Graphics } from 'pixi.js';

interface ConfettiPiece {
  graphic: Graphics;
  vx: number;
  vy: number;
  vr: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  flipSpeed: number;
  flipPhase: number;
}

const CONFETTI_COLORS = [
  0x2563eb, // blue
  0x16a34a, // green
  0xf59e0b, // amber
  0xef4444, // red
  0xa855f7, // purple
  0xec4899, // pink
  0x06b6d4, // cyan
];

export class ConfettiSystem extends Container {
  private pieces: ConfettiPiece[] = [];
  private areaWidth = 430;
  private areaHeight = 790;
  private active = false;

  public start(width: number, height: number): void {
    this.clear();
    this.areaWidth = width;
    this.areaHeight = height;
    this.active = true;

    // Spawn an initial celebratory burst + falling stream
    const count = 95;
    for (let i = 0; i < count; i++) {
      const isBurst = i < 45;
      this.spawnPiece(isBurst);
    }
  }

  public stop(): void {
    this.active = false;
  }

  public clear(): void {
    this.active = false;
    for (const p of this.pieces) {
      p.graphic.destroy();
    }
    this.pieces = [];
    this.removeChildren();
  }

  public update(dt: number): void {
    if (!this.active) return;

    const gravity = 320;
    for (const p of this.pieces) {
      p.vy += gravity * dt;
      p.vy = Math.min(p.vy, 280);
      p.vx *= 1 - 0.6 * dt;

      p.swayPhase += p.swaySpeed * dt;
      p.flipPhase += p.flipSpeed * dt;

      p.graphic.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
      p.graphic.y += p.vy * dt;
      p.graphic.rotation += p.vr * dt;
      p.graphic.scale.y = Math.cos(p.flipPhase);

      // Recycle pieces that fall below the bottom
      if (p.graphic.y > this.areaHeight + 30) {
        p.graphic.x = Math.random() * this.areaWidth;
        p.graphic.y = -20 - Math.random() * 120;
        p.vx = (Math.random() - 0.5) * 60;
        p.vy = 60 + Math.random() * 110;
      }
    }
  }

  private spawnPiece(fromCenterBurst: boolean): void {
    const color =
      CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    const g = new Graphics();

    const shapeType = Math.random();
    if (shapeType < 0.7) {
      const w = 7 + Math.random() * 6;
      const h = 4 + Math.random() * 4;
      g.roundRect(-w / 2, -h / 2, w, h, 1.5).fill({ color });
    } else {
      const r = 3.5 + Math.random() * 3;
      g.circle(0, 0, r).fill({ color });
    }

    if (fromCenterBurst) {
      g.x = this.areaWidth * 0.5 + (Math.random() - 0.5) * 60;
      g.y = this.areaHeight * 0.35 + (Math.random() - 0.5) * 40;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const speed = 180 + Math.random() * 280;
      this.addChild(g);
      this.pieces.push({
        graphic: g,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        vr: (Math.random() - 0.5) * 8,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 2 + Math.random() * 3,
        swayAmp: 20 + Math.random() * 35,
        flipSpeed: 4 + Math.random() * 5,
        flipPhase: Math.random() * Math.PI * 2,
      });
    } else {
      g.x = Math.random() * this.areaWidth;
      g.y = -20 - Math.random() * this.areaHeight * 0.7;
      this.addChild(g);
      this.pieces.push({
        graphic: g,
        vx: (Math.random() - 0.5) * 50,
        vy: 50 + Math.random() * 120,
        vr: (Math.random() - 0.5) * 6,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 2 + Math.random() * 3,
        swayAmp: 25 + Math.random() * 40,
        flipSpeed: 3 + Math.random() * 5,
        flipPhase: Math.random() * Math.PI * 2,
      });
    }
  }
}
