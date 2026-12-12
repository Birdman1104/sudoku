import { Container, Graphics, Text } from 'pixi.js';
import { THEME } from '../theme';

export function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Draws a simple left chevron for Back button.
 */
export function drawBackIcon(g: Graphics, color: number): void {
  g.clear();
  g.moveTo(4, -7)
    .lineTo(-4, 0)
    .lineTo(4, 7)
    .stroke({ color, width: 2.4, cap: 'round', join: 'round' });
}

/**
 * Draws a celebratory trophy icon for the Win popup.
 */
export function drawTrophyIcon(g: Graphics, color: number): void {
  g.clear();
  // Cup body
  g.moveTo(-14, -14)
    .lineTo(14, -14)
    .lineTo(11, 2)
    .quadraticCurveTo(9, 10, 0, 10)
    .quadraticCurveTo(-9, 10, -11, 2)
    .closePath()
    .fill({ color });
  // Left handle
  g.moveTo(-14, -10)
    .quadraticCurveTo(-22, -10, -22, -2)
    .quadraticCurveTo(-22, 4, -12, 4)
    .stroke({ color, width: 3, cap: 'round' });
  // Right handle
  g.moveTo(14, -10)
    .quadraticCurveTo(22, -10, 22, -2)
    .quadraticCurveTo(22, 4, 12, 4)
    .stroke({ color, width: 3, cap: 'round' });
  // Stem & pedestal
  g.rect(-3, 10, 6, 8).fill({ color });
  g.roundRect(-12, 18, 24, 5, 2.5).fill({ color });
}

/**
 * Draws a gentle sad face icon for the Lose popup.
 */
export function drawSadFaceIcon(g: Graphics, color: number): void {
  g.clear();
  g.circle(0, 0, 22).stroke({ color, width: 3 });
  // Eyes
  g.circle(-7.5, -5, 2.6).fill({ color });
  g.circle(7.5, -5, 2.6).fill({ color });
  // Sad mouth arc
  g.arc(0, 13, 9, Math.PI * 1.18, Math.PI * 1.82, false).stroke({
    color,
    width: 3,
    cap: 'round',
  });
  // Small teardrop
  g.moveTo(-11, 1)
    .quadraticCurveTo(-13.5, 5, -11, 7)
    .quadraticCurveTo(-8.5, 5, -11, 1)
    .fill({ color: 0x60a5fa });
}

export interface PrimaryButtonOptions {
  label: string;
  width: number;
  height: number;
  bgColor?: number;
  hoverColor?: number;
  textColor?: number;
  fontSize?: number;
  radius?: number;
  onClick: () => void;
}

export function createPrimaryButton(opts: PrimaryButtonOptions): Container {
  const {
    label,
    width,
    height,
    bgColor = THEME.primary,
    hoverColor = THEME.primaryHover,
    textColor = 0xffffff,
    fontSize = 18,
    radius = 14,
    onClick,
  } = opts;

  const container = new Container();
  container.eventMode = 'static';
  container.cursor = 'pointer';

  const bg = new Graphics();
  const drawBg = (color: number) => {
    bg.clear();
    bg.roundRect(0, 0, width, height, radius).fill({ color });
  };
  drawBg(bgColor);
  container.addChild(bg);

  const text = new Text({
    text: label,
    style: {
      fontFamily: THEME.fontFamily,
      fontSize,
      fontWeight: '600',
      fill: textColor,
    },
  });
  text.anchor.set(0.5);
  text.position.set(width / 2, height / 2);
  container.addChild(text);

  container.on('pointerover', () => drawBg(hoverColor));
  container.on('pointerout', () => {
    drawBg(bgColor);
    container.scale.set(1);
  });
  container.on('pointerdown', () => {
    container.alpha = 0.9;
  });
  container.on('pointerup', () => {
    container.alpha = 1;
  });
  container.on('pointerupoutside', () => {
    container.alpha = 1;
  });
  container.on('pointertap', onClick);

  return container;
}
