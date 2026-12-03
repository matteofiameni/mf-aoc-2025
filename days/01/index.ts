import type { Day } from "../../engine/types.ts";
import { reporter } from "./report.ts";
import { sample } from "./sample.ts";
import { parse, part1, part2, type Step } from "./solver.ts";

export const day01: Day<number[], Step> = {
  number: 1,
  stars: 2,
  goals: [
    "Count the rotations that leave the dial on 0.",
    "Count every click that brings the dial to 0, during a rotation or at its end.",
  ],
  explanation: [
    "The dial has 100 positions, so each rotation is an addition modulo 100. Part 1 only checks where each rotation stops.",
    "Part 2 counts the zeros a rotation passes without walking its clicks. Turning right from p by k clicks passes 0 floor((p + k) / 100) times; turning left, the first 0 comes after p clicks, or a full turn when p is 0, and then one every 100 clicks.",
    "On the panel the dial turns through every click of the rotation, the trend below plots where it stopped, and every 0 is marked on the trend.",
  ],
  parse,
  parts: [part1, part2],
  sample,
  reporter,
  scene: async () => (await import("./scene.ts")).scene,
};
