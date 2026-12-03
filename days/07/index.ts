import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Manifold, type Step } from "./solver.ts";

export const day07: Day<Manifold, Step> = {
  number: 7,
  stars: 2,
  goals: ["Count the splitters that a beam reaches.", "Count the timelines of a single particle falling through the manifold."],
  explanation: [
    "The beams fall one row at a time, so each row only needs the columns the row above left lit: a splitter sends its beam to both sides, and beams that meet merge. One pass over the grid, O(rows × columns).",
    "For part 2 every column carries the number of paths that reach it instead of a lit flag; a splitter passes its count to both sides and counts that meet add up. The counts grow like 2^rows, so they are bigints.",
    "On the panel the beams fall row by row and the splitters they hit light up, while the unreached ones stay grey. Below the grid, a bar per column gives the timelines that reach it, on a logarithmic scale.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
