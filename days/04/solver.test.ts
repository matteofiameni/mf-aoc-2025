import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day04 } from "./index.ts";
import { neighbours, parse, part1, part2 } from "./solver.ts";

test("reads the floor", () => {
  const floor = parse("@.\r\n.@\n");
  expect([floor.rows, floor.cols, [...floor.rolls]]).toEqual([2, 2, [1, 0, 0, 1]]);
  expect(() => parse("@x")).toThrow("neither a roll nor floor");
});

test("finds neighbours inside the grid", () => {
  const floor = parse("...\n...\n...");
  expect(neighbours(floor, 0)).toEqual([1, 3, 4]);
  expect(neighbours(floor, 4).length).toBe(8);
});

test("counts the rolls with fewer than four neighbours", () => {
  // The centre of a full 3 × 3 block has eight neighbours, each edge roll five, each corner three.
  expect(solve(part1, parse("@@@\n@@@\n@@@"))).toBe(4);
  expect(solve(part1, parse("@.@\n.@.\n@.@"))).toBe(4);
});

test("removes rolls in rounds until none is reachable", () => {
  expect(solve(part2, parse("@@@\n@@@\n@@@"))).toBe(9);
  // In a full 5 × 5 block only the corners go: the rolls beside them keep four neighbours.
  expect(solve(part2, parse("@@@@@\n@@@@@\n@@@@@\n@@@@@\n@@@@@"))).toBe(4);
  expect(solve(part2, parse("@.@\n.@.\n@.@"))).toBe(5);
});

test("scans one row per step in part 1", () => {
  const { steps } = record(part1, parse("@@@\n@@@\n@@@"));
  expect(steps.map((step) => step.cells)).toEqual([[0, 2], [], [6, 8]]);
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day04.sample()))).toBe(151);
  expect(solve(part2, parse(day04.sample()))).toBe(398);
});

test("reports the reachable rolls and rewinds", () => {
  const { steps } = record(part1, parse("@@@\n@@@\n@@@"));
  const report = day04.reporter(steps, 0);
  expect(report(2).detail).toBe("2 of the 6 rolls scanned so far can be reached.");
  expect(report(3).rows.map((row) => row.value)).toEqual([2, 0, 2]);
  expect(report(1).rows.find((row) => row.selected)?.label).toBe("Rows 1 to 1");
  expect(report(0).rows.map((row) => row.value)).toEqual([0, 0, 0]);
});

test("reports the rounds of removal", () => {
  const { steps } = record(part2, parse("@.@\n.@.\n@.@"));
  const report = day04.reporter(steps, 1);
  expect(report(1).detail).toBe("4 removed so far, 1 roll left.");
  expect(report(steps.length).phase).toBe("No roll left within reach");
  expect(report(steps.length).rows.map((row) => [row.label, row.value])).toEqual([["Round 1", 4], ["Round 2", 1]]);
  expect(report(0).detail).toBe("5 rolls on the floor");
});
