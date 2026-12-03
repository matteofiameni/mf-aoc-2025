import { expect, test } from "bun:test";
import { group } from "../../engine/hmi.ts";
import { record, solve } from "../../engine/run.ts";
import { day02 } from "./index.ts";
import { block, invalidIn, parse, part1, part2, repeated } from "./solver.ts";

test("reads ranges from one line", () => {
  expect(parse("11-22,95-115,\n")).toEqual([{ first: 11, last: 22 }, { first: 95, last: 115 }]);
  expect(() => parse("1-2,x")).toThrow("not a range");
});

test("builds repeated IDs from their block", () => {
  expect(repeated(2, 2, { first: 1000, last: 9999 }).slice(0, 2)).toEqual([1010, 1111]);
  expect(repeated(1, 3, { first: 100, last: 400 })).toEqual([111, 222, 333]);
});

test("finds IDs repeated twice", () => {
  const twice = () => [2];
  expect(invalidIn({ first: 11, last: 22 }, twice)).toEqual([11, 22]);
  expect(invalidIn({ first: 95, last: 115 }, twice)).toEqual([99]);
  expect(invalidIn({ first: 998, last: 1012 }, twice)).toEqual([1010]);
  expect(invalidIn({ first: 101, last: 999 }, twice)).toEqual([]);
  expect(solve(part1, parse("11-22,95-115,998-1012"))).toBe(11 + 22 + 99 + 1010);
});

test("finds IDs repeated two or more times, once each", () => {
  const all = (length: number) => Array.from({ length: length - 1 }, (_, i) => i + 2);
  expect(invalidIn({ first: 95, last: 115 }, all)).toEqual([99, 111]);
  expect(invalidIn({ first: 222220, last: 222224 }, all)).toEqual([222222]);
  expect(invalidIn({ first: 1111111, last: 1111111 }, all)).toEqual([1111111]);
  expect(solve(part2, parse("95-115,998-1012"))).toBe(99 + 111 + 999 + 1010);
});

test("records the block of each invalid ID", () => {
  const { steps } = record(part2, parse("95-115,1188511880-1188511890,222220-222224"));
  expect(steps.map((step) => step.blocks)).toEqual([[1, 1], [5], [1]]);
  expect(block(123123, () => [2])).toBe(3);
  expect(block(121212, (length) => [2, 3, 6].filter((times) => times <= length))).toBe(2);
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day02.sample()))).toBe(28235409013);
  expect(solve(part2, parse(day02.sample()))).toBe(34529129848);
});

test("reports the invalid IDs found and rewinds", () => {
  const { steps } = record(part1, parse("11-22,95-115,1188511880-1188511890"));
  const report = day02.reporter(steps, 0);
  expect(report(3).detail).toBe(`1 invalid ID, the last 1188511885 = 11885 × 2. 4 found, summing to ${group(1188512017)}.`);
  expect(report(3).rows.map((row) => [row.label, row.value])).toEqual([["2 digits", 3], ["10 digits", 1]]);
  expect(report(1).rows.find((row) => row.selected)?.label).toBe("2 digits");
  expect(report(0).detail).toBe("The sum starts at 0");
  expect(report(2).rows.map((row) => row.value)).toEqual([3, 0]);
});
