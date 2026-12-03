import { group } from "../../engine/hmi.ts";
import type { Reporter } from "../../engine/types.ts";
import { magnitude, type Step } from "./solver.ts";

/** Columns are grouped into this many bands, so the table keeps its height. */
const BANDS = 8;

export const reporter: Reporter<Step> = (steps, part) => {
  const cols = steps[0]?.timelines.length ?? 0;
  const bands = Math.max(1, Math.min(BANDS, cols));
  const of = (col: number) => Math.floor((col * bands) / Math.max(1, cols));
  const label = (band: number) => {
    const first = Math.ceil((band * cols) / bands);
    const last = Math.ceil(((band + 1) * cols) / bands) - 1;
    return first === last ? `Column ${first + 1}` : `Columns ${first + 1} to ${last + 1}`;
  };
  let hits = new Array<number>(bands).fill(0);
  let splits = 0;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      hits = new Array<number>(bands).fill(0);
      splits = 0;
      applied = 0;
    }
    for (; applied < target; applied++) {
      for (const col of steps[applied]!.splits) hits[of(col)]!++;
      splits += steps[applied]!.splits.length;
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const paths = new Array<bigint>(bands).fill(0n);
    latest?.timelines.forEach((count, col) => (paths[of(col)]! += count));
    const timelines = paths.reduce((sum, count) => sum + count, 0n);

    // The band that changed most on the latest row is the one to watch.
    const rowHits = new Array<number>(bands).fill(0);
    for (const col of latest?.splits ?? []) rowHits[of(col)]!++;
    const busiest = part === 0 ? rowHits.indexOf(Math.max(...rowHits)) : paths.indexOf(paths.reduce((a, b) => (b > a ? b : a), 0n));
    const scale = Math.max(1, ...hits);
    const top = Math.max(...paths.map(magnitude));

    return {
      progress: { label: "Rows", value: `${target} / ${steps.length}` },
      phase: done
        ? "The beams have left the manifold"
        : latest
          ? `Row ${latest.row + 1}: ${latest.splits.length} ${latest.splits.length === 1 ? "splitter" : "splitters"} hit, ${latest.beams.length} ${latest.beams.length === 1 ? "beam" : "beams"} leave it`
          : "The beam enters at S",
      detail: part === 0 ? `${splits} ${splits === 1 ? "splitter" : "splitters"} hit so far.` : `${group(timelines)} ${timelines === 1n ? "timeline" : "timelines"} after this row.`,
      heading: part === 0 ? "Splitters hit per band of columns" : "Timelines per band of columns",
      rows: Array.from({ length: bands }, (_, band) => ({
        label: label(band),
        value: part === 0 ? hits[band]! : group(paths[band]!),
        // Timelines grow like 2^rows, so their meters are logarithmic.
        share: part === 0 ? hits[band]! / scale : paths[band]! > 0n ? (magnitude(paths[band]!) + 1) / (top + 1) : 0,
        selected: !done && latest !== undefined && (part === 1 || latest.splits.length > 0) && band === busiest,
      })),
    };
  };
};
