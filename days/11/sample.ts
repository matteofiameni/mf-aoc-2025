import { random, shuffle } from "../../engine/random.ts";

/** Levels between the server rack and the output, and where the named devices sit. */
const LEVELS = 11;
const PLACES: Record<string, number> = { svr: 0, fft: 2, you: 3, dac: 7, out: LEVELS };

/** A rack in levels: every device feeds one to three devices of the next levels, and all of them lead to out. */
export function sample(): string {
  const next = random(11);
  const pick = <T>(items: T[]) => items[Math.floor(next() * items.length)]!;
  const used = new Set(Object.keys(PLACES));
  const name = () => {
    let id: string;
    do id = Array.from({ length: 3 }, () => String.fromCharCode(97 + Math.floor(next() * 26))).join("");
    while (used.has(id));
    used.add(id);
    return id;
  };
  const levels: string[][] = Array.from({ length: LEVELS + 1 }, (_, level) => {
    if (level === 0 || level === LEVELS) return [];
    return Array.from({ length: 3 + Math.floor(next() * 4) }, name);
  });
  for (const [device, level] of Object.entries(PLACES)) levels[level]!.push(device);

  const outputs = new Map<string, Set<string>>();
  const link = (from: string, to: string) => {
    if (!outputs.has(from)) outputs.set(from, new Set());
    outputs.get(from)!.add(to);
  };
  for (let level = 0; level < LEVELS; level++) {
    for (const device of levels[level]!) {
      const fanout = 1 + Math.floor(next() * 3);
      for (let i = 0; i < fanout; i++) {
        // Now and then a link skips a level.
        const target = Math.min(LEVELS, level + (next() < 0.2 ? 2 : 1));
        link(device, pick(levels[target]!));
      }
    }
    // Every device has an input, so the server rack reaches all of them.
    for (const device of levels[level + 1]!) {
      if (![...outputs.values()].some((set) => set.has(device))) link(pick(levels[level]!), device);
    }
  }
  // A guaranteed route from fft to dac, so part 2 has paths to count.
  const route = ["fft", ...[3, 4, 5, 6].map((level) => pick(levels[level]!)), "dac"];
  for (let i = 1; i < route.length; i++) link(route[i - 1]!, route[i]!);

  const lines = [...outputs].map(([device, set]) => `${device}: ${[...set].join(" ")}`);
  return shuffle(lines, next).join("\n");
}
