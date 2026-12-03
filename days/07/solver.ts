import type { Solver } from "../../engine/types.ts";

/** The manifold: where the beam enters and the splitters of each row. */
export type Manifold = { cols: number; start: number; rows: string[] };

export function parse(raw: string): Manifold {
  const rows = raw.split(/\r?\n/).filter((line) => line.length > 0);
  const cols = rows[0]?.length ?? 0;
  for (const [index, row] of rows.entries()) {
    if (row.length !== cols) throw new Error(`row ${index + 1} has ${row.length} cells instead of ${cols}`);
    if (/[^.S^]/.test(row)) throw new Error(`row ${index + 1} has a cell that is not ".", "S" or "^"`);
  }
  const start = rows[0]?.indexOf("S") ?? -1;
  if (start < 0) throw new Error("the first row has no entry point S");
  return { cols, start, rows };
}

/**
 * One step per row: the row as written, the splitters hit there, then the columns the beams
 * leave the row in and how many timelines reach each column.
 */
export type Step = { type: "row"; row: number; line: string; beams: number[]; splits: number[]; timelines: bigint[] };

/**
 * Beams fall row by row. `timelines[c]` counts the distinct paths that reach column c; a
 * splitter sends its count both ways, and beams that meet add up. Counts grow like 2^rows,
 * so they are bigints.
 */
function* fall({ cols, start, rows }: Manifold): Generator<Step, { splits: number; timelines: bigint }, void> {
  let timelines = new Array<bigint>(cols).fill(0n);
  timelines[start] = 1n;
  let splits = 0;
  for (const [row, line] of rows.entries()) {
    const next = new Array<bigint>(cols).fill(0n);
    const hit: number[] = [];
    for (let col = 0; col < cols; col++) {
      const paths = timelines[col]!;
      if (paths === 0n) continue;
      if (line[col] !== "^") {
        next[col]! += paths;
        continue;
      }
      hit.push(col);
      if (col > 0) next[col - 1]! += paths;
      if (col < cols - 1) next[col + 1]! += paths;
    }
    splits += hit.length;
    timelines = next;
    yield { type: "row", row, line, beams: [...timelines.keys()].filter((col) => timelines[col]! > 0n), splits: hit, timelines };
  }
  return { splits, timelines: timelines.reduce((sum, paths) => sum + paths, 0n) };
}

/** Splitters reached by any beam. */
export const part1: Solver<Manifold, Step> = function* (manifold) {
  return (yield* fall(manifold)).splits;
};

/** Distinct paths of a single particle: the counts reaching the last row, summed. */
export const part2: Solver<Manifold, Step> = function* (manifold) {
  return (yield* fall(manifold)).timelines.toString();
};

/** log10 of a count too large for a number, read from its digits. */
export function magnitude(value: bigint): number {
  if (value <= 0n) return 0;
  const digits = value.toString();
  const head = digits.slice(0, 15);
  return digits.length - head.length + Math.log10(Number(head));
}
