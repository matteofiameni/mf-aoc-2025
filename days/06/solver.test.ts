import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day06 } from "./index.ts";
import { apply, parse, part1, part2 } from "./solver.ts";

const sheet = ["12 7  40", " 3 81  5", "*  +  * "].join("\n");

test("splits problems on blank columns", () => {
  const problems = parse(sheet);
  expect(problems.map((p) => p.op)).toEqual(["*", "+", "*"]);
  expect(problems[1]!.rows).toEqual(["7 ", "81"]);
  expect(() => parse("1 2\n- +")).toThrow("not an operator");
});

test("keeps large products exact", () => {
  expect(apply("*", [9999n, 9999n, 9999n, 9999n])).toBe(9996000599960001n);
});

test("reads one number per row", () => {
  expect(solve(part1, parse(sheet))).toBe(String(12 * 3 + (7 + 81) + 40 * 5));
});

test("reads one number per column", () => {
  // Columns, top to bottom: "1 " and "23"; "78" and " 1"; "4 " and "05".
  expect(solve(part2, parse(sheet))).toBe(String(1 * 23 + (78 + 1) + 4 * 5));
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day06.sample()))).toBe("7040353525455");
  expect(solve(part2, parse(day06.sample()))).toBe("1282388971271");
});

test("reports the latest results and rewinds", () => {
  const { steps } = record(part1, parse(sheet));
  const report = day06.reporter(steps, 0);
  expect(report(steps.length).detail).toBe("40 × 5 = 200. Total 324.");
  expect(report(steps.length).rows.map((row) => row.value)).toEqual(["36", "88", "200"]);
  expect(report(1).detail).toBe("12 × 3 = 36. Total 36.");
  expect(report(1).rows.find((row) => row.selected)?.label).toBe("Problem 1 ×");
  expect(report(0).rows).toEqual([]);
});

test("reports the columns of part 2 right to left", () => {
  const { steps } = record(part2, parse(sheet));
  expect(steps.map((step) => step.by)).toEqual(["column", "column", "column"]);
  expect(day06.reporter(steps, 1)(2).detail).toBe("1 + 78 = 79. Total 102.");
});
