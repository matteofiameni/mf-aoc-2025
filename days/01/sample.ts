import { random } from "../../engine/random.ts";

/** Rotations of up to three turns, now and then landing on 0 on purpose. */
export function sample(): string {
  const next = random(1);
  let at = 50;
  const lines: string[] = [];
  for (let i = 0; i < 160; i++) {
    const left = next() < 0.5;
    // One rotation in four goes straight to 0, so both parts have something to count.
    const clicks = next() < 0.25 ? (left ? at : (100 - at) % 100) + 100 * Math.floor(next() * 2) : 1 + Math.floor(next() * 300);
    if (clicks === 0) continue;
    lines.push(`${left ? "L" : "R"}${clicks}`);
    at = (((at + (left ? -clicks : clicks)) % 100) + 100) % 100;
  }
  return lines.join("\n");
}
