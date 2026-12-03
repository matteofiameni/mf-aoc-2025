import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Problem, type Step } from "./solver.ts";

export const day06: Day<Problem[], Step> = {
  number: 6,
  stars: 2,
  goals: ["Read each problem's numbers row by row, solve it and add up the results.", "Read each problem's numbers column by column, right to left, and add up the results."],
  explanation: [
    "The sheet is split into problems at the columns that are blank from top to bottom, so the whole parse is one pass over the characters. Products outgrow 2^53, so every result and the total are bigints.",
    "Part 1 reads one number per row of a problem. Part 2 reads one number per column, top digit first; the columns run right to left, which neither addition nor multiplication minds.",
    "On the panel the sheet scrolls to each problem, the row or column being read lights up in amber, and the adder below stacks the numbers and shows the result as the grand total grows.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
