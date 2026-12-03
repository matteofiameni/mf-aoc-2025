import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Box, type Step } from "./solver.ts";

export const day08: Day<Box[], Step> = {
  number: 8,
  stars: 2,
  goals: [
    "String the thousand closest pairs of boxes and multiply the sizes of the three largest circuits.",
    "Keep stringing the closest pairs until one circuit holds every box, then multiply the X of the last two boxes.",
  ],
  explanation: [
    "Every pair of boxes is sorted by squared distance, which keeps the order and stays exact: O(n² log n) for n boxes.",
    "A union-find joins the circuits of each pair in that order and tells in near constant time when two boxes already share one. Part 1 stops after a thousand pairs, part 2 when a single circuit is left.",
    "On the panel the boxes are seen from above. Each new cable reaches out in amber across the circuit it extends, a pair already connected flashes red, and the trend plots the circuits left.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
