import type { Solver } from "../../engine/types.ts";

export type Box = [x: number, y: number, z: number];

export function parse(raw: string): Box[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(-?\d+),(-?\d+),(-?\d+)$/);
      if (!match) throw new Error(`"${line}" is not a position`);
      return [Number(match[1]), Number(match[2]), Number(match[3])];
    });
}

/** Every pair of boxes, closest first. Squared distances keep the order and stay exact. */
export function pairs(boxes: Box[]): [number, number][] {
  const n = boxes.length;
  const count = (n * (n - 1)) / 2;
  const first = new Uint32Array(count);
  const second = new Uint32Array(count);
  const distance = new Float64Array(count);
  let k = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const [ax, ay, az] = boxes[i]!;
      const [bx, by, bz] = boxes[j]!;
      first[k] = i;
      second[k] = j;
      distance[k++] = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
    }
  }
  const order = new Uint32Array(count).map((_, i) => i).sort((a, b) => distance[a]! - distance[b]! || a - b);
  return Array.from(order, (i) => [first[i]!, second[i]!]);
}

/** Union-find with path halving and union by size. */
export class Circuits {
  readonly parent: Uint32Array;
  readonly size: Uint32Array;
  count: number;

  constructor(n: number) {
    this.parent = new Uint32Array(n).map((_, i) => i);
    this.size = new Uint32Array(n).fill(1);
    this.count = n;
  }

  find(box: number): number {
    while (this.parent[box] !== box) {
      this.parent[box] = this.parent[this.parent[box]!]!;
      box = this.parent[box]!;
    }
    return box;
  }

  /** Joins the circuits of two boxes; false when they already share one. */
  join(a: number, b: number): boolean {
    let ra = this.find(a);
    let rb = this.find(b);
    if (ra === rb) return false;
    if (this.size[ra]! < this.size[rb]!) [ra, rb] = [rb, ra];
    this.parent[rb] = ra;
    this.size[ra]! += this.size[rb]!;
    this.count--;
    return true;
  }

  /** Sizes of all circuits, largest first. */
  sizes(): number[] {
    const sizes: number[] = [];
    for (let box = 0; box < this.parent.length; box++) if (this.find(box) === box) sizes.push(this.size[box]!);
    return sizes.sort((a, b) => b - a);
  }
}

/**
 * One step per pair tried, closest first; `joined` is false when the boxes already shared a
 * circuit. Every step refers to the same `boxes`, so the scene can place them.
 */
export type Step = { type: "string"; a: number; b: number; joined: boolean; circuits: number; boxes: Box[] };

/** Strings the closest `connections` pairs and multiplies the three largest circuits. */
export function largest(connections: number): Solver<Box[], Step> {
  return function* (boxes) {
    const circuits = new Circuits(boxes.length);
    for (const [a, b] of pairs(boxes).slice(0, connections)) {
      const joined = circuits.join(a, b);
      yield { type: "string", a, b, joined, circuits: circuits.count, boxes };
    }
    return circuits.sizes().slice(0, 3).reduce((product, size) => product * size, 1);
  };
}

/** The puzzle strings the closest thousand pairs. */
export const part1 = largest(1000);

/** Strings pairs until one circuit holds every box; the answer multiplies the X of the last pair. */
export const part2: Solver<Box[], Step> = function* (boxes) {
  const circuits = new Circuits(boxes.length);
  for (const [a, b] of pairs(boxes)) {
    const joined = circuits.join(a, b);
    yield { type: "string", a, b, joined, circuits: circuits.count, boxes };
    if (circuits.count === 1) return boxes[a]![0] * boxes[b]![0];
  }
  throw new Error("fewer than two boxes: there is no last connection");
};
