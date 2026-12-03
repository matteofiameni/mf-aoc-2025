import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Floor, type Step } from "./solver.ts";

export const day04: Day<Floor, Step> = {
  number: 4,
  stars: 2,
  goals: [
    "Count the rolls a forklift can reach: those with fewer than four rolls around them.",
    "Remove reachable rolls round after round until none is left within reach, and count them.",
  ],
  explanation: [
    "One pass over the floor counts the rolls around every cell, then a roll is reachable when fewer than four stand around it. Part 1 reads those counts row by row, in O(cells).",
    "Part 2 removes every reachable roll in rounds. Taking a roll only lowers the counts of its eight neighbours, so after the first scan a round checks just the cells around the rolls taken in the round before; the whole run stays O(cells).",
    "On the panel the floor is seen from above. In part 1 a sweep runs along each row and lights the reachable rolls in amber; in part 2 each round lights the rolls it takes, which then leave an empty outline; the finale shades them by round and darkens the rolls left. The trend counts the rolls per row or per round.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
