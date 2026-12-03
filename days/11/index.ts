import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Rack, type Step } from "./solver.ts";

export const day11: Day<Rack, Step> = {
  number: 11,
  stars: 2,
  goals: ["Count the paths from you to out.", "Count the paths from svr to out that pass through both dac and fft."],
  explanation: [
    "The rack is acyclic, so the devices can be sorted along the flow: each device then hands its count of paths to its outputs, and the count at the target is the answer. That is linear in devices and links, and the counts grow past 64 bits, so they are big integers.",
    "Part 2 splits a route into three legs, svr to the first of dac and fft, then to the second, then to out, and multiplies their counts. Only one order can have paths in an acyclic rack, but both are tried.",
    "The panel draws the rack as a block diagram, one column per level, where the level is the longest path from the source. Counted devices turn dark with their count, the device being counted passes it on in amber, and each finished leg lights its paths in green while the readout multiplies the legs.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
