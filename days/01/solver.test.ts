import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day01 } from "./index.ts";
import { parse, part1, part2, zeros } from "./solver.ts";

/** Click by click, as a reference for `zeros`. */
function walk(from: number, clicks: number): number {
  let at = from;
  let hits = 0;
  for (let i = 0; i < Math.abs(clicks); i++) {
    at = (at + Math.sign(clicks) + 100) % 100;
    if (at === 0) hits++;
  }
  return hits;
}

test("reads rotations", () => {
  expect(parse("L68\r\nR48\n")).toEqual([-68, 48]);
  expect(() => parse("X3")).toThrow("not a rotation");
});

test("counts zeros like a click-by-click walk", () => {
  for (const from of [0, 1, 50, 99]) {
    for (const clicks of [-250, -201, -200, -100, -99, -50, -1, 0, 1, 49, 50, 99, 100, 101, 1000]) {
      expect(zeros(from, clicks)).toBe(walk(from, clicks));
    }
  }
});

test("counts rotations that stop on zero", () => {
  expect(solve(part1, parse("L50\nR100\nL1\nR1"))).toBe(3);
});

test("counts every click on zero", () => {
  expect(solve(part2, parse("R1000"))).toBe(10);
  expect(solve(part2, parse("L50\nL1\nR1"))).toBe(2);
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day01.sample()))).toBe(40);
  expect(solve(part2, parse(day01.sample()))).toBe(204);
});

test("reports where the dial stops and rewinds", () => {
  const { steps } = record(part2, parse("R150\nL30\nL70"));
  const report = day01.reporter(steps, 1);
  expect(report(1).detail).toBe("From 50 to 0, reaching 0 twice. 2 clicks on 0 so far.");
  expect(report(3).rows.map((row) => row.value)).toEqual([2, 0, 0, 1, 0]);
  expect(report(0).detail).toBe("No clicks on 0 yet");
});
