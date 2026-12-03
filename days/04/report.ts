import type { Reporter } from "../../engine/types.ts";
import { CROWD, type Step } from "./solver.ts";

const ROWS = 8;

export const reporter: Reporter<Step> = (steps) => {
  const floor = steps[0]?.floor;
  const rolls = floor ? floor.rolls.reduce((total, roll) => total + roll, 0) : 0;
  // Part 1 groups the floor into bands of rows; part 2 lists the latest rounds.
  const band = Math.max(1, Math.ceil((floor?.rows ?? 0) / ROWS));
  const bands = Math.ceil((floor?.rows ?? 0) / band);
  const largest = Math.max(1, ...steps.map((step) => step.cells.length));

  let counts = new Array<number>(bands).fill(0);
  let found = 0;
  let scanned = 0;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      counts = new Array<number>(bands).fill(0);
      found = 0;
      scanned = 0;
      applied = 0;
    }
    for (; applied < target; applied++) {
      const step = steps[applied]!;
      found += step.cells.length;
      if (step.type === "row") {
        counts[Math.floor(step.row / band)]! += step.cells.length;
        for (let cell = step.row * step.floor.cols; cell < (step.row + 1) * step.floor.cols; cell++) scanned += step.floor.rolls[cell]!;
      }
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;

    if (steps[0]?.type !== "round") {
      const scale = Math.max(1, ...counts);
      const row = latest?.type === "row" ? latest.row : -1;
      return {
        progress: { label: "Rows scanned", value: `${target} / ${steps.length}` },
        phase: done ? "Every row scanned" : latest ? `Row ${row + 1}: ${latest.cells.length} reachable` : "No row scanned yet",
        detail: latest
          ? `${found} of the ${scanned} rolls scanned so far can be reached.`
          : `A forklift reaches a roll with fewer than ${CROWD} rolls around it`,
        heading: "Reachable rolls by rows",
        rows: counts.map((count, i) => ({
          label: `Rows ${i * band + 1} to ${Math.min(floor!.rows, (i + 1) * band)}`,
          value: count,
          share: count / scale,
          selected: !done && row >= 0 && Math.floor(row / band) === i,
        })),
      };
    }

    const first = Math.max(0, target - ROWS);
    return {
      progress: { label: "Rounds", value: `${target} / ${steps.length}` },
      phase: done ? "No roll left within reach" : latest ? `Round ${target}: ${latest.cells.length} removed` : "No roll removed yet",
      detail: latest ? `${found} removed so far, ${rolls - found} ${rolls - found === 1 ? "roll" : "rolls"} left.` : `${rolls} rolls on the floor`,
      heading: "Rolls removed in the latest rounds",
      rows: steps.slice(first, target).map((step, i) => ({
        label: `Round ${first + i + 1}`,
        value: step.cells.length,
        share: step.cells.length / largest,
        selected: !done && first + i === target - 1,
      })),
    };
  };
};
