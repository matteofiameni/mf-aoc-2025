import type { Solver } from "../../engine/types.ts";

export type Tile = [x: number, y: number];

export function parse(raw: string): Tile[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(\d+),(\d+)$/);
      if (!match) throw new Error(`"${line}" is not a tile`);
      return [Number(match[1]), Number(match[2])];
    });
}

/** Tiles covered by the rectangle with corners a and b, both included. */
export function area([ax, ay]: Tile, [bx, by]: Tile): number {
  return (Math.abs(ax - bx) + 1) * (Math.abs(ay - by) + 1);
}

/**
 * One step per first corner: the best rectangle found so far, as two tile indexes.
 * `rejected` is the second corner of the largest rectangle from this corner that beat the
 * best but left the loop. Every step refers to the same `tiles`, so the scene can draw them.
 */
export type Step = { type: "corner"; tile: number; best: [number, number] | null; area: number; rejected: number | null; tiles: Tile[] };

function largest(fits: (tiles: Tile[]) => (a: number, b: number) => boolean): Solver<Tile[], Step> {
  return function* (tiles) {
    const allowed = fits(tiles);
    let best: [number, number] | null = null;
    let most = 0;
    for (let a = 0; a < tiles.length; a++) {
      let rejected: number | null = null;
      let largest = 0;
      for (let b = a + 1; b < tiles.length; b++) {
        const size = area(tiles[a]!, tiles[b]!);
        if (size <= most) continue;
        if (allowed(a, b)) {
          most = size;
          best = [a, b];
        } else if (size > largest) {
          largest = size;
          rejected = b;
        }
      }
      yield { type: "corner", tile: a, best, area: most, rejected, tiles };
    }
    return most;
  };
}

/** Any two red tiles. */
export const part1 = largest(() => () => true);

/**
 * Only the coordinates of red tiles matter, so the floor is compressed: index 2i is the
 * i-th distinct coordinate and 2i + 1 the gap after it. The loop is drawn on that small
 * grid, the outside is flooded from the border, and a prefix sum counts outside cells, so
 * any rectangle is checked in constant time.
 */
export function insideLoop(tiles: Tile[]): (a: number, b: number) => boolean {
  const xs = [...new Set(tiles.map(([x]) => x))].sort((p, q) => p - q);
  const ys = [...new Set(tiles.map(([, y]) => y))].sort((p, q) => p - q);
  // One empty ring around the grid lets the flood go around the loop.
  const cx = (x: number) => 2 * xs.indexOf(x) + 1;
  const cy = (y: number) => 2 * ys.indexOf(y) + 1;
  const width = 2 * xs.length + 1;
  const height = 2 * ys.length + 1;
  const wall = new Uint8Array(width * height);
  tiles.forEach((tile, i) => {
    const next = tiles[(i + 1) % tiles.length]!;
    if (tile[0] !== next[0] && tile[1] !== next[1]) throw new Error(`tiles ${i + 1} and ${i + 2} are not on a line`);
    const [x1, x2] = [cx(tile[0]), cx(next[0])].sort((p, q) => p - q);
    const [y1, y2] = [cy(tile[1]), cy(next[1])].sort((p, q) => p - q);
    for (let y = y1!; y <= y2!; y++) for (let x = x1!; x <= x2!; x++) wall[y * width + x] = 1;
  });

  const outside = new Uint8Array(width * height);
  const queue = [0];
  outside[0] = 1;
  while (queue.length > 0) {
    const cell = queue.pop()!;
    const x = cell % width;
    const y = Math.floor(cell / width);
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
      const next = ny * width + nx;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height || outside[next] || wall[next]) continue;
      outside[next] = 1;
      queue.push(next);
    }
  }

  // sum[(y + 1) * (width + 1) + x + 1] counts outside cells above and left of (x, y), inclusive.
  const sum = new Uint32Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      sum[(y + 1) * (width + 1) + x + 1] =
        outside[y * width + x]! + sum[y * (width + 1) + x + 1]! + sum[(y + 1) * (width + 1) + x]! - sum[y * (width + 1) + x]!;
    }
  }
  const corners = tiles.map(([x, y]) => [cx(x), cy(y)] as const);
  return (a, b) => {
    const [ax, ay] = corners[a]!;
    const [bx, by] = corners[b]!;
    const [x1, x2] = ax < bx ? [ax, bx] : [bx, ax];
    const [y1, y2] = ay < by ? [ay, by] : [by, ay];
    const w = width + 1;
    return sum[(y2 + 1) * w + x2 + 1]! - sum[y1 * w + x2 + 1]! - sum[(y2 + 1) * w + x1]! + sum[y1 * w + x1]! === 0;
  };
}

/** Only red and green tiles: the rectangle must stay on or inside the loop. */
export const part2 = largest(insideLoop);
