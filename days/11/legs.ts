import { group } from "../../engine/hmi.ts";
import type { Step } from "./solver.ts";

/** A count from one device to another: the steps it took and the paths that reach its target. */
export type Leg = { name: string; from: string; to: string; start: number; end: number; result: bigint };

/** Splits the steps into legs; a leg ends when its target is reached or every device after its source is counted. */
export function legs(steps: Step[]): Leg[] {
  const found: Leg[] = [];
  steps.forEach((step, i) => {
    const last = found.at(-1);
    if (last && last.name === step.leg) {
      last.end = i + 1;
    } else {
      const [from, to] = step.leg.split(" → ") as [string, string];
      found.push({ name: step.leg, from, to, start: i, end: i + 1, result: 0n });
    }
  });
  for (const leg of found) {
    const last = steps[leg.end - 1]!;
    leg.result = last.device === leg.to ? last.paths : 0n;
  }
  return found;
}

/** Legs grouped by route: a route starts again from the source of the first leg. */
export function routes(found: Leg[]): number[][] {
  const grouped: number[][] = [];
  found.forEach((leg, i) => {
    if (i === 0 || leg.from === found[0]!.from) grouped.push([i]);
    else grouped.at(-1)!.push(i);
  });
  return grouped;
}

/** Up to seven digits in full, longer counts as their leading digits and their length. */
export function compact(value: bigint): string {
  const digits = value.toString();
  if (digits.length <= 7) return group(digits);
  return `${digits[0]}.${digits.slice(1, 3)}e${digits.length - 1}`;
}
