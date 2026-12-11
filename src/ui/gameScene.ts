import { Container, Graphics, Text } from 'pixi.js';
import { Difficulty, DIFFICULTIES } from '../types';
import { THEME } from '../theme';
import { GameState } from '../engine/gameState';
import {
  createPrimaryButton,
  drawBackIcon,
  drawEraseIcon,
  drawHintIcon,
  drawNotesIcon,
  drawUndoIcon,
  formatTime,
} from './components';
import { EndModal } from './endModal';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from './startScene';

const CELL_SIZE = 44;
const BOARD_SIZE = CELL_SIZE * 9; // 396
const BOARD_X = (DESIGN_WIDTH - BOARD_SIZE) / 2; // 17
const BOARD_Y = 98;

interface CellView {
  valueText: Text;
  noteTexts: Text[];
}

interface NumberBtnView {
  container: Container;
  bg: Graphics;
  label: Text;
}

export class GameScene extends Container {
  private readonly state: GameState;
  private readonly onMainMenu: () => void;

  private timerText!: Text;
  private mistakesText!: Text;
  private timerAccumulator = 0;

  // Board layers
  private cellBgLayer = new Graphics();
  private notesGridLayer = new Graphics();
  private gridLinesLayer = new Graphics();
  private cellViews: CellView[][] = [];

  // Action buttons
  private undoBtnCircle!: Graphics;
  private undoIcon!: Graphics;
  private notesBtnCircle!: Graphics;
  private notesIcon!: Graphics;
  private notesBadgeBg!: Graphics;
  private notesBadgeText!: Text;

  // Number pad
  private numberBtns: NumberBtnView[] = [];

  // Hint card overlay (below board so board remains fully visible)
  private hintCardContainer = new Container();

  // Win / Lose modal
  private endModal: EndModal | null = null;

  // Keyboard listener reference for cleanup
  private readonly keyHandler: (e: KeyboardEvent) => void;

  constructor(difficulty: Difficulty, onMainMenu: () => void) {
    super();
    this.state = new GameState(difficulty);
    this.onMainMenu = onMainMenu;

    this.buildHeader();
    this.buildBoard();
    this.buildActionButtons();
    this.buildNumberPad();
    this.addChild(this.hintCardContainer);

    this.keyHandler = (e: KeyboardEvent) => this.handleKeyDown(e);
    window.addEventListener('keydown', this.keyHandler);

    this.renderBoard();
    this.renderControls();
  }

  public update(dt: number): void {
    if (this.state.status === 'playing') {
      this.timerAccumulator += dt;
      if (this.timerAccumulator >= 1) {
        const whole = Math.floor(this.timerAccumulator);
        this.timerAccumulator -= whole;
        this.state.elapsedSeconds += whole;
        this.timerText.text = formatTime(this.state.elapsedSeconds);
      }
    }

    if (this.endModal) {
      this.endModal.update(dt);
    }
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    window.removeEventListener('keydown', this.keyHandler);
    super.destroy(options);
  }

  private buildHeader(): void {
    // Back button
    const backBtn = new Container();
    backBtn.position.set(BOARD_X + 18, 36);
    backBtn.eventMode = 'static';
    backBtn.cursor = 'pointer';

    const backBg = new Graphics();
    backBg
      .circle(0, 0, 18)
      .fill({ color: THEME.bgCard })
      .stroke({ color: THEME.btnCircleBorder, width: 1.5 });
    backBtn.addChild(backBg);

    const backIcon = new Graphics();
    drawBackIcon(backIcon, THEME.textSecondary);
    backBtn.addChild(backIcon);
    backBtn.on('pointertap', () => this.onMainMenu());
    this.addChild(backBtn);

    // Difficulty pill on right
    const diffCfg =
      DIFFICULTIES.find((d) => d.id === this.state.difficulty) ??
      DIFFICULTIES[0];
    const pill = new Container();
    const pillText = new Text({
      text: diffCfg.label,
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 12,
        fontWeight: '700',
        fill: diffCfg.accentColor,
      },
    });
    pillText.anchor.set(0.5);
    const pillW = pillText.width + 20;
    const pillH = 26;
    const pillBg = new Graphics();
    pillBg
      .roundRect(-pillW / 2, -pillH / 2, pillW, pillH, 13)
      .fill({ color: 0xffffff })
      .stroke({ color: THEME.btnCircleBorder, width: 1.5 });
    pill.addChild(pillBg, pillText);
    pill.position.set(BOARD_X + BOARD_SIZE - pillW / 2, 36);
    this.addChild(pill);

