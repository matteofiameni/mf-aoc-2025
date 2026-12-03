import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Step } from "./solver.ts";

export const day03: Day<number[][], Step> = {
  number: 3,
  stars: 2,
  goals: [
    "Turn on two batteries in each bank for the highest joltage, and add the joltages up.",
    "Turn on twelve batteries in each bank for the highest joltage, and add the joltages up.",
  ],
  explanation: [
    "The batteries turned on read as a number in bank order, so the first digit outweighs all the others. Each pick takes the leftmost highest rating, as long as enough batteries are left after it for the picks still to make, and the next pick searches only to its right.",
    "Part 1 makes two picks per bank, part 2 twelve; with k picks in a bank of n batteries each search is at most n long, so a bank costs O(k · n).",
    "On the panel the current bank is a row of cells, darker for a higher rating. Each pick underlines the window it may search, scans it and lights the battery it takes; the rack beside it keeps every bank with its picks.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
