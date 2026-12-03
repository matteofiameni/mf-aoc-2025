import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day05 } from "./index.ts";
import { find, merge, parse, part1, part2 } from "./solver.ts";

const database = "2-4\n9-13\n15-19\n11-17\n\n0\n4\n7\n10\n16\n31\n";

test("reads ranges and IDs", () => {
  const { fresh, available } = parse(database.replaceAll("\n", "\r\n"));
  expect(fresh[0]).toEqual({ first: 2, last: 4 });
  expect(available).toEqual([0, 4, 7, 10, 16, 31]);
  expect(() => parse("3-x\n\n1")).toThrow("not a range");
});

test("merges overlapping and touching ranges", () => {
  expect(merge(parse(database).fresh)).toEqual([{ first: 2, last: 4 }, { first: 9, last: 19 }]);
  expect(merge([{ first: 6, last: 8 }, { first: 3, last: 5 }])).toEqual([{ first: 3, last: 8 }]);
});

test("finds the range of an ID", () => {
  const merged = [{ first: 3, last: 5 }, { first: 10, last: 20 }];
  expect([2, 3, 5, 6, 10, 20, 21].map((id) => find(merged, id))).toEqual([-1, 0, 0, -1, 1, 1, -1]);
});

test("counts the fresh ingredients", () => {
  expect(solve(part1, parse(database))).toBe(3);
});

test("counts every fresh ID once", () => {
  expect(solve(part2, parse(database))).toBe(3 + 11);
  expect(solve(part2, parse("1-1\n1-1\n\n"))).toBe(1);
});

test("records the probes of the binary search", () => {
  const merged = [{ first: 3, last: 5 }, { first: 10, last: 20 }, { first: 30, last: 40 }];
  const probes: number[] = [];
  expect(find(merged, 25, probes)).toBe(-1);
  expect(probes).toEqual([1, 2]);
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day05.sample()))).toBe(22);
  expect(solve(part2, parse(day05.sample()))).toBe(28170967147);
});

test("reports the fresh IDs per range and rewinds", () => {
  const { steps } = record(part1, parse(database));
  const report = day05.reporter(steps, 0);
  expect(report(1).phase).toBe("4 ranges merged into 2");
  expect(report(steps.length).rows.map((row) => row.value)).toEqual(["1", "2", "3"]);
  expect(report(steps.length).detail).toBe("3 fresh and 3 spoiled IDs.");
  expect(report(2).phase).toBe("ID 0 is spoiled");
  expect(report(2).rows.find((row) => row.selected)?.label).toBe("Spoiled");
  expect(report(0).progress.value).toBe("0 / 6");
});

test("reports the measured lengths in part 2", () => {
  const { steps } = record(part2, parse(database));
  const report = day05.reporter(steps, 1);
  expect(report(2).detail).toBe("3 IDs, 3 in total.");
  expect(report(steps.length).rows.map((row) => row.value)).toEqual(["3", "11"]);
});
