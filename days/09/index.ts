import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Step, type Tile } from "./solver.ts";

export const day09: Day<Tile[], Step> = {
  number: 9,
  stars: 2,
  goals: [
    "Find the largest rectangle with two red tiles as opposite corners.",
    "Find the largest such rectangle that stays on or inside the loop of red tiles.",
  ],
  explanation: [
    "Every pair of red tiles is a candidate rectangle, so part 1 tries them all in O(n²) for n tiles.",
    "For part 2 only the coordinates of red tiles matter: the floor is compressed to them and the gaps between them, the loop is drawn on that small grid and the outside is flooded from the border. A prefix sum of the outside cells then checks any rectangle in constant time, and only rectangles larger than the best are checked.",
    "On the panel each red tile in turn is the first corner. The best rectangle so far is outlined in amber, a larger one that leaves the loop flashes red, and the trend plots the best area.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
