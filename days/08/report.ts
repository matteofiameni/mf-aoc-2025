import type { Reporter } from "../../engine/types.ts";
import { Circuits, type Step } from "./solver.ts";

const count = (value: number, noun: string) => `${value} ${noun}${value === 1 ? "" : "s"}`;

/** Circuits listed in the table, largest first. */
const SHOWN = 8;

export const reporter: Reporter<Step> = (steps) => {
  const boxes = steps[0]?.boxes ?? [];
  let circuits = new Circuits(boxes.length);
  let cables = 0;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      circuits = new Circuits(boxes.length);
      cables = 0;
      applied = 0;
    }
    for (; applied < target; applied++) {
      const step = steps[applied]!;
      if (circuits.join(step.a, step.b)) cables++;
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const roots = new Map<number, number>();
    for (let box = 0; box < boxes.length; box++) {
      const root = circuits.find(box);
      roots.set(root, (roots.get(root) ?? 0) + 1);
    }
    const largest = [...roots].sort((p, q) => q[1] - p[1] || p[0] - q[0]).slice(0, SHOWN);
    const current = latest ? circuits.find(latest.a) : -1;
    const length = latest
      ? Math.round(Math.hypot(...boxes[latest.a]!.map((value, axis) => value - boxes[latest.b]![axis]!)))
      : 0;
    return {
      progress: { label: "Circuits", value: String(circuits.count) },
      phase: done
        ? circuits.count === 1
          ? "One circuit holds every box"
          : `The ${steps.length} closest pairs are strung`
        : latest
          ? `Pair ${target}: boxes ${latest.a + 1} and ${latest.b + 1}, ${length} apart`
          : `${boxes.length} boxes, none connected`,
      detail: latest
        ? `${latest.joined ? "A cable joins two circuits" : "Already on the same circuit, no cable"}. ${count(cables, "cable")}, ${count(circuits.count, "circuit")}.`
        : "The closest pair is strung first",
      heading: "Largest circuits",
      rows: largest.map(([root, size], rank) => ({
        label: `Circuit ${rank + 1}`,
        value: `${size} ${size === 1 ? "box" : "boxes"}`,
        share: size / Math.max(1, boxes.length),
        selected: !done && root === current,
      })),
    };
  };
};
