import { random, shuffle } from "../../engine/random.ts";

/** Ranges of IDs in the hundreds of billions, some overlapping or touching, and IDs inside and between them. */
export function sample(): string {
  const next = random(5);
  const span = (low: number, high: number) => low + Math.floor(next() * (high - low));
  const ranges: [number, number][] = [];
  let at = span(10_000_000_000, 90_000_000_000);
  while (ranges.length < 16) {
    const length = span(1_000_000, 4_000_000_000);
    ranges.push([at, at + length]);
    // A range in three starts inside the previous one or right after it, so merging has work to do.
    const roll = next();
    at = roll < 0.2 ? at + Math.floor(length * next()) : roll < 0.3 ? at + length + 1 : at + length + span(500_000_000, 60_000_000_000);
  }
  const ids: number[] = [];
  for (let i = 0; i < 48; i++) {
    const [first, last] = ranges[Math.floor(next() * ranges.length)]!;
    // Half the IDs fall in a range, the others just past one.
    ids.push(next() < 0.5 ? span(first, last + 1) : last + span(1, 20_000_000_000));
  }
  // The ranges are listed out of order, as in a real database.
  const lines = shuffle(ranges.map(([first, last]) => `${first}-${last}`), next);
  return `${lines.join("\n")}\n\n${ids.join("\n")}\n`;
}
