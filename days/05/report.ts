import { group } from "../../engine/hmi.ts";
import type { Reporter, Row } from "../../engine/types.ts";
import type { Range, Step } from "./solver.ts";

/** Merged ranges are grouped by rank into at most `limit` bands, so the table keeps its height. */
function bands(count: number, limit: number) {
  const size = Math.max(1, Math.min(limit, count));
  const of = (range: number) => Math.floor((range * size) / Math.max(1, count));
  const label = (band: number) => {
    const first = Math.ceil((band * count) / size);
    const last = Math.ceil(((band + 1) * count) / size) - 1;
    return first === last ? `Range ${first + 1}` : `Ranges ${first + 1} to ${last + 1}`;
  };
  return { size: count === 0 ? 0 : size, of, label };
}

export const reporter: Reporter<Step> = (steps, part) => {
  const head = steps[0];
  const ranges: Range[] = head?.type === "merge" ? head.ranges : [];
  const { size, of, label } = bands(ranges.length, part === 0 ? 7 : 8);
  // Part 1 counts fresh IDs per band, with spoiled ones last; part 2 adds up range lengths.
  let tally = new Array<number>(size + 1).fill(0);
  let applied = 0;

  return (target) => {
    if (target < applied) {
      tally = new Array<number>(size + 1).fill(0);
      applied = 0;
    }
    for (; applied < target; applied++) {
      const step = steps[applied]!;
      if (step.type === "check") tally[step.range < 0 ? size : of(step.range)]!++;
      if (step.type === "measure") tally[of(step.range)]! += step.last - step.first + 1;
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const work = Math.max(0, steps.length - 1);
    const progressed = Math.max(0, target - 1);
    const fresh = tally.slice(0, size).reduce((sum, value) => sum + value, 0);
    const spoiled = tally[size]!;
    const shown = part === 0 ? tally : tally.slice(0, size);
    const scale = Math.max(1, ...shown);
    const rows: Row[] = shown.map((value, band) => ({
      label: band === size ? "Spoiled" : label(band),
      value: group(value),
      share: value / scale,
      selected:
        !done &&
        latest !== undefined &&
        ((latest.type === "check" && (latest.range < 0 ? size : of(latest.range)) === band) ||
          (latest.type === "measure" && of(latest.range) === band)),
    }));

    let phase = "The ranges are not merged yet";
    let detail = "Overlapping and touching ranges are joined first";
    if (latest?.type === "merge") {
      phase = `${latest.count} ranges merged into ${latest.ranges.length}`;
      detail = part === 0 ? "Each ID is now one binary search away" : "The merged ranges no longer overlap";
    } else if (latest?.type === "check") {
      phase = `ID ${group(latest.id)} is ${latest.range < 0 ? "spoiled" : `fresh, in range ${latest.range + 1}`}`;
      detail = `${latest.probes.length} ${latest.probes.length === 1 ? "probe" : "probes"} of the binary search. ${fresh} fresh, ${spoiled} spoiled so far.`;
    } else if (latest?.type === "measure") {
      phase = `Range ${latest.range + 1}: ${group(latest.first)} to ${group(latest.last)}`;
      detail = `${group(latest.last - latest.first + 1)} IDs, ${group(fresh)} in total.`;
    }
    if (done) {
      phase = part === 0 ? "Every ID checked" : "Every merged range measured";
      detail = part === 0 ? `${fresh} fresh and ${spoiled} spoiled IDs.` : `${group(fresh)} fresh IDs in ${ranges.length} merged ranges.`;
    }

    return {
      progress: part === 0 ? { label: "IDs checked", value: `${progressed} / ${work}` } : { label: "Ranges measured", value: `${progressed} / ${work}` },
      phase,
      detail,
      heading: part === 0 ? "Fresh IDs per merged range" : "IDs per merged range",
      rows,
    };
  };
};
