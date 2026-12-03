import { group } from "../../engine/hmi.ts";
import type { Reporter } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

const ROWS = 8;

/** The block notation of an ID: 6464 with blocks of 2 reads 64 × 2. */
export const blocks = (id: number, size: number) => `${String(id).slice(0, size)} × ${String(id).length / size}`;

export const reporter: Reporter<Step> = (steps, part) => {
  // Part 1 groups the invalid IDs by length, part 2 by how many times their block repeats.
  const key = (id: number, size: number) => (part === 0 ? String(id).length : String(id).length / size);
  const keys = [...new Set(steps.flatMap((step) => step.invalid.map((id, i) => key(id, step.blocks[i]!))))].sort((a, b) => a - b);
  // Beyond eight groups the last one takes the rest.
  const shown = keys.slice(0, ROWS);
  const bucket = (value: number) => Math.min(shown.length - 1, shown.filter((k) => k <= value).length - 1);
  const label = (k: number, i: number) => {
    const more = i === ROWS - 1 && keys.length > ROWS ? " or more" : "";
    if (part === 0) return `${k} digits${more}`;
    return k === 2 && !more ? "twice" : `${k} times${more}`;
  };

  let counts = shown.map(() => 0);
  let found = 0;
  let sum = 0;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      counts = shown.map(() => 0);
      found = 0;
      sum = 0;
      applied = 0;
    }
    for (; applied < target; applied++) {
      const step = steps[applied]!;
      step.invalid.forEach((id, i) => {
        counts[bucket(key(id, step.blocks[i]!))]!++;
        sum += id;
      });
      found += step.invalid.length;
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const scale = Math.max(1, ...counts);
    const last = latest?.invalid.length ? latest.invalid.length - 1 : -1;
    const current = latest && last >= 0 ? bucket(key(latest.invalid[last]!, latest.blocks[last]!)) : -1;

    let detail = "The sum starts at 0";
    if (latest) {
      const what =
        last < 0
          ? "No invalid ID in this range"
          : `${latest.invalid.length} invalid ${latest.invalid.length === 1 ? "ID" : "IDs"}, the last ${latest.invalid[last]} = ${blocks(latest.invalid[last]!, latest.blocks[last]!)}`;
      detail = `${what}. ${found} found, summing to ${group(sum)}.`;
    }

    return {
      progress: { label: "Ranges", value: `${target} / ${steps.length}` },
      phase: done ? "Every range checked" : latest ? `Range ${target}: ${latest.first} to ${latest.last}` : "No range checked yet",
      detail,
      heading: part === 0 ? "Invalid IDs by length" : "Invalid IDs by repetitions",
      rows: shown.map((k, i) => ({
        label: label(k, i),
        value: counts[i]!,
        share: counts[i]! / scale,
        selected: !done && current === i,
      })),
    };
  };
};
