import type { Solver } from "../../engine/types.ts";

/** A machine: the target lights, the counters each button touches, and the joltage targets. */
export type Machine = { lights: boolean[]; buttons: number[][]; joltage: number[] };

export function parse(raw: string): Machine[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^\[([.#]+)\]((?:\s*\([\d,]*\))+)\s*\{([\d,]+)\}$/);
      if (!match) throw new Error(`"${line}" is not a machine`);
      const lights = [...match[1]!].map((char) => char === "#");
      const buttons = [...match[2]!.matchAll(/\(([\d,]*)\)/g)].map(([, list]) => (list ? list.split(",").map(Number) : []));
      const joltage = match[3]!.split(",").map(Number);
      if (joltage.length !== lights.length) throw new Error(`"${line}" has ${lights.length} lights but ${joltage.length} joltages`);
      if (buttons.flat().some((index) => index >= lights.length)) throw new Error(`"${line}" wires a button to a missing light`);
      return { lights, buttons, joltage };
    });
}

/** Every subset of buttons pressed once, as [buttons pressed, effect on each counter]. */
export function presses(machine: Machine): { pressed: number[]; effect: number[] }[] {
  const subsets: { pressed: number[]; effect: number[] }[] = [];
  for (let mask = 0; mask < 1 << machine.buttons.length; mask++) {
    const pressed: number[] = [];
    const effect = machine.lights.map(() => 0);
    machine.buttons.forEach((button, index) => {
      if (!(mask & (1 << index))) return;
      pressed.push(index);
      for (const light of button) effect[light]!++;
    });
    subsets.push({ pressed, effect });
  }
  return subsets;
}

/**
 * One step per machine: how many times each button is pressed in the best answer. The step
 * carries the machine and what the presses aim for, so the scene can replay them.
 */
export type Step = { type: "machine"; machine: number; counts: number[]; total: number; setup: Machine; goal: "lights" | "joltage" };

/**
 * Pressing a button twice changes no light, so each button is pressed at most once and the
 * subsets of buttons are all the candidates: up to 2^13 for the largest machine.
 */
export function fewestForLights(machine: Machine): number[] {
  let best: number[] | null = null;
  for (const { pressed, effect } of presses(machine)) {
    if (effect.some((count, light) => count % 2 !== Number(machine.lights[light]))) continue;
    if (!best || pressed.length < best.length) best = pressed;
  }
  if (!best) throw new Error("no combination of buttons lights the diagram");
  return machine.buttons.map((_, index) => (best.includes(index) ? 1 : 0));
}

function each(fewest: (machine: Machine) => number[], goal: Step["goal"]): Solver<Machine[], Step> {
  return function* (machines) {
    let sum = 0;
    for (const [index, machine] of machines.entries()) {
      const counts = fewest(machine);
      const total = counts.reduce((a, b) => a + b, 0);
      sum += total;
      yield { type: "machine", machine: index, counts, total, setup: machine, goal };
    }
    return sum;
  };
}

export const part1 = each(fewestForLights, "lights");

/**
 * Any plan of presses splits into the buttons pressed an odd number of times, a subset s,
 * plus twice another plan y. So the counters minus the effect of s must be even and not
 * negative, and the rest is the same problem at half the size:
 * fewest(t) = min over s of |s| + 2 · fewest((t − effect(s)) / 2).
 * Halving reaches zero in about log2(max joltage) levels, and the memo keeps it small.
 */
export function fewestForJoltage(machine: Machine): number[] {
  const subsets = presses(machine);
  const memo = new Map<string, number[] | null>();
  const zero = machine.buttons.map(() => 0);

  function solve(target: number[]): number[] | null {
    if (target.every((value) => value === 0)) return zero;
    const key = target.join(",");
    if (memo.has(key)) return memo.get(key)!;
    let best: number[] | null = null;
    let bestTotal = Infinity;
    for (const { pressed, effect } of subsets) {
      if (effect.some((count, i) => count > target[i]! || (target[i]! - count) % 2 !== 0)) continue;
      const rest = solve(target.map((value, i) => (value - effect[i]!) / 2));
      if (!rest) continue;
      const counts = rest.map((count, button) => 2 * count + (pressed.includes(button) ? 1 : 0));
      const total = counts.reduce((a, b) => a + b, 0);
      if (total < bestTotal) {
        best = counts;
        bestTotal = total;
      }
    }
    memo.set(key, best);
    return best;
  }

  const counts = solve(machine.joltage);
  if (!counts) throw new Error("no combination of presses reaches the joltage");
  return counts;
}

export const part2 = each(fewestForJoltage, "joltage");
