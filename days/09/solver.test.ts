import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day09 } from "./index.ts";
import { area, insideLoop, parse, part1, part2 } from "./solver.ts";

// An L-shaped loop: a 10 × 4 bar along the bottom and a 4 × 10 bar up the left side.
const loop = parse("0,0\n3,0\n3,6\n9,6\n9,9\n0,9");

test("reads tiles", () => {
  expect(loop[2]).toEqual([3, 6]);
  expect(() => parse("1;2")).toThrow("not a tile");
});

test("counts both corners in the area", () => {
  expect(area([2, 5], [2, 5])).toBe(1);
  expect(area([9, 1], [2, 5])).toBe(8 * 5);
});

test("takes any two red tiles", () => {
  expect(solve(part1, loop)).toBe(10 * 10);
});

test("keeps the rectangle inside the loop", () => {
  const fits = insideLoop(loop);
  expect(fits(0, 4)).toBe(false);
  expect(fits(0, 2)).toBe(true);
  expect(fits(3, 5)).toBe(true);
  // The best is the bar along the bottom, 10 × 4, or the one up the side, 4 × 10.
  expect(solve(part2, loop)).toBe(40);
});

test("rejects a loop with a diagonal edge", () => {
  expect(() => insideLoop(parse("0,0\n3,3\n0,3"))).toThrow("not on a line");
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day09.sample()))).toBe(5910129828);
  expect(solve(part2, parse(day09.sample()))).toBe(1527670363);
});

test("records the larger rectangle that leaves the loop", () => {
  const { steps } = record(part2, loop);
  expect(steps[0]).toMatchObject({ best: [0, 2], area: 28, rejected: 4 });
  expect(steps[2]!.rejected).toBeNull();
  expect(record(part1, loop).steps.every((step) => step.rejected === null)).toBe(true);
});

test("reports the best rectangle as it grows and rewinds", () => {
  const { steps } = record(part2, loop);
  const report = day09.reporter(steps, 1);
  expect(report(6).rows.map((row) => row.value)).toEqual(["40", "28"]);
  expect(report(1).detail).toBe("Best: tiles 1 and 3, 28 tiles. A larger one, 100 tiles to tile 5, leaves the loop.");
  expect(report(1).rows).toEqual([{ label: "Tiles 1 and 3", value: "28", share: 0.7, selected: true }]);
  expect(report(0).progress.value).toBe("0");
});
