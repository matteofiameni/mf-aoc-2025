import type { Solver } from "../../engine/types.ts";

/** A shape as the [row, col] of its cells. */
export type Shape = [number, number][];
export type Region = { width: number; height: number; counts: number[] };
export type Farm = { shapes: Shape[]; regions: Region[] };

export function parse(raw: string): Farm {
  const shapes: Shape[] = [];
  const regions: Region[] = [];
  for (const block of raw.trim().split(/\r?\n\s*\r?\n/)) {
    const lines = block.split(/\r?\n/).map((line) => line.trim());
    const index = lines[0]!.match(/^(\d+):$/);
    if (index) {
      if (Number(index[1]) !== shapes.length) throw new Error(`shape ${index[1]} is out of order`);
      shapes.push(lines.slice(1).flatMap((line, row) => [...line].flatMap((char, col) => (char === "#" ? [[row, col] as [number, number]] : []))));
      continue;
    }
    for (const line of lines) {
      const match = line.match(/^(\d+)x(\d+):((?:\s+\d+)+)$/);
      if (!match) throw new Error(`"${line}" is neither a shape nor a region`);
      const counts = match[3]!.trim().split(/\s+/).map(Number);
      if (counts.length !== shapes.length) throw new Error(`"${line}" lists ${counts.length} counts for ${shapes.length} shapes`);
      regions.push({ width: Number(match[1]), height: Number(match[2]), counts });
    }
  }
  return { shapes, regions };
}

/** The distinct rotations and reflections of a shape, each moved to start at row 0, column 0. */
export function orientations(shape: Shape): Shape[] {
  const seen = new Map<string, Shape>();
  let current = shape;
  for (let flip = 0; flip < 2; flip++) {
    for (let turn = 0; turn < 4; turn++) {
      const top = Math.min(...current.map(([r]) => r));
      const left = Math.min(...current.map(([, c]) => c));
      const moved = current.map(([r, c]) => [r - top, c - left] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      seen.set(JSON.stringify(moved), moved);
      current = current.map(([r, c]) => [c, -r]);
    }
    current = current.map(([r, c]) => [r, -c]);
  }
  return [...seen.values()];
}

/** Rows and columns a shape spans, as written. */
export const box = (shape: Shape) => [Math.max(...shape.map(([r]) => r)) + 1, Math.max(...shape.map(([, c]) => c)) + 1];

/** A present as placed by the search: its shape and the cells it covers, row by row from the top left. */
export type Placement = { shape: number; cells: number[] };

/**
 * Places every present by backtracking, and returns where they went, or null if they cannot fit. Presents of one shape are interchangeable, so each
 * is placed at a later position than the one before it, which removes their permutations.
 * This is exponential: it is meant for the regions that the two bounds cannot settle.
 */
export function arrange(shapes: Shape[], { width, height, counts }: Region): Placement[] | null {
  const grid = new Uint8Array(width * height);
  const placements = shapes.map((shape) =>
    orientations(shape).flatMap((cells) => {
      const [rows, cols] = box(cells);
      const spots: number[][] = [];
      for (let r = 0; r + rows! <= height; r++) {
        for (let c = 0; c + cols! <= width; c++) spots.push(cells.map(([dr, dc]) => (r + dr) * width + c + dc));
      }
      return spots;
    }),
  );
  const queue = counts.flatMap((count, shape) => Array<number>(count).fill(shape));
  const chosen: number[][] = [];
  function place(next: number, from: number): boolean {
    if (next === queue.length) return true;
    const shape = queue[next]!;
    const options = placements[shape]!;
    for (let i = queue[next - 1] === shape ? from : 0; i < options.length; i++) {
      const cells = options[i]!;
      if (cells.some((cell) => grid[cell])) continue;
      for (const cell of cells) grid[cell] = 1;
      chosen.push(cells);
      if (place(next + 1, i + 1)) return true;
      chosen.pop();
      for (const cell of cells) grid[cell] = 0;
    }
    return false;
  }
  return place(0, 0) ? chosen.map((cells, i) => ({ shape: queue[i]!, cells })) : null;
}

export const pack = (shapes: Shape[], region: Region): boolean => arrange(shapes, region) !== null;

/** How a region was settled: too many cells, room for every bounding box side by side, or a search. */
export type Verdict = "too many cells" | "boxes fit" | "searched";
/**
 * One step per region. `slots` counts the tiles that hold any shape side by side; `placed` is the
 * arrangement a search found. `shapes` is shared by every step, so the panel can draw the presents.
 */
export type Step = {
  type: "region";
  region: number;
  fits: boolean;
  verdict: Verdict;
  cells: number;
  area: number;
  width: number;
  height: number;
  counts: number[];
  presents: number;
  tile: number;
  slots: number;
  placed: Placement[] | null;
  shapes: Shape[];
};

export const part1: Solver<Farm, Step> = function* ({ shapes, regions }) {
  const sizes = shapes.map((shape) => shape.length);
  // A tile big enough for any shape in any orientation.
  const tile = Math.max(...shapes.flatMap(box));
  let fitting = 0;
  for (const [index, region] of regions.entries()) {
    const { width, height, counts } = region;
    const cells = counts.reduce((sum, count, shape) => sum + count * sizes[shape]!, 0);
    const presents = counts.reduce((a, b) => a + b, 0);
    const area = width * height;
    const slots = Math.floor(width / tile) * Math.floor(height / tile);
    let verdict: Verdict;
    let placed: Placement[] | null = null;
    if (cells > area) verdict = "too many cells";
    else if (slots >= presents) verdict = "boxes fit";
    else [verdict, placed] = ["searched", arrange(shapes, region)];
    const fits = verdict === "boxes fit" || placed !== null;
    if (fits) fitting++;
    yield { type: "region", region: index, fits, verdict, cells, area, width, height, counts, presents, tile, slots, placed, shapes };
  }
  return fitting;
};
