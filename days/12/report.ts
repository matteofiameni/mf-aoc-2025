import type { Reporter } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Rows of the report, one per way a region can be settled. */
const OUTCOMES = ["boxes fit", "too many cells", "searched, fit", "searched, no fit"] as const;
const outcome = (step: Step) => (step.verdict === "searched" ? (step.fits ? "searched, fit" : "searched, no fit") : step.verdict);

function describe(step: Step): string {
  if (step.verdict === "too many cells") return `${step.cells} cells asked for an area of ${step.area}: they cannot fit.`;
  if (step.verdict === "boxes fit") return `${step.presents} presents and ${step.slots} boxes of ${step.tile} × ${step.tile}: each present gets one.`;
  return `${step.presents} presents but ${step.slots} boxes, ${step.cells} of ${step.area} cells: the search ${step.fits ? "found an arrangement" : "found none"}.`;
}

export const reporter: Reporter<Step> = (steps) => {
  let tally = new Map<string, number>();
  let fitting = 0;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      tally = new Map();
      fitting = 0;
      applied = 0;
    }
    for (; applied < target; applied++) {
      const step = steps[applied]!;
      tally.set(outcome(step), (tally.get(outcome(step)) ?? 0) + 1);
      if (step.fits) fitting++;
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    return {
      progress: { label: "Regions", value: `${target} / ${steps.length}` },
      phase: done ? "Every region checked" : latest ? `Region ${latest.region + 1}: ${latest.width} × ${latest.height}, ${latest.presents} presents` : "No region checked yet",
      detail: latest ? `${describe(latest)} ${fitting} ${fitting === 1 ? "region fits" : "regions fit"} so far.` : "Each region is settled by the cheapest check that decides it.",
      heading: "How regions were settled",
      rows: [
        ...OUTCOMES.map((label) => ({
          label,
          value: tally.get(label) ?? 0,
          share: target > 0 ? (tally.get(label) ?? 0) / target : 0,
          selected: !done && latest !== undefined && outcome(latest) === label,
        })),
        { label: "fitting", value: fitting, share: target > 0 ? fitting / target : 0 },
      ],
    };
  };
};
