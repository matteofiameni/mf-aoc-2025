import type { Solver } from "../../engine/types.ts";

/** A bank is a row of joltage ratings from 1 to 9. */
export function parse(raw: string): number[][] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      if (!/^[1-9]+$/.test(line)) throw new Error(`"${line}" is not a bank of batteries`);
      return [...line].map(Number);
    });
}

/**
 * Positions of the `count` batteries that make the largest number, in order. The first
 * digit decides the most, so each pick takes the leftmost highest rating that still
 * leaves enough batteries for the picks after it.
 */
export function pick(bank: number[], count: number): number[] {
  if (count > bank.length) throw new Error(`a bank of ${bank.length} cannot turn on ${count} batteries`);
  const chosen: number[] = [];
  let start = 0;
  for (let left = count; left > 0; left--) {
    let best = start;
    for (let i = start + 1; i <= bank.length - left; i++) if (bank[i]! > bank[best]!) best = i;
    chosen.push(best);
    start = best + 1;
  }
  return chosen;
}

/** `ratings` is the bank itself, shared with the input, so the scene can draw it. */
export type Step = { type: "bank"; bank: number; ratings: number[]; chosen: number[]; joltage: number };

function power(count: number): Solver<number[][], Step> {
  return function* (banks) {
    let total = 0;
    for (const [index, bank] of banks.entries()) {
      const chosen = pick(bank, count);
      const joltage = chosen.reduce((value, at) => value * 10 + bank[at]!, 0);
      total += joltage;
      yield { type: "bank", bank: index, ratings: bank, chosen, joltage };
    }
    return total;
  };
}

export const part1 = power(2);
export const part2 = power(12);
