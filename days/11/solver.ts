import type { Solver } from "../../engine/types.ts";

/** Devices and the devices their outputs lead to. */
export type Rack = Map<string, string[]>;

export function parse(raw: string): Rack {
  const rack: Rack = new Map();
  for (const line of raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const match = line.match(/^([a-z]+):((?:\s+[a-z]+)*)$/);
    if (!match) throw new Error(`"${line}" is not a device`);
    if (rack.has(match[1]!)) throw new Error(`device ${match[1]} is listed twice`);
    rack.set(match[1]!, match[2]!.trim().split(/\s+/).filter(Boolean));
  }
  return rack;
}

/** Devices reachable from `from`, each after every device that leads to it. Throws on a loop. */
export function order(rack: Rack, from: string): string[] {
  const done = new Set<string>();
  const open = new Set<string>();
  const sorted: string[] = [];
  // Iterative depth-first search: inputs as deep as the rack must not overflow the stack.
  const stack: [string, number][] = [[from, 0]];
  open.add(from);
  while (stack.length > 0) {
    const top = stack.at(-1)!;
    const outputs = rack.get(top[0]) ?? [];
    if (top[1] < outputs.length) {
      const next = outputs[top[1]++]!;
      if (open.has(next)) throw new Error(`data loops back to ${next}`);
      if (!done.has(next)) {
        open.add(next);
        stack.push([next, 0]);
      }
      continue;
    }
    stack.pop();
    open.delete(top[0]);
    done.add(top[0]);
    sorted.push(top[0]);
  }
  return sorted.reverse();
}

/** One step per device, in flow order: the paths from the source that reach it, and where its outputs lead. */
export type Step = { type: "device"; leg: string; device: string; paths: bigint; outputs: string[] };

/** Paths from `from` to `to`: each device passes its count to its outputs, in flow order. */
export function* paths(rack: Rack, from: string, to: string): Generator<Step, bigint, void> {
  const counts = new Map<string, bigint>([[from, 1n]]);
  const leg = `${from} → ${to}`;
  for (const device of order(rack, from)) {
    const here = counts.get(device) ?? 0n;
    const outputs = rack.get(device) ?? [];
    yield { type: "device", leg, device, paths: here, outputs };
    if (device === to) return here;
    for (const next of outputs) counts.set(next, (counts.get(next) ?? 0n) + here);
  }
  return 0n;
}

/** Paths from the device next to you to the reactor output. */
export const part1: Solver<Rack, Step> = function* (rack) {
  return (yield* paths(rack, "you", "out")).toString();
};

/**
 * Paths from the server rack to the output through both dac and fft. In an acyclic rack at
 * most one order is possible, but both are tried: each order is three legs, and the paths of
 * a route are the product of its legs.
 */
export const part2: Solver<Rack, Step> = function* (rack) {
  let total = 0n;
  for (const [first, second] of [["dac", "fft"], ["fft", "dac"]] as const) {
    const a = yield* paths(rack, "svr", first);
    const b = a === 0n ? 0n : yield* paths(rack, first, second);
    const c = b === 0n ? 0n : yield* paths(rack, second, "out");
    total += a * b * c;
  }
  return total.toString();
};
