import { group } from "../../engine/hmi.ts";
import type { Reporter } from "../../engine/types.ts";
import { area, type Step } from "./solver.ts";

/** Improvements listed in the table, newest first. */
const SHOWN = 8;

export const reporter: Reporter<Step> = (steps) => {
  const tiles = steps[0]?.tiles ?? [];
  const final = steps.at(-1)?.area ?? 0;
  // Steps where the best rectangle grew.
  let records: number[] = [];
  let applied = 0;

  return (target) => {
    if (target < applied) {
      records = [];
      applied = 0;
    }
    for (; applied < target; applied++) {
      if (steps[applied]!.area > (steps[applied - 1]?.area ?? 0)) records.push(applied);
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const at = latest ? tiles[latest.tile]! : null;
    const best = latest?.best ? `tiles ${latest.best[0] + 1} and ${latest.best[1] + 1}, ${group(latest.area)} tiles` : "none yet";
    const rejected = latest && at && latest.rejected !== null
      ? ` A larger one, ${group(area(at, tiles[latest.rejected]!))} tiles to tile ${latest.rejected + 1}, leaves the loop.`
      : "";
    return {
      progress: { label: "Largest area", value: group(latest?.area ?? 0) },
      phase: done
        ? "Every first corner tried"
        : latest && at
          ? `Corner ${target} of ${steps.length}: tile at ${at[0]},${at[1]}`
          : `${tiles.length} red tiles, no rectangle yet`,
      detail: latest ? `Best: ${best}.${rejected}` : "Each red tile in turn is the first corner",
      heading: "Best rectangle as it grows",
      rows: records
        .slice(-SHOWN)
        .reverse()
        .map((i) => {
          const [a, b] = steps[i]!.best!;
          return {
            label: `Tiles ${a + 1} and ${b + 1}`,
            value: group(steps[i]!.area),
            share: final > 0 ? steps[i]!.area / final : 0,
            selected: !done && i === target - 1,
          };
        }),
    };
  };
};
