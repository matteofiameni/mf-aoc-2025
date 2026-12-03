import type { Solver } from "../../engine/types.ts";

/** Numbers on the dial: 0 to 99. */
export const SIZE = 100;
export const START = 50;

/** A rotation as a signed number of clicks: negative to the left, positive to the right. */
export function parse(raw: string): number[] {
  return raw
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const match = line.trim().match(/^([LR])(\d+)$/);
      if (!match) throw new Error(`"${line.trim()}" is not a rotation`);
      return (match[1] === "L" ? -1 : 1) * Number(match[2]);
    });
}

const wrap = (value: number) => ((value % SIZE) + SIZE) % SIZE;

/** Clicks that land on 0 while turning `clicks` from `from`, the last click included. */
export function zeros(from: number, clicks: number): number {
  if (clicks >= 0) return Math.floor((from + clicks) / SIZE);
  // Turning left from `from`, the first 0 comes after `from` clicks (a full turn when already on 0).
  const first = from === 0 ? SIZE : from;
  return -clicks < first ? 0 : Math.floor((-clicks - first) / SIZE) + 1;
}

export type Step = { type: "turn"; from: number; clicks: number; to: number; zeros: number };

function dial(count: (step: Step) => number): Solver<number[], Step> {
  return function* (rotations) {
    let at = START;
    let total = 0;
    for (const clicks of rotations) {
      const step: Step = { type: "turn", from: at, clicks, to: wrap(at + clicks), zeros: zeros(at, clicks) };
      total += count(step);
      at = step.to;
      yield step;
    }
    return total;
  };
}

/** Rotations that leave the dial on 0. */
export const part1 = dial((step) => (step.to === 0 ? 1 : 0));
/** Clicks that reach 0, during a rotation or at its end; whole turns are counted without walking them. */
export const part2 = dial((step) => step.zeros);
