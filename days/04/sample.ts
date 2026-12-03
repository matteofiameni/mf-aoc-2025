import { random } from "../../engine/random.ts";

/**
 * A floor of 36 × 28 cells. Rolls stand denser in a few heaps, so part 2 peels them away
 * over many rounds, and sparser between them, where part 1 finds many it can reach.
 */
export function sample(): string {
  const next = random(4);
  const cols = 36;
  const rows = 28;
  const heaps = Array.from({ length: 4 }, () => ({ row: next() * rows, col: next() * cols, size: 5 + next() * 9 }));
  const lines: string[] = [];
  for (let row = 0; row < rows; row++) {
    let line = "";
    for (let col = 0; col < cols; col++) {
      const near = Math.max(...heaps.map((heap) => 1 - Math.hypot(heap.row - row, heap.col - col) / heap.size));
      line += next() < 0.5 + 0.5 * Math.max(0, near) ? "@" : ".";
    }
    lines.push(line);
  }
  return lines.join("\n");
}
