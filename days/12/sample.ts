import { random, shuffle } from "../../engine/random.ts";

const SHAPES = 6;

/**
 * Six shapes of five to seven cells in a 3 × 3 box, then regions of three kinds: large ones with
 * a box for every present, ones asking for more cells than they have, and small ones to search.
 */
export function sample(): string {
  const next = random(12);
  const between = (low: number, high: number) => low + Math.floor(next() * (high - low + 1));
  const shapes: boolean[][] = [];
  while (shapes.length < SHAPES) {
    const cells = Array.from({ length: 9 }, () => true);
    for (const cell of shuffle([...cells.keys()], next).slice(0, between(2, 4))) cells[cell] = false;
    // Every row and column is used, and the cells hold together, so the shape spans its whole box.
    const spans = [0, 1, 2].every((i) => cells.slice(3 * i, 3 * i + 3).some(Boolean) && [0, 1, 2].some((j) => cells[3 * j + i]));
    if (spans && connected(cells) && !shapes.some((shape) => shape.join() === cells.join())) shapes.push(cells);
  }
  const sizes = shapes.map((shape) => shape.filter(Boolean).length);

  const lines: string[] = [];
  // Adds presents until their cells reach `fill` of the area.
  const region = (width: number, height: number, fill: number) => {
    const counts = Array<number>(SHAPES).fill(0);
    let cells = 0;
    while (cells < fill * width * height) {
      const shape = between(0, SHAPES - 1);
      counts[shape]!++;
      cells += sizes[shape]!;
    }
    lines.push(`${width}x${height}: ${counts.join(" ")}`);
  };
  for (let i = 0; i < 14; i++) region(between(6, 9), between(4, 6), 0.6 + next() * 0.25);
  for (let i = 0; i < 14; i++) region(between(12, 30), between(12, 30), 0.25 + next() * 0.25);
  for (let i = 0; i < 12; i++) region(between(10, 30), between(10, 30), 1.02 + next() * 0.15);

  const drawn = shapes.map((shape, index) => `${index}:\n${[0, 1, 2].map((row) => shape.slice(3 * row, 3 * row + 3).map((cell) => (cell ? "#" : ".")).join("")).join("\n")}`);
  return `${drawn.join("\n\n")}\n\n${shuffle(lines, next).join("\n")}`;
}

function connected(cells: boolean[]): boolean {
  const start = cells.indexOf(true);
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length > 0) {
    const cell = stack.pop()!;
    const [row, col] = [Math.floor(cell / 3), cell % 3];
    for (const [r, c] of [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]] as const) {
      const near = 3 * r + c;
      if (r < 0 || r > 2 || c < 0 || c > 2 || !cells[near] || seen.has(near)) continue;
      seen.add(near);
      stack.push(near);
    }
  }
  return seen.size === cells.filter(Boolean).length;
}