    // Timer centered at top
    this.timerText = new Text({
      text: '00:00',
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 30,
        fontWeight: '600',
        fill: THEME.textPrimary,
        letterSpacing: 1,
      },
    });
    this.timerText.anchor.set(0.5, 0);
    this.timerText.position.set(DESIGN_WIDTH / 2, 18);
    this.addChild(this.timerText);

    // Mistakes label directly below timer
    this.mistakesText = new Text({
      text: `Mistakes: 0/${this.state.maxMistakes}`,
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 13,
        fontWeight: '600',
        fill: THEME.textSecondary,
      },
    });
    this.mistakesText.anchor.set(0.5, 0);
    this.mistakesText.position.set(DESIGN_WIDTH / 2, 66);
    this.addChild(this.mistakesText);
  }

  private buildBoard(): void {
    const boardContainer = new Container();
    boardContainer.position.set(BOARD_X, BOARD_Y);

    // Rounded mask so cell background fills clip cleanly to rounded corners
    const boardMask = new Graphics();
    boardMask.roundRect(0, 0, BOARD_SIZE, BOARD_SIZE, 10).fill({ color: 0xffffff });
    boardContainer.addChild(boardMask);

    const clippedContent = new Container();
    clippedContent.mask = boardMask;
    clippedContent.addChild(this.cellBgLayer);
    clippedContent.addChild(this.notesGridLayer);
    boardContainer.addChild(clippedContent);

    // Create interactive cell containers & text nodes
    const textLayer = new Container();
    for (let r = 0; r < 9; r++) {
      const rowViews: CellView[] = [];
      for (let c = 0; c < 9; c++) {
        const cx = c * CELL_SIZE;
        const cy = r * CELL_SIZE;

        // Invisible hit area for crisp pointer selection
        const hit = new Graphics();
        hit
          .rect(cx, cy, CELL_SIZE, CELL_SIZE)
          .fill({ color: 0xffffff, alpha: 0.001 });
        hit.eventMode = 'static';
        hit.cursor = 'pointer';
        hit.on('pointertap', () => {
          this.state.selectCell(r, c);
          this.renderBoard();
        });
        textLayer.addChild(hit);

        const valueText = new Text({
          text: '',
          style: {
            fontFamily: THEME.fontFamily,
            fontSize: 27,
            fontWeight: '500',
            fill: THEME.textPrimary,
          },
        });
        valueText.anchor.set(0.5);
        valueText.position.set(cx + CELL_SIZE / 2, cy + CELL_SIZE / 2);
        valueText.eventMode = 'none';
        textLayer.addChild(valueText);

        // 9 note texts arranged in a 3x3 sub-grid (1=top-left .. 9=bottom-right)
        const noteTexts: Text[] = [];
        const subStep = CELL_SIZE / 3;
        for (let n = 1; n <= 9; n++) {
          const idx = n - 1;
          const sr = Math.floor(idx / 3);
          const sc = idx % 3;
          const nt = new Text({
            text: String(n),
            style: {
              fontFamily: THEME.fontFamily,
              fontSize: 10,
              fontWeight: '600',
              fill: THEME.textNote,
            },
          });
          nt.anchor.set(0.5);
          nt.position.set(cx + subStep * (sc + 0.5), cy + subStep * (sr + 0.5));
          nt.visible = false;
          nt.eventMode = 'none';
          textLayer.addChild(nt);
          noteTexts.push(nt);
        }

        rowViews.push({ valueText, noteTexts });
      }
      this.cellViews.push(rowViews);
    }

    boardContainer.addChild(textLayer);
    boardContainer.addChild(this.gridLinesLayer);
    this.drawGridLines();

    this.addChild(boardContainer);
  }

  private drawGridLines(): void {
    const g = this.gridLinesLayer;
    g.clear();

    // Thin inner lines
    for (let i = 1; i < 9; i++) {
      if (i % 3 === 0) continue;
      const pos = i * CELL_SIZE;
      g.moveTo(pos, 0)
        .lineTo(pos, BOARD_SIZE)
        .stroke({ color: THEME.gridThin, width: 1 });
      g.moveTo(0, pos)
        .lineTo(BOARD_SIZE, pos)
        .stroke({ color: THEME.gridThin, width: 1 });
    }

    // Thick 3x3 box divider lines
    for (let i = 3; i < 9; i += 3) {
      const pos = i * CELL_SIZE;
      g.moveTo(pos, 0)
        .lineTo(pos, BOARD_SIZE)
        .stroke({ color: THEME.gridThick, width: 2 });
      g.moveTo(0, pos)
        .lineTo(BOARD_SIZE, pos)
        .stroke({ color: THEME.gridThick, width: 2 });
    }

    // Outer rounded border
    g.roundRect(0, 0, BOARD_SIZE, BOARD_SIZE, 10).stroke({
      color: THEME.boardBorder,
      width: 2.2,
    });
  }

  private buildActionButtons(): void {
    const btnY = 556;
    const radius = 29;
    const spacing = BOARD_SIZE / 4;

    const actions: Array<{
      id: 'undo' | 'erase' | 'notes' | 'hint';
      label: string;
      onClick: () => void;
    }> = [
      { id: 'undo', label: 'Undo', onClick: () => this.onUndo() },
      { id: 'erase', label: 'Erase', onClick: () => this.onErase() },
      { id: 'notes', label: 'Notes', onClick: () => this.onToggleNotes() },
      { id: 'hint', label: 'Hint', onClick: () => this.onHint() },
    ];

    actions.forEach((act, idx) => {
      const cx = BOARD_X + spacing * (idx + 0.5);
      const container = new Container();
      container.position.set(cx, btnY);
      container.eventMode = 'static';
      container.cursor = 'pointer';

      const circle = new Graphics();
      circle
        .circle(0, 0, radius)
        .fill({ color: THEME.btnCircleBg })
        .stroke({ color: THEME.btnCircleBorder, width: 1.5 });
      container.addChild(circle);

      const icon = new Graphics();
      if (act.id === 'undo') {
        drawUndoIcon(icon, THEME.btnIcon);
        this.undoBtnCircle = circle;
        this.undoIcon = icon;
      } else if (act.id === 'erase') {
        drawEraseIcon(icon, THEME.btnIcon);
      } else if (act.id === 'notes') {
        drawNotesIcon(icon, THEME.btnIcon);
        this.notesBtnCircle = circle;
        this.notesIcon = icon;
      } else {
        drawHintIcon(icon, THEME.btnIcon);
      }
      container.addChild(icon);

      // On/Off badge on the Notes button (matching screenshot)
      if (act.id === 'notes') {
        this.notesBadgeBg = new Graphics();
        this.notesBadgeBg.position.set(16, 20);
        container.addChild(this.notesBadgeBg);

        this.notesBadgeText = new Text({
          text: 'Off',
          style: {
            fontFamily: THEME.fontFamily,
            fontSize: 10,
            fontWeight: '700',
            fill: THEME.badgeOffText,
          },
        });
        this.notesBadgeText.anchor.set(0.5);
        this.notesBadgeText.position.set(16, 20);
        container.addChild(this.notesBadgeText);
      }

      const lbl = new Text({
        text: act.label,
        style: {
          fontFamily: THEME.fontFamily,
          fontSize: 13,
          fontWeight: '500',
          fill: THEME.btnLabel,
        },
      });
      lbl.anchor.set(0.5, 0);
      lbl.position.set(0, radius + 10);
      container.addChild(lbl);

      container.on('pointerdown', () => {
        container.scale.set(0.94);
      });
      container.on('pointerup', () => {
        container.scale.set(1);
      });
      container.on('pointerupoutside', () => {
        container.scale.set(1);
      });
      container.on('pointertap', act.onClick);

      this.addChild(container);
    });
  }

  private buildNumberPad(): void {
    const padY = 678;
    const itemW = BOARD_SIZE / 9;
    const itemH = 62;

    for (let num = 1; num <= 9; num++) {
      const idx = num - 1;
      const cx = BOARD_X + itemW * (idx + 0.5);

      const container = new Container();
      container.position.set(cx, padY);
      container.eventMode = 'static';
      container.cursor = 'pointer';

      const bg = new Graphics();
      bg.roundRect(-itemW / 2 + 2, -itemH / 2, itemW - 4, itemH, 10).fill({
        color: 0xffffff,
        alpha: 0.001,
      });
      container.addChild(bg);

      const label = new Text({
        text: String(num),
        style: {
          fontFamily: THEME.fontFamily,
          fontSize: 38,
          fontWeight: '500',
          fill: THEME.primary,
        },
      });
      label.anchor.set(0.5);
      container.addChild(label);

      container.on('pointerover', () => {
        if (container.eventMode !== 'static') return;
        bg.clear();
        bg.roundRect(-itemW / 2 + 2, -itemH / 2, itemW - 4, itemH, 10).fill({
          color: THEME.primaryLight,
        });
      });
      container.on('pointerout', () => {
        bg.clear();
        bg.roundRect(-itemW / 2 + 2, -itemH / 2, itemW - 4, itemH, 10).fill({
          color: 0xffffff,
          alpha: 0.001,
        });
        container.scale.set(1);
      });
      container.on('pointerdown', () => {
        container.scale.set(0.9);
      });
      container.on('pointerup', () => {
        container.scale.set(1);
      });
      container.on('pointerupoutside', () => {
        container.scale.set(1);
      });
      container.on('pointertap', () => this.onNumberInput(num));

      this.numberBtns.push({ container, bg, label });
      this.addChild(container);
    }
  }

  private renderBoard(): void {
    const sel = this.state.selectedCell;
    const selectedValue =
      sel !== null ? this.state.cells[sel.row][sel.col].value : 0;
    const hint = this.state.activeHint;

    const hintUnitKeys = new Set<string>();
    if (hint) {
      for (const p of hint.highlightUnit) {
        hintUnitKeys.add(`${p.row},${p.col}`);
      }
    }

    this.cellBgLayer.clear();
    this.notesGridLayer.clear();

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = this.state.cells[r][c];
        const view = this.cellViews[r][c];
        const x = c * CELL_SIZE;
        const y = r * CELL_SIZE;

        // Determine cell background highlight color
        const isSelected = sel !== null && sel.row === r && sel.col === c;
        const isPeer =
          sel !== null &&
          !isSelected &&
          (sel.row === r ||
            sel.col === c ||
            (Math.floor(sel.row / 3) === Math.floor(r / 3) &&
              Math.floor(sel.col / 3) === Math.floor(c / 3)));
        const isSameValue =
          selectedValue !== 0 && cell.value === selectedValue && !isSelected;
        const isHintTarget =
          hint !== null && hint.row === r && hint.col === c;
        const isHintUnit = hint !== null && hintUnitKeys.has(`${r},${c}`);

        let bgColor: number = THEME.cellDefault;
        if (isHintTarget) {
          bgColor = THEME.cellHintTarget;
        } else if (cell.isError) {
          bgColor = THEME.cellErrorBg;
        } else if (isSelected) {
          bgColor = THEME.cellSelected;
        } else if (isSameValue) {
          bgColor = THEME.cellSameValue;
        } else if (isHintUnit) {
          bgColor = THEME.cellHintUnit;
        } else if (isPeer) {
          bgColor = THEME.cellPeer;
        }

        this.cellBgLayer
          .rect(x, y, CELL_SIZE, CELL_SIZE)
          .fill({ color: bgColor });

        // When in Notes mode, divide empty cells into a subtle 3x3 mini-grid
        if (this.state.notesMode && cell.value === 0) {
          const sub = CELL_SIZE / 3;
          const lineColor = isSelected ? 0x60a5fa : 0xe2e8f0;
          const lineAlpha = isSelected ? 0.65 : 0.7;
          for (let i = 1; i <= 2; i++) {
            this.notesGridLayer
              .moveTo(x + sub * i, y + 2)
              .lineTo(x + sub * i, y + CELL_SIZE - 2)
              .stroke({ color: lineColor, width: 0.75, alpha: lineAlpha });
            this.notesGridLayer
              .moveTo(x + 2, y + sub * i)
              .lineTo(x + CELL_SIZE - 2, y + sub * i)
              .stroke({ color: lineColor, width: 0.75, alpha: lineAlpha });
          }
        }

        // Render cell value or 3x3 notes
        if (cell.value !== 0) {
          view.valueText.text = String(cell.value);
          view.valueText.visible = true;
          view.valueText.style.fill = cell.isError
            ? THEME.textError
            : cell.prefilled
              ? THEME.textPrimary
              : THEME.textUser;
          view.valueText.style.fontWeight = cell.prefilled ? '500' : '600';

          for (const nt of view.noteTexts) {
            nt.visible = false;
          }
        } else {
          view.valueText.visible = false;
          for (let n = 1; n <= 9; n++) {
            const nt = view.noteTexts[n - 1];
            const hasNote = cell.notes.has(n);
            nt.visible = hasNote;
            if (hasNote) {
              const highlightNote = selectedValue === n;
              nt.style.fill = highlightNote
                ? THEME.textNoteHighlight
                : THEME.textNote;
              nt.style.fontWeight = highlightNote ? '800' : '600';
            }
          }
        }
      }
    }

    // Update mistakes display
    this.mistakesText.text = `Mistakes: ${this.state.mistakes}/${this.state.maxMistakes}`;
    this.mistakesText.style.fill =
      this.state.mistakes > 0 ? THEME.textError : THEME.textSecondary;
  }

  private renderControls(): void {
    // Undo availability visual
    const canUndo = this.state.canUndo();
    this.undoBtnCircle.alpha = canUndo ? 1 : 0.55;
    drawUndoIcon(this.undoIcon, canUndo ? THEME.btnIcon : THEME.textMuted);

    // Notes active/inactive visual & badge
    const notesOn = this.state.notesMode;
    this.notesBtnCircle.clear();
    this.notesBtnCircle
      .circle(0, 0, 29)
      .fill({ color: notesOn ? THEME.btnCircleActiveBg : THEME.btnCircleBg })
      .stroke({
        color: notesOn ? THEME.btnCircleActiveBorder : THEME.btnCircleBorder,
        width: notesOn ? 2 : 1.5,
      });
    drawNotesIcon(this.notesIcon, THEME.btnIcon);

    this.notesBadgeBg.clear();
    this.notesBadgeBg
      .roundRect(-14, -8, 28, 16, 8)
      .fill({ color: notesOn ? THEME.badgeOnBg : THEME.badgeOffBg });
    this.notesBadgeText.text = notesOn ? 'On' : 'Off';
    this.notesBadgeText.style.fill = notesOn
      ? THEME.badgeOnText
      : THEME.badgeOffText;

    // Number pad 1-9 (dim & deactivate digits that are already completely filled)
    const completed = this.state.getCompletedDigits();
    for (let num = 1; num <= 9; num++) {
      const btn = this.numberBtns[num - 1];
      const isDone = completed.has(num);
      btn.container.eventMode = isDone ? 'none' : 'static';
      btn.container.cursor = isDone ? 'default' : 'pointer';
      btn.label.style.fill = isDone ? THEME.disabled : THEME.primary;
      btn.label.alpha = isDone ? 0.35 : 1;
      if (isDone) {
        btn.bg.clear();
      }
    }

    this.renderHintCard();
  }

  private renderHintCard(): void {
    this.hintCardContainer.removeChildren();
    const hint = this.state.activeHint;
    if (!hint) return;

    const cardW = BOARD_SIZE;
    const cardH = 216;
    const cardX = BOARD_X;
    const cardY = 514;

    const card = new Container();
    card.position.set(cardX, cardY);

    const bg = new Graphics();
    bg.roundRect(0, 0, cardW, cardH, 16)
      .fill({ color: 0xffffff })
      .stroke({ color: 0xf59e0b, width: 2 });
    card.addChild(bg);

    // Technique pill badge
    const badgeText = new Text({
      text: `HINT · ${hint.technique.toUpperCase()}`,
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 11,
        fontWeight: '800',
        fill: 0xb45309,
        letterSpacing: 0.6,
      },
    });
    const badgeW = badgeText.width + 18;
    const badgeBg = new Graphics();
    badgeBg.roundRect(16, 14, badgeW, 22, 11).fill({ color: 0xfef3c7 });
    badgeText.position.set(25, 18);
    card.addChild(badgeBg, badgeText);

    // Target summary on top-right
    const targetText = new Text({
      text: `R${hint.row + 1} C${hint.col + 1} → ${hint.value}`,
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 14,
        fontWeight: '800',
        fill: THEME.primary,
      },
    });
    targetText.anchor.set(1, 0);
    targetText.position.set(cardW - 16, 16);
    card.addChild(targetText);

    // Logical explanation
    const expText = new Text({
      text: hint.explanation,
      style: {
        fontFamily: THEME.fontFamily,
        fontSize: 14,
        fontWeight: '500',
        fill: THEME.textPrimary,
        wordWrap: true,
        wordWrapWidth: cardW - 32,
        lineHeight: 20,
      },
    });
    expText.position.set(16, 48);
    card.addChild(expText);

    // Action buttons inside hint card
    const halfBtnW = (cardW - 44) / 2;
    const fillBtn = createPrimaryButton({
      label: `Fill ${hint.value}`,
      width: halfBtnW,
      height: 44,
      bgColor: THEME.primary,
      hoverColor: THEME.primaryHover,
      fontSize: 15,
      radius: 12,
      onClick: () => {
        this.state.applyActiveHint();
        this.afterBoardChange();
      },
    });
    fillBtn.position.set(16, cardH - 58);
    card.addChild(fillBtn);

    const dismissBtn = createPrimaryButton({
      label: 'Got It',
      width: halfBtnW,
      height: 44,
      bgColor: THEME.bgSubtle,
      hoverColor: 0xe2e8f0,
      textColor: THEME.textPrimary,
      fontSize: 15,
      radius: 12,
      onClick: () => {
        this.state.dismissHint();
        this.renderBoard();
        this.renderControls();
      },
    });
    dismissBtn.position.set(16 + halfBtnW + 12, cardH - 58);
    card.addChild(dismissBtn);

    this.hintCardContainer.addChild(card);
  }

  private onNumberInput(num: number): void {
    if (this.state.inputNumber(num)) {
      this.afterBoardChange();
    }
  }

  private onUndo(): void {
    if (this.state.undo()) {
      this.afterBoardChange();
    }
  }

  private onErase(): void {
    if (this.state.eraseSelected()) {
      this.afterBoardChange();
    }
  }

  private onToggleNotes(): void {
    this.state.toggleNotesMode();
    this.renderBoard();
    this.renderControls();
  }

  private onHint(): void {
    this.state.requestHint();
    this.renderBoard();
    this.renderControls();
  }

  private afterBoardChange(): void {
    this.renderBoard();
    this.renderControls();

    if (this.state.status === 'won' || this.state.status === 'lost') {
      this.showEndModal(this.state.status === 'won');
    }
  }

  private showEndModal(won: boolean): void {
    if (this.endModal) return;
    this.endModal = new EndModal({
      won,
      difficulty: this.state.difficulty,
      elapsedSeconds: this.state.elapsedSeconds,
      mistakes: this.state.mistakes,
      maxMistakes: this.state.maxMistakes,
      onMainMenu: this.onMainMenu,
    });
    this.addChild(this.endModal);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.state.status !== 'playing') return;

    if (e.key >= '1' && e.key <= '9') {
      e.preventDefault();
      this.onNumberInput(Number(e.key));
      return;
    }

    if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      e.preventDefault();
      this.onErase();
      return;
    }

    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      this.onToggleNotes();
      return;
    }

    if (e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      this.onHint();
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      this.onUndo();
      return;
    }

    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight'
    ) {
      e.preventDefault();
      const cur = this.state.selectedCell ?? { row: 0, col: 0 };
      let { row, col } = cur;
      if (e.key === 'ArrowUp') row = (row + 8) % 9;
      if (e.key === 'ArrowDown') row = (row + 1) % 9;
      if (e.key === 'ArrowLeft') col = (col + 8) % 9;
      if (e.key === 'ArrowRight') col = (col + 1) % 9;
      this.state.selectCell(row, col);
      this.renderBoard();
    }
  }
}

export { DESIGN_WIDTH, DESIGN_HEIGHT };
