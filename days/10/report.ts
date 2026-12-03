import { group } from "../../engine/hmi.ts";
import type { Reporter } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Machines listed in the table: the latest ones, up to the current machine. */
const SHOWN = 8;

export const reporter: Reporter<Step> = (steps) => {
  const most = Math.max(1, ...steps.map((step) => step.total));
  let sum = 0;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      sum = 0;
      applied = 0;
    }
    for (; applied < target; applied++) sum += steps[applied]!.total;
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const what = latest?.goal === "joltage" ? "counters" : "lights";
    const pressed = latest
      ? latest.counts
          .map((times, button) => (times > 0 ? `(${latest.setup.buttons[button]!.join(",")}) ×${times}` : ""))
          .filter(Boolean)
          .join(", ")
      : "";
    return {
      progress: { label: "Presses", value: group(sum) },
      phase: done
        ? "Every machine is set"
        : latest
          ? `Machine ${target} of ${steps.length}: ${latest.setup.lights.length} ${what}, ${latest.setup.buttons.length} buttons`
          : `${steps.length} machines to set`,
      detail: latest
        ? `${pressed || "No button to press"}. ${latest.total} presses here, ${group(sum)} in total.`
        : "Each machine gets the fewest presses that set it",
      heading: "Presses per machine",
      rows: steps.slice(Math.max(0, target - SHOWN), target).map((step) => ({
        label: `Machine ${step.machine + 1}`,
        value: step.total,
        share: step.total / most,
        selected: !done && step === latest,
      })),
    };
  };
};
