import { group } from "../../engine/hmi.ts";
import type { Reporter } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Problems listed in the table: the latest ones. */
const RECENT = 8;

export const reporter: Reporter<Step> = (steps, part) => {
  // Results span many orders of magnitude, so the meters compare their lengths in digits.
  const digits = steps.map((step) => step.result.toString().length);
  const widest = Math.max(1, ...digits);
  let total = 0n;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      total = 0n;
      applied = 0;
    }
    for (; applied < target; applied++) total += steps[applied]!.result;
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const reading = part === 0 ? "row by row" : "column by column, right to left";
    const sign = latest?.op === "+" ? " + " : " × ";
    return {
      progress: { label: "Problems", value: `${target} / ${steps.length}` },
      phase: done
        ? "Every problem solved"
        : latest
          ? `Problem ${latest.index + 1}: ${latest.numbers.length} numbers ${latest.op === "+" ? "added" : "multiplied"}`
          : `The sheet is read ${reading}`,
      detail: latest ? `${latest.numbers.join(sign)} = ${group(latest.result)}. Total ${group(total)}.` : "No problem solved yet",
      heading: "Latest results",
      rows: steps.slice(Math.max(0, target - RECENT), target).map((step, i, shown) => ({
        label: `Problem ${step.index + 1} ${step.op === "+" ? "+" : "×"}`,
        value: group(step.result),
        share: digits[step.index]! / widest,
        selected: !done && i === shown.length - 1,
      })),
    };
  };
};
