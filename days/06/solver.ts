import type { Solver } from "../../engine/types.ts";

/** A problem is a block of columns: the digit rows as written, and its operator. */
export type Problem = { op: "+" | "*"; rows: string[] };

/** Problems are separated by columns of spaces; rows are padded to the same width first. */
export function parse(raw: string): Problem[] {
  const lines = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const width = Math.max(0, ...lines.map((line) => line.length));
  const grid = lines.map((line) => line.padEnd(width));
  const operators = grid.pop() ?? "";
  const problems: Problem[] = [];
  let start = 0;
  for (let col = 0; col <= width; col++) {
    const blank = col === width || grid.every((line) => line[col] === " ") && operators[col] === " ";
    if (!blank) continue;
    if (col > start) {
      const op = operators.slice(start, col).trim();
      if (op !== "+" && op !== "*") throw new Error(`"${op}" is not an operator, at column ${start + 1}`);
      const rows = grid.map((line) => line.slice(start, col));
      if (rows.some((row) => /[^\d ]/.test(row))) throw new Error(`a problem at column ${start + 1} has more than digits`);
      problems.push({ op, rows });
    }
    start = col + 1;
  }
  return problems;
}

/** Products overflow 2^53, so every result is a bigint. */
export function apply(op: Problem["op"], numbers: bigint[]): bigint {
  return numbers.reduce((acc, n) => (op === "+" ? acc + n : acc * n), op === "+" ? 0n : 1n);
}

/** One step per problem, with its rows as written and the way they were read, so the sheet can be drawn. */
export type Step = { type: "problem"; index: number; op: Problem["op"]; rows: string[]; by: Reading; numbers: bigint[]; result: bigint };

export type Reading = "row" | "column";

function homework(by: Reading, read: (rows: string[]) => bigint[]): Solver<Problem[], Step> {
  return function* (problems) {
    let total = 0n;
    for (const [index, { op, rows }] of problems.entries()) {
      const numbers = read(rows);
      const result = apply(op, numbers);
      total += result;
      yield { type: "problem", index, op, rows, by, numbers, result };
    }
    return total.toString();
  };
}

const numbers = (texts: string[]) => texts.map((text) => text.trim()).filter(Boolean).map(BigInt);

/** Each row of a problem is one number. */
export const part1 = homework("row", (rows) => numbers(rows));

/** Each column is one number, read top to bottom; columns run right to left, which neither operator minds. */
export const part2 = homework("column", (rows) => {
  const width = rows[0]?.length ?? 0;
  const columns = Array.from({ length: width }, (_, col) => rows.map((row) => row[col]).join(""));
  return numbers(columns.reverse());
});
