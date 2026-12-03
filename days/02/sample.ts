import { random } from "../../engine/random.ts";

/**
 * Ranges of 2 to 10 digit IDs, a few block lengths wide, so each holds a handful of
 * repeated IDs; one in four is placed around a block repeated three or more times.
 */
export function sample(): string {
  const next = random(2);
  const ranges: string[] = [];
  for (let i = 0; i < 30; i++) {
    const length = 2 + Math.floor(next() * 9);
    // Repeated twice, IDs of this length are 10^(length / 2) + 1 apart: aim for a few of them.
    const spacing = 10 ** Math.floor(length / 2);
    const width = Math.max(4, Math.floor(spacing * (0.5 + next() * 4)));
    let first = 10 ** (length - 1) + Math.floor(next() * (9 * 10 ** (length - 1) - width));
    const sizes = [1, 2, 3].filter((size) => length % size === 0 && length / size >= 3);
    if (sizes.length > 0 && next() < 0.25) {
      const size = sizes[Math.floor(next() * sizes.length)]!;
      const block = String(10 ** (size - 1) + Math.floor(next() * 9 * 10 ** (size - 1)));
      first = Math.max(10 ** (length - 1), Number(block.repeat(length / size)) - Math.floor(next() * width));
    }
    ranges.push(`${first}-${first + width}`);
  }
  return ranges.join(",");
}
