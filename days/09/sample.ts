import { random } from "../../engine/random.ts";

/**
 * A loop that is a row of columns, each with its own top and bottom: walking along the tops
 * and back along the bottoms gives red tiles that always turn on a line.
 */
export function sample(): string {
  const next = random(9);
  const columns = 40;
  const xs = [1000];
  for (let i = 0; i < columns; i++) xs.push(xs[i]! + 800 + Math.floor(next() * 3000));
  const tops: number[] = [];
  const bottoms: number[] = [];
  let top = 70000;
  let bottom = 30000;
  for (let i = 0; i < columns; i++) {
    // The edges wander but keep the columns overlapping, so the loop never pinches shut.
    for (let tries = 0; ; tries++) {
      const nextTop = Math.round(Math.min(98000, Math.max(42000, top + (next() - 0.5) * 24000)));
      const nextBottom = Math.round(Math.min(58000, Math.max(2000, bottom + (next() - 0.5) * 24000)));
      const previousTop = tops[i - 1] ?? Infinity;
      const previousBottom = bottoms[i - 1] ?? -Infinity;
      if (nextTop === previousTop || nextBottom === previousBottom) continue;
      if (nextBottom >= previousTop - 4000 || nextTop <= previousBottom + 4000 || nextTop - nextBottom < 6000) continue;
      top = nextTop;
      bottom = nextBottom;
      break;
    }
    tops.push(top);
    bottoms.push(bottom);
  }
  const tiles: string[] = [];
  for (let i = 0; i < columns; i++) tiles.push(`${xs[i]},${tops[i]}`, `${xs[i + 1]},${tops[i]}`);
  for (let i = columns - 1; i >= 0; i--) tiles.push(`${xs[i + 1]},${bottoms[i]}`, `${xs[i]},${bottoms[i]}`);
  // The list starts somewhere along the loop, not at a corner of the bounding box.
  const start = Math.floor(next() * tiles.length);
  return [...tiles.slice(start), ...tiles.slice(0, start)].join("\n");
}
