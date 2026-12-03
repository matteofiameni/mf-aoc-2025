import type { Solver } from "../../engine/types.ts";

/** Rolls of paper on a grid: `rolls[row * cols + col]` is 1 where a roll stands. */
export type Floor = { rows: number; cols: number; rolls: Uint8Array };

export function parse(raw: string): Floor {
  const lines = raw.split(/\r?\n/).filter((line) => line.length > 0);
  const cols = lines[0]?.length ?? 0;
  const rolls = new Uint8Array(lines.length * cols);
  lines.forEach((line, row) => {
    if (line.length !== cols) throw new Error(`row ${row + 1} has ${line.length} cells instead of ${cols}`);
    [...line].forEach((char, col) => {
      if (char !== "@" && char !== ".") throw new Error(`"${char}" is neither a roll nor floor`);
      rolls[row * cols + col] = char === "@" ? 1 : 0;
    });
  });
  return { rows: lines.length, cols, rolls };
}

/** A forklift reaches a roll with fewer than this many rolls around it. */
export const CROWD = 4;

/** Cells around a cell, within the grid. */
export function neighbours({ rows, cols }: Floor, cell: number): number[] {
  const row = Math.floor(cell / cols);
  const col = cell % cols;
  const around: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = row + dr;
      const c = col + dc;
      if ((dr || dc) && r >= 0 && r < rows && c >= 0 && c < cols) around.push(r * cols + c);
    }
  }
  return around;
}

/** How many rolls stand around each cell. */
export function crowding(floor: Floor): Uint8Array {
  const counts = new Uint8Array(floor.rolls.length);
  for (let cell = 0; cell < floor.rolls.length; cell++) {
    if (floor.rolls[cell]) for (const next of neighbours(floor, cell)) counts[next]!++;
  }
  return counts;
}

/**
 * Part 1 scans the floor row by row: `cells` are the rolls of `row` a forklift can reach.
 * Part 2 removes rolls in rounds: `cells` are the rolls taken in that round. Both carry the
 * starting floor, shared with the input, so the scene can draw it.
 */
export type Step = { type: "row"; floor: Floor; row: number; cells: number[] } | { type: "round"; floor: Floor; cells: number[] };

/** Rolls the forklifts can reach right now, without moving any. */
export const part1: Solver<Floor, Step> = function* (floor) {
  const counts = crowding(floor);
  let total = 0;
  for (let row = 0; row < floor.rows; row++) {
    const cells: number[] = [];
    for (let cell = row * floor.cols; cell < (row + 1) * floor.cols; cell++) {
      if (floor.rolls[cell] && counts[cell]! < CROWD) cells.push(cell);
    }
    total += cells.length;
    yield { type: "row", floor, row, cells };
  }
  return total;
};

/**
 * Rolls are removed in rounds. Removing a roll only relieves its neighbours, so after the
 * first full scan each round checks just the cells around the rolls taken in the last one.
 * The result does not depend on the order: a reachable roll stays reachable as others go.
 */
export const part2: Solver<Floor, Step> = function* (floor) {
  const rolls = floor.rolls.slice();
  const counts = crowding(floor);
  let candidates = [...rolls.keys()];
  let total = 0;
  while (true) {
    const removed = [...new Set(candidates)].filter((cell) => rolls[cell] && counts[cell]! < CROWD);
    if (removed.length === 0) break;
    candidates = [];
    for (const cell of removed) {
      rolls[cell] = 0;
      for (const next of neighbours(floor, cell)) {
        counts[next]!--;
        if (rolls[next]) candidates.push(next);
      }
    }
    total += removed.length;
    yield { type: "round", floor, cells: removed };
  }
  return total;
};
