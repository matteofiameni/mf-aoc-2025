import { group } from "../../engine/hmi.ts";
import type { Reporter } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Ratings 9 to 3 have a row each; 1 and 2 share the last one, so the table keeps eight rows. */
const RATINGS = [9, 8, 7, 6, 5, 4, 3, 2];
const row = (rating: number) => Math.min(RATINGS.length - 1, 9 - rating);

export const reporter: Reporter<Step> = (steps) => {
  let picked = RATINGS.map(() => 0);
  let total = 0;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      picked = RATINGS.map(() => 0);
      total = 0;
      applied = 0;
    }
    for (; applied < target; applied++) {
      const step = steps[applied]!;
      for (const at of step.chosen) picked[row(step.ratings[at]!)]!++;
      total += step.joltage;
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const scale = Math.max(1, ...picked);
    const current = new Set(latest?.chosen.map((at) => row(latest.ratings[at]!)));

    let detail = "The total starts at 0";
    if (latest) {
      const first = latest.chosen[0]! + 1;
      const last = latest.chosen.at(-1)! + 1;
      const which = latest.chosen.length === 2 ? `Batteries ${first} and ${last}` : `${latest.chosen.length} batteries from position ${first} to ${last}`;
      detail = `${which} make ${latest.joltage}. Total ${group(total)}.`;
    }

    return {
      progress: { label: "Banks", value: `${target} / ${steps.length}` },
      phase: done ? "Every bank turned on" : latest ? `Bank ${target}: ${latest.ratings.length} batteries` : "No bank turned on yet",
      detail,
      heading: "Batteries turned on by rating",
      rows: RATINGS.map((rating, i) => ({
        label: i === RATINGS.length - 1 ? "Rating 1 or 2" : `Rating ${rating}`,
        value: picked[i]!,
        share: picked[i]! / scale,
        selected: !done && current.has(i),
      })),
    };
  };
};
