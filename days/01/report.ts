import type { Reporter } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Sectors of the dial, 20 numbers each. */
const SECTORS = 5;
const span = (sector: number) => `${sector * 20} to ${sector * 20 + 19}`;

export const reporter: Reporter<Step> = (steps, part) => {
  let stops = new Array<number>(SECTORS).fill(0);
  let found = 0;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      stops = new Array<number>(SECTORS).fill(0);
      found = 0;
      applied = 0;
    }
    for (; applied < target; applied++) {
      const step = steps[applied]!;
      stops[Math.floor(step.to / 20)]!++;
      found += part === 0 ? (step.to === 0 ? 1 : 0) : step.zeros;
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const scale = Math.max(1, ...stops);
    const what = part === 0 ? "stops on 0" : "clicks on 0";
    return {
      progress: { label: "Rotations", value: `${target} / ${steps.length}` },
      phase: done
        ? "Every rotation done"
        : latest
          ? `Rotation ${target}: ${latest.clicks < 0 ? "left" : "right"} ${Math.abs(latest.clicks)} clicks`
          : "The dial points at 50",
      detail: latest
        ? `From ${latest.from} to ${latest.to}${part === 1 && latest.zeros > 0 ? `, reaching 0 ${latest.zeros === 1 ? "once" : latest.zeros === 2 ? "twice" : `${latest.zeros} times`}` : ""}. ${found} ${what} so far.`
        : `No ${what} yet`,
      heading: "Where the dial stops",
      rows: Array.from({ length: SECTORS }, (_, sector) => ({
        label: span(sector),
        value: stops[sector]!,
        share: stops[sector]! / scale,
        selected: !done && latest !== undefined && Math.floor(latest.to / 20) === sector,
      })),
    };
  };
};
