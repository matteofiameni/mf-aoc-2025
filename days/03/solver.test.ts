import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day03 } from "./index.ts";
import { parse, part1, part2, pick } from "./solver.ts";

test("reads banks", () => {
  expect(parse("12\r\n93\n")).toEqual([[1, 2], [9, 3]]);
  expect(() => parse("120")).toThrow("not a bank");
});

test("picks the leftmost highest digits that leave room", () => {
  expect(pick([1, 9, 2, 9], 2)).toEqual([1, 3]);
  expect(pick([3, 1, 2], 2)).toEqual([0, 2]);
  expect(pick([1, 2, 9], 2)).toEqual([1, 2]);
  expect(() => pick([1], 2)).toThrow("cannot turn on");
});

test("adds the best joltage of each bank", () => {
  expect(solve(part1, parse("1929\n312\n129"))).toBe(99 + 32 + 29);
});

test("turns on twelve batteries", () => {
  expect(solve(part2, parse("9876543211119"))).toBe(987654321119);
  expect(solve(part2, parse("111111111111"))).toBe(111111111111);
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day03.sample()))).toBe(3011);
  expect(solve(part2, parse(day03.sample()))).toBe(29667331768364);
});

test("reports the batteries turned on and rewinds", () => {
  const { steps } = record(part1, parse("1929\n312\n129"));
  const report = day03.reporter(steps, 0);
  expect(report(2).detail).toBe("Batteries 1 and 3 make 32. Total 131.");
  expect(report(3).rows.find((row) => row.label === "Rating 9")?.value).toBe(3);
  expect(report(2).rows.filter((row) => row.selected).map((row) => row.label)).toEqual(["Rating 3", "Rating 1 or 2"]);
  expect(report(0).detail).toBe("The total starts at 0");
  expect(report(1).rows.find((row) => row.label === "Rating 9")?.value).toBe(2);
});
