import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Machine, type Step } from "./solver.ts";

export const day10: Day<Machine[], Step> = {
  number: 10,
  stars: 2,
  goals: [
    "Find the fewest button presses that set every machine's lights to its diagram.",
    "Find the fewest button presses that bring every machine's counters to their joltage.",
  ],
  explanation: [
    "A button pressed twice changes no light, so part 1 tries every subset of buttons once: O(2^b) for b buttons on a machine.",
    "In part 2 the buttons pressed an odd number of times form one of those subsets, and what is left is the same problem at half the targets. Halving reaches zero in about log2 of the largest joltage levels, and a memo keeps the search small.",
    "On the panel each machine gets its own faceplate. The presses replay one after the other, the lamps toggle or the bars rise to their target mark, and every machine adds a bar to the chart of presses.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
