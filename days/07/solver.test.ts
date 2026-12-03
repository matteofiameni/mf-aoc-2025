import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day07 } from "./index.ts";
import { magnitude, parse, part1, part2 } from "./solver.ts";

const manifold = ["..S..", ".....", "..^..", ".....", ".^.^.", "....."].join("\n");

test("reads the manifold", () => {
  expect(parse(manifold).start).toBe(2);
  expect(() => parse(".....")).toThrow("no entry point");
  expect(() => parse("S.\n.x")).toThrow("row 2");
});

test("counts the splitters a beam reaches", () => {
  expect(solve(part1, parse(manifold))).toBe(3);
  // Splitters at the edge still count, and an unreached splitter does not.
  expect(solve(part1, parse("..S..\n..^..\n.^.^.\n^....\n....^"))).toBe(5);
  expect(solve(part1, parse("S..\n...\n..^"))).toBe(0);
});

test("counts the timelines of one particle", () => {
  expect(solve(part2, parse(manifold))).toBe("4");
  expect(solve(part2, parse("S..\n...\n..^"))).toBe("1");
  // A full triangle of splitters doubles the paths on every row.
  expect(solve(part2, parse(["...S...", "...^...", "..^.^..", ".^.^.^."].join("\n")))).toBe("8");
});

test("measures counts beyond 2^53 by their digits", () => {
  expect(magnitude(1000n)).toBeCloseTo(3);
  expect(magnitude(10n ** 40n * 2n)).toBeCloseTo(40 + Math.log10(2));
  expect(magnitude(0n)).toBe(0);
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day07.sample()))).toBe(81);
  expect(solve(part2, parse(day07.sample()))).toBe("17651");
});

test("reports the splitters and timelines per row and rewinds", () => {
  const { steps } = record(part1, parse(manifold));
  const report = day07.reporter(steps, 0);
  expect(report(3).phase).toBe("Row 3: 1 splitter hit, 2 beams leave it");
  expect(report(steps.length).detail).toBe("3 splitters hit so far.");
  expect(report(3).detail).toBe("1 splitter hit so far.");
  expect(day07.reporter(steps, 1)(steps.length).detail).toBe("4 timelines after this row.");
  expect(report(0).phase).toBe("The beam enters at S");
});
