import {
  CellCoord,
  CellState,
  DIFFICULTIES,
  Difficulty,
  GameStatus,
  HintResult,
} from '../types';
import { generateSudoku } from './sudokuGenerator';
import { findLogicalHint } from './hintEngine';

interface CellSnapshot {
  row: number;
  col: number;
  value: number;
  notes: number[];
  isError: boolean;
}

type HistoryEntry = CellSnapshot[];

export class GameState {
  public readonly difficulty: Difficulty;
  public readonly maxMistakes = 3;
  public cells: CellState[][];
  public selectedCell: CellCoord | null = null;
  public notesMode = false;
  public mistakes = 0;
  public elapsedSeconds = 0;
  public status: GameStatus = 'playing';
  public activeHint: HintResult | null = null;

  private history: HistoryEntry[] = [];

  constructor(difficulty: Difficulty) {
    this.difficulty = difficulty;
    const config =
      DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[0];
    const generated = generateSudoku(config.emptyCells);

    this.cells = Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => {
        const val = generated.puzzle[r][c];
        return {
          row: r,
          col: c,
          solution: generated.solution[r][c],
          value: val,
          prefilled: val !== 0,
          notes: new Set<number>(),
          isError: false,
        };
      })
    );
  }

  public selectCell(row: number, col: number): void {
    if (this.status !== 'playing') return;
    this.selectedCell = { row, col };
  }

  public toggleNotesMode(): void {
    if (this.status !== 'playing') return;
    this.notesMode = !this.notesMode;
  }

  public getCompletedDigits(): Set<number> {
    const counts = new Array<number>(10).fill(0);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = this.cells[r][c];
        if (cell.value !== 0 && !cell.isError) {
          counts[cell.value]++;
        }
      }
    }
    const completed = new Set<number>();
    for (let d = 1; d <= 9; d++) {
      if (counts[d] >= 9) {
        completed.add(d);
      }
    }
    return completed;
  }

  public inputNumber(num: number): boolean {
    if (this.status !== 'playing' || !this.selectedCell) return false;
    const { row, col } = this.selectedCell;
    const cell = this.cells[row][col];

    // Pre-filled cells cannot be modified
    if (cell.prefilled) return false;

    // Ignore deactivated (already fully completed) numbers
    if (this.getCompletedDigits().has(num)) return false;

    if (this.notesMode) {
      // Notes only go into empty cells
      if (cell.value !== 0) return false;

      this.pushHistory([this.snapshotCell(cell)]);
      if (cell.notes.has(num)) {
        cell.notes.delete(num);
      } else {
        cell.notes.add(num);
      }
      return true;
    }

    // Normal mode: placing a value
    if (cell.value === num && !cell.isError) {
      return false;
    }

    const affected: CellSnapshot[] = [this.snapshotCell(cell)];

    // Erase notes inside this cell when putting a value outside notes mode
    cell.notes.clear();
    cell.value = num;

    if (num === cell.solution) {
      cell.isError = false;
      // Clear active hint if it targeted this cell
      if (
        this.activeHint &&
        this.activeHint.row === row &&
        this.activeHint.col === col
      ) {
        this.activeHint = null;
      }

      // Also clean up this digit from peer notes so notes stay helpful
      const boxRow = Math.floor(row / 3) * 3;
      const boxCol = Math.floor(col / 3) * 3;
      for (let i = 0; i < 9; i++) {
        const peers = [
          this.cells[row][i],
          this.cells[i][col],
          this.cells[boxRow + Math.floor(i / 3)][boxCol + (i % 3)],
        ];
        for (const peer of peers) {
          if (peer !== cell && peer.notes.has(num)) {
            if (!affected.some((s) => s.row === peer.row && s.col === peer.col)) {
              affected.push(this.snapshotCell(peer));
            }
            peer.notes.delete(num);
          }
        }
      }
    } else {
      cell.isError = true;
      this.mistakes++;
      if (this.mistakes >= this.maxMistakes) {
        this.status = 'lost';
      }
    }

    this.pushHistory(affected);

    if (this.status === 'playing' && this.checkWin()) {
      this.status = 'won';
      this.activeHint = null;
    }

    return true;
  }

  public eraseSelected(): boolean {
    if (this.status !== 'playing' || !this.selectedCell) return false;
    const { row, col } = this.selectedCell;
    const cell = this.cells[row][col];

    // Pre-filled cells cannot be erased
    if (cell.prefilled) return false;
    if (cell.value === 0 && cell.notes.size === 0) return false;

    this.pushHistory([this.snapshotCell(cell)]);
    cell.value = 0;
    cell.isError = false;
    cell.notes.clear();
    return true;
  }

  public undo(): boolean {
    if (this.status !== 'playing') return false;
    const entry = this.history.pop();
    if (!entry) return false;

    for (const snap of entry) {
      const cell = this.cells[snap.row][snap.col];
      cell.value = snap.value;
      cell.isError = snap.isError;
      cell.notes = new Set<number>(snap.notes);
    }
    return true;
  }

  public canUndo(): boolean {
    return this.history.length > 0;
  }

  public requestHint(): HintResult | null {
    if (this.status !== 'playing') return null;
    const hint = findLogicalHint(this.cells);
    this.activeHint = hint;
    if (hint) {
      this.selectedCell = { row: hint.row, col: hint.col };
    }
    return hint;
  }

  public applyActiveHint(): boolean {
    if (this.status !== 'playing' || !this.activeHint) return false;
    const { row, col, value } = this.activeHint;
    this.selectedCell = { row, col };
    const wasNotesMode = this.notesMode;
    this.notesMode = false;
    const result = this.inputNumber(value);
    this.notesMode = wasNotesMode;
    this.activeHint = null;
    return result;
  }

  public dismissHint(): void {
    this.activeHint = null;
  }

  private snapshotCell(cell: CellState): CellSnapshot {
    return {
      row: cell.row,
      col: cell.col,
      value: cell.value,
      notes: Array.from(cell.notes),
      isError: cell.isError,
    };
  }

  private pushHistory(entry: CellSnapshot[]): void {
    this.history.push(entry);
    if (this.history.length > 200) {
      this.history.shift();
    }
  }

  private checkWin(): boolean {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = this.cells[r][c];
        if (cell.value !== cell.solution) {
          return false;
        }
      }
    }
    return true;
  }
}
