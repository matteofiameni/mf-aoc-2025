import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day12 } from "./index.ts";
import { arrange, orientations, pack, parse, part1 } from "./solver.ts";

// An L of three cells and a 2 × 2 square.
const farm = parse(["0:", "#.", "##", "", "1:", "##", "##", "", "5x2: 2 1", "2x2: 2 0", "3x3: 3 0", "9x9: 1 1"].join("\n"));

test("reads shapes and regions", () => {
  expect(farm.shapes[0]).toEqual([[0, 0], [1, 0], [1, 1]]);
  expect(farm.regions[0]).toEqual({ width: 5, height: 2, counts: [2, 1] });
  expect(() => parse("0:\n#\n\n2x2: 1 1")).toThrow("2 counts for 1 shapes");
  expect(() => parse("1:\n#")).toThrow("out of order");
});

test("finds the distinct orientations", () => {
  expect(orientations(farm.shapes[0]!).length).toBe(4);
  expect(orientations(farm.shapes[1]!).length).toBe(1);
});

test("packs by search when the bounds cannot decide", () => {
  // Two Ls make a 2 × 3 block, and the square takes the last two columns.
  expect(pack(farm.shapes, farm.regions[0]!)).toBe(true);
  // Two Ls need six cells; a 2 × 2 region has four.
  expect(pack(farm.shapes, farm.regions[1]!)).toBe(false);
  // Three Ls cover nine cells of a 3 × 3 region only if they tile it, and they cannot.
  expect(pack(farm.shapes, farm.regions[2]!)).toBe(false);
});

test("settles each region with the cheapest check", () => {
  const { steps } = record(part1, farm);
  expect(steps.map((step) => step.verdict)).toEqual(["searched", "too many cells", "searched", "boxes fit"]);
  expect(solve(part1, farm)).toBe(2);
});

test("returns the arrangement the search found", () => {
  const placed = arrange(farm.shapes, farm.regions[0]!)!;
  expect(placed.map((present) => present.shape)).toEqual([0, 0, 1]);
  // Every cell of the 5 × 2 region is covered once.
  expect(placed.flatMap((present) => present.cells).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  expect(arrange(farm.shapes, farm.regions[2]!)).toBeNull();
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day12.sample()))).toBe(25);
});

test("reports how regions were settled and rewinds", () => {
  const { steps } = record(part1, farm);
  const report = day12.reporter(steps, 0);
  expect(report(1).detail).toBe("3 presents but 2 boxes, 10 of 10 cells: the search found an arrangement. 1 region fits so far.");
  expect(report(steps.length).rows.map((row) => row.value)).toEqual([1, 1, 1, 1, 2]);
  expect(report(steps.length).detail).toBe("2 presents and 16 boxes of 2 × 2: each present gets one. 2 regions fit so far.");
  expect(report(2).rows.find((row) => row.selected)?.label).toBe("too many cells");
  expect(report(0).rows.map((row) => row.value)).toEqual([0, 0, 0, 0, 0]);
});
