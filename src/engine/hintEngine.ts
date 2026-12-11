import { CellCoord, CellState, HintResult } from '../types';
import { isValidPlacement } from './sudokuGenerator';

function getRowCoords(row: number): CellCoord[] {
  return Array.from({ length: 9 }, (_, col) => ({ row, col }));
}

function getColCoords(col: number): CellCoord[] {
  return Array.from({ length: 9 }, (_, row) => ({ row, col }));
}

function getBoxCoords(boxRow: number, boxCol: number): CellCoord[] {
  const coords: CellCoord[] = [];
  for (let r = boxRow * 3; r < boxRow * 3 + 3; r++) {
    for (let c = boxCol * 3; c < boxCol * 3 + 3; c++) {
      coords.push({ row: r, col: c });
    }
  }
  return coords;
}

function boxIndexName(row: number, col: number): string {
  const br = Math.floor(row / 3);
  const bc = Math.floor(col / 3);
  const boxNum = br * 3 + bc + 1;
  return `Box ${boxNum}`;
}

function getCandidates(grid: number[][], row: number, col: number): number[] {
  if (grid[row][col] !== 0) return [];
  const cands: number[] = [];
  for (let n = 1; n <= 9; n++) {
    if (isValidPlacement(grid, row, col, n)) {
      cands.push(n);
    }
  }
  return cands;
}

/**
 * Finds a logical next move on the current board and produces a human-readable
 * explanation of why that cell must hold its value.
 */
export function findLogicalHint(cells: CellState[][]): HintResult | null {
  // Build a clean numeric grid containing only currently correct values
  const grid: number[][] = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => {
      const cell = cells[r][c];
      return cell.value !== 0 && !cell.isError ? cell.value : 0;
    })
  );

  // 1. Check for Last Free Cell (Full House) in any row, column, or 3x3 box
  for (let r = 0; r < 9; r++) {
    const empties = getRowCoords(r).filter((p) => grid[p.row][p.col] === 0);
    if (empties.length === 1) {
      const target = empties[0];
      const val = cells[target.row][target.col].solution;
      return {
        row: target.row,
        col: target.col,
        value: val,
        technique: 'Last Free Cell',
        explanation: `Row ${r + 1} has only one empty cell left — the missing number is ${val}.`,
        highlightUnit: getRowCoords(r),
      };
    }
  }

  for (let c = 0; c < 9; c++) {
    const empties = getColCoords(c).filter((p) => grid[p.row][p.col] === 0);
    if (empties.length === 1) {
      const target = empties[0];
      const val = cells[target.row][target.col].solution;
      return {
        row: target.row,
        col: target.col,
        value: val,
        technique: 'Last Free Cell',
        explanation: `Column ${c + 1} has only one empty cell left — the missing number is ${val}.`,
        highlightUnit: getColCoords(c),
      };
    }
  }

  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const unit = getBoxCoords(br, bc);
      const empties = unit.filter((p) => grid[p.row][p.col] === 0);
      if (empties.length === 1) {
        const target = empties[0];
        const val = cells[target.row][target.col].solution;
        return {
          row: target.row,
          col: target.col,
          value: val,
          technique: 'Last Free Cell',
          explanation: `${boxIndexName(target.row, target.col)} has only one empty cell left — the missing number is ${val}.`,
          highlightUnit: unit,
        };
      }
    }
  }

  // 2. Hidden Single in a 3x3 Box (often easiest for players to spot visually)
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const unit = getBoxCoords(br, bc);
      for (let num = 1; num <= 9; num++) {
        if (unit.some((p) => grid[p.row][p.col] === num)) continue;
        const possible = unit.filter(
          (p) => grid[p.row][p.col] === 0 && isValidPlacement(grid, p.row, p.col, num)
        );
        if (possible.length === 1) {
          const target = possible[0];
          return {
            row: target.row,
            col: target.col,
            value: num,
            technique: 'Hidden Single (Box)',
            explanation: `In ${boxIndexName(target.row, target.col)}, ${num} can only go in Row ${target.row + 1}, Col ${target.col + 1} — all other empty cells in this box are blocked by another ${num} in their row or column.`,
            highlightUnit: unit,
          };
        }
      }
    }
  }

  // 3. Hidden Single in a Row
  for (let r = 0; r < 9; r++) {
    const unit = getRowCoords(r);
    for (let num = 1; num <= 9; num++) {
      if (unit.some((p) => grid[p.row][p.col] === num)) continue;
      const possible = unit.filter(
        (p) => grid[p.row][p.col] === 0 && isValidPlacement(grid, p.row, p.col, num)
      );
      if (possible.length === 1) {
        const target = possible[0];
        return {
          row: target.row,
          col: target.col,
          value: num,
          technique: 'Hidden Single (Row)',
          explanation: `In Row ${r + 1}, ${num} can only fit in Col ${target.col + 1} — every other empty cell in this row is blocked by a ${num} in its column or 3×3 box.`,
          highlightUnit: unit,
        };
      }
    }
  }

  // 4. Hidden Single in a Column
  for (let c = 0; c < 9; c++) {
    const unit = getColCoords(c);
    for (let num = 1; num <= 9; num++) {
      if (unit.some((p) => grid[p.row][p.col] === num)) continue;
      const possible = unit.filter(
        (p) => grid[p.row][p.col] === 0 && isValidPlacement(grid, p.row, p.col, num)
      );
      if (possible.length === 1) {
        const target = possible[0];
        return {
          row: target.row,
          col: target.col,
          value: num,
          technique: 'Hidden Single (Column)',
          explanation: `In Column ${c + 1}, ${num} can only fit in Row ${target.row + 1} — every other empty cell in this column is blocked by a ${num} in its row or 3×3 box.`,
          highlightUnit: unit,
        };
      }
    }
  }

  // 5. Naked Single (only 1 candidate possible for a cell)
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== 0) continue;
      const cands = getCandidates(grid, r, c);
      if (cands.length === 1) {
        const val = cands[0];
        const peerUnit = [
          ...getRowCoords(r),
          ...getColCoords(c),
          ...getBoxCoords(Math.floor(r / 3), Math.floor(c / 3)),
        ];
        return {
          row: r,
          col: c,
          value: val,
          technique: 'Naked Single',
          explanation: `Row ${r + 1}, Col ${c + 1} can only be ${val} — all other numbers (1–9 except ${val}) already appear in its row, column, or ${boxIndexName(r, c)}.`,
          highlightUnit: peerUnit,
        };
      }
    }
  }

  // 6. Fallback for advanced boards: pick the empty cell with the fewest candidates
  let bestCell: { row: number; col: number; cands: number[] } | null = null;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== 0) continue;
      const cands = getCandidates(grid, r, c);
      if (bestCell === null || cands.length < bestCell.cands.length) {
        bestCell = { row: r, col: c, cands };
      }
    }
  }

  if (!bestCell) return null;

  const val = cells[bestCell.row][bestCell.col].solution;
  const candList = bestCell.cands.join(', ');
  return {
    row: bestCell.row,
    col: bestCell.col,
    value: val,
    technique: 'Elimination',
    explanation: `Row ${bestCell.row + 1}, Col ${bestCell.col + 1} is narrowed down to [${candList}]. Cross-checking intersecting rows, columns, and boxes eliminates the other candidates, leaving ${val}.`,
    highlightUnit: getBoxCoords(Math.floor(bestCell.row / 3), Math.floor(bestCell.col / 3)),
  };
}
