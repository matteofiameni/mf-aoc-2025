import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Range, type Step } from "./solver.ts";

export const day02: Day<Range[], Step> = {
  number: 2,
  stars: 2,
  goals: [
    "Add up the IDs made of a block of digits repeated twice.",
    "Add up the IDs made of a block of digits repeated two or more times.",
  ],
  explanation: [
    "An ID made of a block repeated is the block times a multiplier of ones and zeros: 6464 is 64 × 101, 123123123 is 123 × 1001001. So the solver never walks a range: for each ID length and each repetition count it divides the range ends by the multiplier and lists the blocks in between.",
    "Part 1 only takes blocks repeated twice. Part 2 takes every repetition count that divides the length, and a set keeps an ID like 222222, which splits three ways, from being counted more than once. Each range costs time in proportion to its invalid IDs, not to its width.",
    "On the panel a sweep runs along each range and marks its invalid IDs on the number line, each one listed split into its blocks with its repetitions. The bars below count the invalid IDs of each range checked, and the finale lists the largest IDs of the run, the ones that weigh most in the sum.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
