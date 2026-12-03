import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { type Farm, parse, part1, type Step } from "./solver.ts";

export const day12: Day<Farm, Step> = {
  number: 12,
  // The second star comes without a second puzzle.
  stars: 2,
  goals: ["Count the regions that can hold all of their presents."],
  explanation: [
    "Packing shapes is hard in general, so each region first meets two cheap bounds. If the presents need more cells than the region has, they cannot fit; if the region holds a separate 3 × 3 box for every present, they fit as written.",
    "Only the regions between the two bounds go to a backtracking search, which is exponential but places presents of one shape in increasing order to skip their permutations. The bounds are constant time per region, so most inputs never reach the search.",
    "The panel draws the region being checked with its presents, box by box or as the search placed them, the two bounds as meters against their limits, and a lamp for every region: green when the boxes fit, red when there are too many cells, amber when it took a search.",
  ],
  parse,
  parts: [part1],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
