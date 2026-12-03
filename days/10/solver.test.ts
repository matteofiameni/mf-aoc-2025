import { expect, test } from "bun:test";
import { record, solve } from "../../engine/run.ts";
import { day10 } from "./index.ts";
import { fewestForJoltage, fewestForLights, parse, part1, part2 } from "./solver.ts";

const [machine] = parse("[#.#] (0) (0,1) (1,2) (2) {4,3,5}");

test("reads a machine", () => {
  expect(machine).toEqual({ lights: [true, false, true], buttons: [[0], [0, 1], [1, 2], [2]], joltage: [4, 3, 5] });
  expect(() => parse("[#.] (0) {1}")).toThrow("2 lights but 1 joltages");
  expect(() => parse("[#.] (3) {1,1}")).toThrow("missing light");
  expect(() => parse("#. (0) {1,1}")).toThrow("not a machine");
});

test("presses each button at most once for the lights", () => {
  // (0) and (2) light both ends; (0,1) with (1,2) does it too, also in two presses.
  expect(fewestForLights(machine!).reduce((a, b) => a + b)).toBe(2);
  expect(solve(part1, parse("[...] (0) {0,0,0}"))).toBe(0);
});

test("finds the fewest presses for the joltage", () => {
  const counts = fewestForJoltage(machine!);
  const reached = [0, 0, 0];
  counts.forEach((times, button) => {
    for (const counter of machine!.buttons[button]!) reached[counter]! += times;
  });
  expect(reached).toEqual([4, 3, 5]);
  // Counter 0 needs 4 presses of (0) or (0,1), counter 2 needs 5 of (1,2) or (2), and they share none.
  expect(counts.reduce((a, b) => a + b)).toBe(9);
  expect(solve(part2, parse("[.] (0) {7}"))).toBe(7);
  expect(() => fewestForJoltage(parse("[..] (0) {1,1}")[0]!)).toThrow("no combination");
});

test("solves its generated sample", () => {
  expect(solve(part1, parse(day10.sample()))).toBe(59);
  expect(solve(part2, parse(day10.sample()))).toBe(940);
});

test("reports the presses per machine and rewinds", () => {
  const { steps } = record(part2, parse("[#.#] (0) (0,1) (1,2) (2) {4,3,5}\n[.] (0) {7}"));
  expect(steps[1]).toMatchObject({ counts: [7], goal: "joltage", setup: { joltage: [7] } });
  const report = day10.reporter(steps, 1);
  expect(report(2).progress.value).toBe("16");
  expect(report(2).rows.map((row) => row.value)).toEqual([9, 7]);
  expect(report(1).detail).toBe("(0) ×2, (0,1) ×2, (1,2) ×1, (2) ×4. 9 presses here, 9 in total.");
  expect(report(1).rows[0]!.selected).toBe(true);
  expect(report(0).rows).toEqual([]);
});
