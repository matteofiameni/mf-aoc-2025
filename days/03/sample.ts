import { random } from "../../engine/random.ts";

/**
 * Banks of 32 batteries. Each bank has its own highest rating, from 5 to 9, so the
 * leading digit varies and the greedy picks do not always find a 9.
 */
export function sample(): string {
  const next = random(3);
  const banks: string[] = [];
  for (let i = 0; i < 40; i++) {
    const ceiling = 5 + Math.floor(next() * 5);
    let bank = "";
    for (let j = 0; j < 32; j++) bank += String(1 + Math.floor(next() ** 1.6 * ceiling));
    banks.push(bank);
  }
  return banks.join("\n");
}
