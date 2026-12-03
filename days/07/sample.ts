import { random } from "../../engine/random.ts";

const COLS = 41;
const LAYERS = 19;

/**
 * Rows of splitters between empty rows. Layer k can only be reached k − 1 columns away from the
 * entry, on every other column; a few splitters outside that cone are never hit.
 */
export function sample(): string {
  const next = random(7);
  const start = (COLS - 1) / 2;
  const empty = ".".repeat(COLS);
  const lines = [`${".".repeat(start)}S${".".repeat(COLS - start - 1)}`, empty];
  for (let layer = 1; layer <= LAYERS; layer++) {
    const row = [...empty];
    for (let offset = -(layer - 1); offset <= layer - 1; offset += 2) {
      if (layer === 1 || next() < 0.75) row[start + offset] = "^";
    }
    if (next() < 0.3) row[Math.floor(next() * COLS)] = "^";
    lines.push(row.join(""), empty);
  }
  return lines.join("\n") + "\n";
}
