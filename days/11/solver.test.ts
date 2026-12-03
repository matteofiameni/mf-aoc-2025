import { expect, test } from "bun:test";
import { group } from "../../engine/hmi.ts";
import { record, solve } from "../../engine/run.ts";
import { day11 } from "./index.ts";
import { compact } from "./legs.ts";
import { order, parse, part1, part2 } from "./solver.ts";

// you → a, b; a → c, out; b → c; c → out: paths you-a-out, you-a-c-out, you-b-c-out.
const rack = parse("you: a b\na: c out\nb: c\nc: out\nz: you");

test("reads devices", () => {
  expect(rack.get("a")).toEqual(["c", "out"]);
  expect(() => parse("a: b\na: c")).toThrow("listed twice");
  expect(() => parse("A: b")).toThrow("not a device");
});

test("orders devices along the flow", () => {
  const sorted = order(rack, "you");
  expect(sorted[0]).toBe("you");
  expect(sorted.indexOf("c")).toBeGreaterThan(sorted.indexOf("b"));
  expect(sorted.at(-1)).toBe("out");
  expect(() => order(parse("you: a\na: you"), "you")).toThrow("loops back");
});

test("counts paths to the output", () => {
  expect(solve(part1, rack)).toBe("3");
  expect(solve(part1, parse("you: a\nb: out"))).toBe("0");
});

test("counts paths through both dac and fft", () => {
  // Four paths pass fft then dac (through x or not, through y or not); svr-x-out skips both.
  const server = parse("svr: x fft\nx: fft out\nfft: dac y\ny: dac\ndac: out");
  expect(solve(part2, server)).toBe("4");
  expect(solve(part2, parse("svr: dac\ndac: out\nfft: out"))).toBe("0");
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day11.sample()))).toBe("60");
  expect(solve(part2, parse(day11.sample()))).toBe("40");
});

test("reports the paths per leg and rewinds", () => {
  const { steps } = record(part2, parse("svr: x fft\nx: fft out\nfft: dac y\ny: dac\ndac: out"));
  const report = day11.reporter(steps, 1);
  expect(report(3).detail).toBe("fft is reached by 2 paths from svr.");
  expect(report(7).detail).toBe("out is reached by 1 path from dac. fft is out of reach.");
  const done = report(steps.length);
  expect(done.rows.map((row) => row.value)).toEqual(["4", "0", "2", "2", "1", "4"]);
  expect(report(2).rows[0]).toEqual({ label: "svr → dac", value: "counting", share: 0.4, selected: true });
  expect(report(2).rows.at(-1)?.value).toBe("0");
});

test("writes long counts as leading digits and length", () => {
  expect(compact(1234567n)).toBe(group(1234567));
  expect(compact(123456789012n)).toBe("1.23e11");
});
