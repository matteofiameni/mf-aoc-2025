import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Database, type Step } from "./solver.ts";

export const day05: Day<Database, Step> = {
  number: 5,
  stars: 2,
  goals: ["Count the available ingredient IDs that fall in a fresh range.", "Count every ID that any fresh range covers."],
  explanation: [
    "The ranges are sorted by their first ID and merged where they overlap or touch, in O(r log r). The merged ranges are disjoint and ordered, so part 1 finds each ingredient with a binary search, in O(log r) per ID.",
    "Part 2 never lists the IDs: the merged ranges do not overlap, so their lengths add up to the answer.",
    "IDs have fifteen digits, so the panel draws a rank scale: every merged range gets the same width, and the ladder below it gives the true IDs. In part 1 the amber bracket narrows with each probe of the search, and every ID is marked green when fresh or red when spoiled; in part 2 the ranges are measured one at a time and the counter adds up their lengths.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
