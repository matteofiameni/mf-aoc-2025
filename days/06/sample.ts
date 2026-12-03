import { random } from "../../engine/random.ts";

const ROWS = 4;

/** A sheet of problems with four numbers each, aligned left or right within their columns. */
export function sample(): string {
  const next = random(6);
  const rows: string[][] = Array.from({ length: ROWS }, () => []);
  const operators: string[] = [];
  for (let problem = 0; problem < 28; problem++) {
    const width = 2 + Math.floor(next() * 3);
    const right = next() < 0.5;
    const lengths = [width, ...Array.from({ length: ROWS - 1 }, () => 1 + Math.floor(next() * width))].sort((a, b) => b - a);
    // Lengths shrink away from the widest row, so every column reads as one unbroken number.
    const peak = Math.floor(next() * ROWS);
    const tie = rows.map(() => next());
    const order = [...rows.keys()].sort((a, b) => Math.abs(a - peak) - Math.abs(b - peak) || tie[a]! - tie[b]!);
    order.forEach((row, i) => {
      const digits = lengths[i]!;
      const number = String(10 ** (digits - 1) + Math.floor(next() * 9 * 10 ** (digits - 1)));
      rows[row]!.push(right ? number.padStart(width) : number.padEnd(width));
    });
    operators.push((next() < 0.5 ? "+" : "*").padEnd(width));
  }
  return [...rows, operators].map((line) => line.join(" ")).join("\n") + "\n";
}
