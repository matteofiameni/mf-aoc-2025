import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day08 } from "./index.ts";
import { Circuits, largest, pairs, parse, part1, part2 } from "./solver.ts";

// Two clusters on a line and a far box: 0-1-2 at x = 0, 2, 5 and 3-4 at x = 100, 101.
const boxes = parse("0,0,0\n2,0,0\n5,0,0\n100,0,0\n101,0,0\n500,0,0");

test("reads positions", () => {
  expect(boxes[2]).toEqual([5, 0, 0]);
  expect(() => parse("1,2")).toThrow("not a position");
});

test("orders pairs by distance", () => {
  expect(pairs(boxes).slice(0, 4)).toEqual([[3, 4], [0, 1], [1, 2], [0, 2]]);
});

test("joins circuits once", () => {
  const circuits = new Circuits(3);
  expect(circuits.join(0, 1)).toBe(true);
  expect(circuits.join(1, 0)).toBe(false);
  expect(circuits.sizes()).toEqual([2, 1]);
});

test("multiplies the three largest circuits", () => {
  expect(solve(largest(3), boxes)).toBe(3 * 2 * 1);
  // The fourth pair, 0-2, is already connected.
  expect(solve(largest(4), boxes)).toBe(3 * 2 * 1);
});

test("multiplies the X of the pair that closes the single circuit", () => {
  // The far box at 500 joins last, through its closest box at 101.
  expect(solve(part2, boxes)).toBe(101 * 500);
  expect(() => solve(part2, parse("1,1,1"))).toThrow("no last connection");
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day08.sample()))).toBe(9744);
  expect(solve(part2, parse(day08.sample()))).toBe(7606309963);
});

test("reports the largest circuits and rewinds", () => {
  const { steps } = record(largest(4), boxes);
  const report = day08.reporter(steps, 0);
  expect(report(4).progress.value).toBe("3");
  expect(report(4).detail).toBe("Already on the same circuit, no cable. 3 cables, 3 circuits.");
  expect(report(4).rows.map((row) => row.value)).toEqual(["3 boxes", "2 boxes", "1 box"]);
  expect(report(1).phase).toBe("Pair 1: boxes 4 and 5, 1 apart");
  expect(report(1).rows[0]).toMatchObject({ value: "2 boxes", selected: true });
  expect(report(0).progress.value).toBe("6");
});
