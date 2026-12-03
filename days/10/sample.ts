import { random, shuffle } from "../../engine/random.ts";

/**
 * Machines whose lights and joltages come from presses drawn at random, so every machine
 * has a solution; the solver usually finds a shorter one.
 */
export function sample(): string {
  const next = random(10);
  const lines: string[] = [];
  for (let m = 0; m < 24; m++) {
    const size = 4 + Math.floor(next() * 5);
    const buttons: number[][] = [];
    const count = size - 1 + Math.floor(next() * 5);
    for (let b = 0; b < count; b++) {
      const wired = shuffle(Array.from({ length: size }, (_, i) => i), next).slice(0, 1 + Math.floor(next() * Math.min(5, size - 1)));
      wired.sort((p, q) => p - q);
      if (!buttons.some((button) => button.join() === wired.join())) buttons.push(wired);
    }
    const lights = new Array<boolean>(size).fill(false);
    const joltage = new Array<number>(size).fill(0);
    for (const button of buttons) {
      const lit = next() < 0.5;
      const times = Math.floor(next() * 14);
      for (const i of button) {
        if (lit) lights[i] = !lights[i];
        joltage[i]! += times;
      }
    }
    const diagram = lights.map((on) => (on ? "#" : ".")).join("");
    lines.push(`[${diagram}] ${buttons.map((button) => `(${button.join(",")})`).join(" ")} {${joltage.join(",")}}`);
  }
  return lines.join("\n");
}
