import { random } from "../../engine/random.ts";

/**
 * Clusters of boxes with a few strays between them. The closest thousand pairs close most
 * clusters on themselves but leave them apart, and the strays join last.
 */
export function sample(): string {
  const next = random(8);
  const lines: string[] = [];
  const place = (value: number) => Math.max(0, Math.min(99999, Math.round(value)));
  for (let cluster = 0; cluster < 8; cluster++) {
    const center = [0, 0, 0].map(() => 10000 + next() * 80000);
    const size = 8 + Math.floor(next() * 24);
    const spread = 2500 + next() * 5000;
    for (let i = 0; i < size; i++) {
      // The sum of three draws keeps the boxes near the center of the cluster.
      lines.push(center.map((value) => place(value + (next() + next() + next() - 1.5) * spread)).join(","));
    }
  }
  for (let i = 0; i < 12; i++) lines.push([0, 0, 0].map(() => Math.floor(next() * 100000)).join(","));
  return lines.join("\n");
}
