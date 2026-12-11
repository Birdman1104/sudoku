import { Container, Graphics, Text } from 'pixi.js';
import { Difficulty, DIFFICULTIES } from '../types';
import { THEME } from '../theme';
import {
  createPrimaryButton,
  drawSadFaceIcon,
  drawTrophyIcon,
  formatTime,
} from './components';
import { ConfettiSystem } from './confetti';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from './startScene';

export interface EndModalOptions {
  won: boolean;
  difficulty: Difficulty;
  elapsedSeconds: number;
  mistakes: number;
  maxMistakes: number;
  onMainMenu: () => void;
}

export class EndModal extends Container {
  private confetti: ConfettiSystem | null = null;

  constructor(opts: EndModalOptions) {
    super();

    // Dimmed backdrop covering the full logical screen
    const backdrop = new Graphics();
    backdrop
      .rect(-600, -600, DESIGN_WIDTH + 1200, DESIGN_HEIGHT + 1200)
      .fill({ color: opts.won ? 0x0f172a : 0x1e293b, alpha: opts.won ? 0.45 : 0.6 });
    backdrop.eventMode = 'static'; // block clicks behind modal
    this.addChild(backdrop);

    // Card container
    const cardW = 340;
    const cardH = 385;
    const cardX = (DESIGN_WIDTH - cardW) / 2;
    const cardY = (DESIGN_HEIGHT - cardH) / 2;

    const card = new Container();
    card.position.set(cardX, cardY);

    const cardBg = new Graphics();
    cardBg
      .roundRect(0, 0, cardW, cardH, 24)
      .fill({ color: opts.won ? 0xffffff : 0xf1f5f9 })
      .stroke({
        color: opts.won ? 0xdbeafe : 0xcbd5e1,
        width: 2,
      });
    card.addChild(cardBg);

    // Top emblem circle
    const emblemBg = new Graphics();
    emblemBg
      .circle(cardW / 2, 68, 40)
      .fill({ color: opts.won ? THEME.winBgLight : THEME.loseBgLight });
    card.addChild(emblemBg);

    const icon = new Graphics();
    icon.position.set(cardW / 2, 68);
    if (opts.won) {
      drawTrophyIcon(icon, THEME.winAccent);
    } else {
      drawSadFaceIcon(icon, THEME.loseAccent);
    }
    card.addChild(icon);

    // Title
    const title = new Text({
      text: opts.won ? 'You Win!' : 'Game Over',
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 30,
        fontWeight: '800',
        fill: opts.won ? THEME.textPrimary : 0x334155,
      },
    });
    title.anchor.set(0.5, 0);
    title.position.set(cardW / 2, 122);
    card.addChild(title);

    // Message
    const message = new Text({
      text: opts.won
        ? 'Brilliant work! Every cell is solved.'
        : 'You made 3 mistakes. Better luck next time!',
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 14,
        fontWeight: '500',
        fill: THEME.textSecondary,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: cardW - 56,
      },
    });
    message.anchor.set(0.5, 0);
    message.position.set(cardW / 2, 162);
    card.addChild(message);

    // Stats box
    const statsBg = new Graphics();
    statsBg
      .roundRect(24, 212, cardW - 48, 76, 14)
      .fill({ color: opts.won ? THEME.bgSubtle : 0xe2e8f0 });
    card.addChild(statsBg);

    const diffLabel =
      DIFFICULTIES.find((d) => d.id === opts.difficulty)?.label ??
      opts.difficulty;

    const stats: Array<{ label: string; value: string }> = [
      { label: 'Difficulty', value: diffLabel },
      { label: 'Time', value: formatTime(opts.elapsedSeconds) },
      { label: 'Mistakes', value: `${opts.mistakes}/${opts.maxMistakes}` },
    ];

    const colW = (cardW - 48) / 3;
    stats.forEach((st, idx) => {
      const cx = 24 + colW * (idx + 0.5);
      const valText = new Text({
        text: st.value,
        style: {
          fontFamily: THEME.fontFamily,
          fontSize: 17,
          fontWeight: '700',
          fill:
            !opts.won && idx === 2 ? THEME.loseDanger : THEME.textPrimary,
        },
      });
      valText.anchor.set(0.5);
      valText.position.set(cx, 238);
      card.addChild(valText);

      const lblText = new Text({
        text: st.label,
        style: {
          fontFamily: THEME.fontFamily,
          fontSize: 12,
          fontWeight: '500',
          fill: THEME.textSecondary,
        },
      });
      lblText.anchor.set(0.5);
      lblText.position.set(cx, 264);
      card.addChild(lblText);
    });

    // Main Menu button
    const btn = createPrimaryButton({
      label: 'Back to Main Menu',
      width: cardW - 48,
      height: 52,
      bgColor: opts.won ? THEME.primary : 0x475569,
      hoverColor: opts.won ? THEME.primaryHover : 0x334155,
      fontSize: 16,
      radius: 14,
      onClick: opts.onMainMenu,
    });
    btn.position.set(24, 308);
    card.addChild(btn);

    this.addChild(card);

    // Confetti flying over the win modal!
    if (opts.won) {
      this.confetti = new ConfettiSystem();
      this.confetti.start(DESIGN_WIDTH, DESIGN_HEIGHT);
      this.addChild(this.confetti);
    }
  }

  public update(dt: number): void {
    this.confetti?.update(dt);
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.confetti?.clear();
    super.destroy(options);
  }
}
