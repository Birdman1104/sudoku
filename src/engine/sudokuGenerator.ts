export interface GeneratedPuzzle {
  puzzle: number[][];
  solution: number[][];
  emptyCount: number;
}

function createEmptyGrid(): number[][] {
  return Array.from({ length: 9 }, () => Array<number>(9).fill(0));
}

function cloneGrid(grid: number[][]): number[][] {
  return grid.map((row) => [...row]);
}

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function isValidPlacement(
  grid: number[][],
  row: number,
  col: number,
  num: number
): boolean {
  for (let i = 0; i < 9; i++) {
    if (grid[row][i] === num || grid[i][col] === num) {
      return false;
    }
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] === num) {
        return false;
      }
    }
  }
  return true;
}

function fillBoard(grid: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (const num of nums) {
          if (isValidPlacement(grid, r, c, num)) {
            grid[r][c] = num;
            if (fillBoard(grid)) {
              return true;
            }
            grid[r][c] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

/**
 * Counts solutions up to `limit` using Minimum Remaining Values (MRV) heuristic
 * for fast unique-solution verification.
 */
function countSolutions(grid: number[][], limit = 2): number {
  let bestRow = -1;
  let bestCol = -1;
  let bestCandidates: number[] | null = null;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        const candidates: number[] = [];
        for (let num = 1; num <= 9; num++) {
          if (isValidPlacement(grid, r, c, num)) {
            candidates.push(num);
          }
        }
        if (candidates.length === 0) {
          return 0;
        }
        if (bestCandidates === null || candidates.length < bestCandidates.length) {
          bestCandidates = candidates;
          bestRow = r;
          bestCol = c;
          if (candidates.length === 1) break;
        }
      }
    }
    if (bestCandidates !== null && bestCandidates.length === 1) break;
  }

  if (bestRow === -1 || bestCandidates === null) {
    return 1;
  }

  let total = 0;
  for (const num of bestCandidates) {
    grid[bestRow][bestCol] = num;
    total += countSolutions(grid, limit - total);
    grid[bestRow][bestCol] = 0;
    if (total >= limit) {
      return total;
    }
  }
  return total;
}

/**
 * Generates a uniquely solvable 9x9 Sudoku puzzle with the requested number of empty cells.
 */
export function generateSudoku(targetEmptyCells: number): GeneratedPuzzle {
  let bestPuzzle: number[][] | null = null;
  let bestSolution: number[][] | null = null;
  let bestEmpty = -1;

  const maxAttempts = 6;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const solution = createEmptyGrid();
    fillBoard(solution);
    const puzzle = cloneGrid(solution);

    const positions: Array<[number, number]> = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        positions.push([r, c]);
      }
    }

    const order = shuffle(positions);
    let removed = 0;

    for (const [r, c] of order) {
      if (removed >= targetEmptyCells) break;

      const backup = puzzle[r][c];
      puzzle[r][c] = 0;

      const testGrid = cloneGrid(puzzle);
      if (countSolutions(testGrid, 2) === 1) {
        removed++;
      } else {
        puzzle[r][c] = backup;
      }
    }

    if (removed > bestEmpty) {
      bestEmpty = removed;
      bestPuzzle = puzzle;
      bestSolution = solution;
    }

    if (removed === targetEmptyCells) {
      break;
    }
  }

  return {
    puzzle: bestPuzzle!,
    solution: bestSolution!,
    emptyCount: bestEmpty,
  };
}
