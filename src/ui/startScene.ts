import { Container, Graphics, Text } from 'pixi.js';
import { DIFFICULTIES, Difficulty, DifficultyConfig } from '../types';
import { THEME } from '../theme';
import { createPrimaryButton } from './components';

export const DESIGN_WIDTH = 430;
export const DESIGN_HEIGHT = 790;

export class StartScene extends Container {
  private selectedDifficulty: Difficulty = 'easy';
  private cardViews = new Map<
    Difficulty,
    { container: Container; bg: Graphics; radio: Graphics; config: DifficultyConfig }
  >();

  constructor(onPlay: (difficulty: Difficulty) => void) {
    super();

    this.buildLogo();
    this.buildTitle();
    this.buildDifficultySelector();
    this.buildPlayButton(onPlay);
  }

  private buildLogo(): void {
    const logoContainer = new Container();
    logoContainer.position.set(DESIGN_WIDTH / 2 - 42, 68);

    const size = 84;
    const bg = new Graphics();
    bg.roundRect(0, 0, size, size, 20).fill({ color: THEME.primary });
    logoContainer.addChild(bg);

    const inner = new Graphics();
    const pad = 12;
    const innerSize = size - pad * 2;
    inner
      .roundRect(pad, pad, innerSize, innerSize, 8)
      .fill({ color: 0xffffff });

    // Mini 3x3 grid lines
    const step = innerSize / 3;
    for (let i = 1; i <= 2; i++) {
      inner
        .moveTo(pad + step * i, pad)
        .lineTo(pad + step * i, pad + innerSize)
        .stroke({ color: THEME.gridThin, width: 1.5 });
      inner
        .moveTo(pad, pad + step * i)
        .lineTo(pad + innerSize, pad + step * i)
        .stroke({ color: THEME.gridThin, width: 1.5 });
    }
    logoContainer.addChild(inner);

    const sampleDigits: Array<{ r: number; c: number; n: string; color: number }> = [
      { r: 0, c: 0, n: '9', color: THEME.textPrimary },
      { r: 1, c: 1, n: '4', color: THEME.primary },
      { r: 2, c: 2, n: '7', color: THEME.textPrimary },
    ];
    for (const d of sampleDigits) {
      const t = new Text({
        text: d.n,
        style: {
          fontFamily: THEME.fontFamily,
          fontSize: 15,
          fontWeight: '700',
          fill: d.color,
        },
      });
      t.anchor.set(0.5);
      t.position.set(pad + step * (d.c + 0.5), pad + step * (d.r + 0.5));
      logoContainer.addChild(t);
    }

    this.addChild(logoContainer);
  }

  private buildTitle(): void {
    const title = new Text({
      text: 'Sudoku',
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 40,
        fontWeight: '800',
        fill: THEME.textPrimary,
        letterSpacing: -0.5,
      },
    });
    title.anchor.set(0.5, 0);
    title.position.set(DESIGN_WIDTH / 2, 168);
    this.addChild(title);

    const subtitle = new Text({
      text: 'Classic 9×9 Puzzle · Choose your difficulty',
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 14,
        fontWeight: '500',
        fill: THEME.textSecondary,
      },
    });
    subtitle.anchor.set(0.5, 0);
    subtitle.position.set(DESIGN_WIDTH / 2, 220);
    this.addChild(subtitle);
  }

  private buildDifficultySelector(): void {
    const cardW = 350;
    const cardH = 68;
    const gap = 14;
    const startX = (DESIGN_WIDTH - cardW) / 2;
    const startY = 276;

    DIFFICULTIES.forEach((config, index) => {
      const y = startY + index * (cardH + gap);
      const card = new Container();
      card.position.set(startX, y);
      card.eventMode = 'static';
      card.cursor = 'pointer';

      const bg = new Graphics();
      card.addChild(bg);

      // Accent dot on the left
      const dot = new Graphics();
      dot.circle(26, cardH / 2, 6).fill({ color: config.accentColor });
      card.addChild(dot);

      const label = new Text({
        text: config.label,
        style: {
          fontFamily: THEME.fontFamily,
          fontSize: 18,
          fontWeight: '700',
          fill: THEME.textPrimary,
        },
      });
      label.anchor.set(0, 0.5);
      label.position.set(46, cardH / 2 - 9);
      card.addChild(label);

      const desc = new Text({
        text: `9×9 board · ${config.description}`,
        style: {
          fontFamily: THEME.fontFamily,
          fontSize: 13,
          fontWeight: '500',
          fill: THEME.textSecondary,
        },
      });
      desc.anchor.set(0, 0.5);
      desc.position.set(46, cardH / 2 + 12);
      card.addChild(desc);

      const radio = new Graphics();
      radio.position.set(cardW - 30, cardH / 2);
      card.addChild(radio);

      card.on('pointertap', () => {
        this.selectedDifficulty = config.id;
        this.refreshCards();
      });

      this.cardViews.set(config.id, { container: card, bg, radio, config });
      this.addChild(card);
    });

    this.refreshCards();
  }

  private refreshCards(): void {
    const cardW = 350;
    const cardH = 68;

    for (const [id, view] of this.cardViews) {
      const isSelected = id === this.selectedDifficulty;
      view.bg.clear();
      view.bg
        .roundRect(0, 0, cardW, cardH, 16)
        .fill({ color: isSelected ? THEME.primaryLight : THEME.bgCard })
        .stroke({
          color: isSelected ? THEME.primary : THEME.btnCircleBorder,
          width: isSelected ? 2.5 : 1.5,
        });

      view.radio.clear();
      if (isSelected) {
        view.radio
          .circle(0, 0, 10)
          .fill({ color: THEME.primary })
          .circle(0, 0, 4)
          .fill({ color: 0xffffff });
      } else {
        view.radio
          .circle(0, 0, 10)
          .stroke({ color: THEME.gridThin, width: 2 });
      }
    }
  }

  private buildPlayButton(onPlay: (difficulty: Difficulty) => void): void {
    const btnW = 350;
    const btnH = 58;
    const btn = createPrimaryButton({
      label: 'Play',
      width: btnW,
      height: btnH,
      fontSize: 20,
      radius: 16,
      onClick: () => onPlay(this.selectedDifficulty),
    });
    btn.position.set((DESIGN_WIDTH - btnW) / 2, 622);
    this.addChild(btn);
  }
}
