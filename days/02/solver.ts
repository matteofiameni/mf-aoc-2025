import type { Solver } from "../../engine/types.ts";

export type Range = { first: number; last: number };

/** `blocks[i]` is the length of the block that repeats to make `invalid[i]`: 2 for 6464. */
export type Step = { type: "range"; first: number; last: number; invalid: number[]; blocks: number[] };

export function parse(raw: string): Range[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => {
      const match = part.match(/^(\d+)-(\d+)$/);
      if (!match) throw new Error(`"${part}" is not a range`);
      return { first: Number(match[1]), last: Number(match[2]) };
    });
}

/**
 * IDs made of a block of `size` digits repeated `times` times are the block times a
 * repunit-like multiplier: 6464 = 64 × 101, 123123123 = 123 × 1001001.
 */
export function repeated(size: number, times: number, { first, last }: Range): number[] {
  let multiplier = 0;
  for (let i = 0; i < times; i++) multiplier = multiplier * 10 ** size + 1;
  const low = Math.max(10 ** (size - 1), Math.ceil(first / multiplier));
  const high = Math.min(10 ** size - 1, Math.floor(last / multiplier));
  const found: number[] = [];
  for (let block = low; block <= high; block++) found.push(block * multiplier);
  return found;
}

const digits = (n: number) => String(n).length;

/** Every invalid ID of a range, each once, sorted. `repeats` says how many repetitions are allowed. */
export function invalidIn(range: Range, repeats: (length: number) => number[]): number[] {
  const found = new Set<number>();
  for (let length = digits(range.first); length <= digits(range.last); length++) {
    for (const times of repeats(length)) {
      if (length % times === 0) for (const id of repeated(length / times, times, range)) found.add(id);
    }
  }
  return [...found].sort((a, b) => a - b);
}

/** The shortest block, among the allowed repetitions, that makes `id`. */
export function block(id: number, repeats: (length: number) => number[]): number {
  const text = String(id);
  let best = text.length;
  for (const times of repeats(text.length)) {
    const size = text.length / times;
    if (Number.isInteger(size) && size < best && text.slice(0, size).repeat(times) === text) best = size;
  }
  return best;
}

function check(repeats: (length: number) => number[]): Solver<Range[], Step> {
  return function* (ranges) {
    let total = 0;
    for (const range of ranges) {
      const invalid = invalidIn(range, repeats);
      for (const id of invalid) total += id;
      yield { type: "range", ...range, invalid, blocks: invalid.map((id) => block(id, repeats)) };
    }
    return total;
  };
}

/** A block repeated exactly twice. */
export const part1 = check(() => [2]);

/** A block repeated two or more times; an ID like 222222 matches several splits but counts once. */
export const part2 = check((length) => Array.from({ length: length - 1 }, (_, i) => i + 2));
