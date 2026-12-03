import type { Solver } from "../../engine/types.ts";

export type Range = { first: number; last: number };
export type Database = { fresh: Range[]; available: number[] };

export function parse(raw: string): Database {
  const [ranges = "", ids = ""] = raw.trim().split(/\r?\n\s*\r?\n/);
  const lines = (block: string) => block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return {
    fresh: lines(ranges).map((line) => {
      const match = line.match(/^(\d+)-(\d+)$/);
      if (!match) throw new Error(`"${line}" is not a range`);
      return { first: Number(match[1]), last: Number(match[2]) };
    }),
    available: lines(ids).map((line) => {
      if (!/^\d+$/.test(line)) throw new Error(`"${line}" is not an ingredient ID`);
      return Number(line);
    }),
  };
}

/** Sorted, disjoint ranges covering the same IDs; touching ranges such as 3-5 and 6-8 are joined. */
export function merge(ranges: Range[]): Range[] {
  const sorted = [...ranges].sort((a, b) => a.first - b.first);
  const merged: Range[] = [];
  for (const { first, last } of sorted) {
    const previous = merged.at(-1);
    if (previous && first <= previous.last + 1) previous.last = Math.max(previous.last, last);
    else merged.push({ first, last });
  }
  return merged;
}

/** Index of the merged range holding `id`, or −1: a binary search on the first IDs. `probes` collects the ranges it compares. */
export function find(merged: Range[], id: number, probes?: number[]): number {
  let low = 0;
  let high = merged.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    probes?.push(middle);
    const range = merged[middle]!;
    if (id < range.first) high = middle - 1;
    else if (id > range.last) low = middle + 1;
    else return middle;
  }
  return -1;
}

/**
 * Both parts first merge the ranges. Then part 1 checks one ingredient per step, with the
 * ranges its binary search compared; part 2 measures one merged range per step.
 */
export type Step =
  | { type: "merge"; count: number; ranges: Range[] }
  | { type: "check"; id: number; range: number; probes: number[] }
  | { type: "measure"; range: number; first: number; last: number };

export const part1: Solver<Database, Step> = function* ({ fresh, available }) {
  const merged = merge(fresh);
  yield { type: "merge", count: fresh.length, ranges: merged };
  let count = 0;
  for (const id of available) {
    const probes: number[] = [];
    const range = find(merged, id, probes);
    if (range >= 0) count++;
    yield { type: "check", id, range, probes };
  }
  return count;
};

/** IDs covered by any range: the merged ranges are disjoint, so their lengths add up. */
export const part2: Solver<Database, Step> = function* ({ fresh }) {
  const merged = merge(fresh);
  yield { type: "merge", count: fresh.length, ranges: merged };
  let total = 0;
  for (const [range, { first, last }] of merged.entries()) {
    total += last - first + 1;
    yield { type: "measure", range, first, last };
  }
  return total;
};
