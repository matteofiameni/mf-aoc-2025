import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import { SIZE, START, type Step } from "./solver.ts";

/** Rotations shown on the trend while the run plays; the finale widens it to the whole run. */
const WINDOW = 60;

/** A dial faceplate and a trend of where the dial stopped, as on an HMI display. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  // part1[i] and part2[i] count the zeros before step i, for either rule.
  const part1 = [0];
  const part2 = [0];
  for (const step of steps) {
    part1.push(part1.at(-1)! + (step.to === 0 ? 1 : 0));
    part2.push(part2.at(-1)! + step.zeros);
  }
  // The scene does not know which part runs, so it shows both counters.
  const tail = Math.max(20, Math.ceil(steps.length * 0.15));

  function dial(cx: number, cy: number, radius: number, position: number, passing: boolean) {
    panel.plate(cx - radius - 18, cy - radius - 18, 2 * radius + 36, 2 * radius + 36);
    ctx.strokeStyle = hmi.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let n = 0; n < SIZE; n++) {
      const angle = (n / SIZE) * Math.PI * 2 - Math.PI / 2;
      const long = n % 10 === 0;
      const inner = radius * (long ? 0.86 : 0.93);
      ctx.strokeStyle = n === 0 ? hmi.red : long ? hmi.ink : hmi.line;
      ctx.lineWidth = n === 0 ? 3 : long ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.stroke();
      if (long) {
        const label = radius * 0.74;
        panel.text(String(n), cx + Math.cos(angle) * label, cy + Math.sin(angle) * label, {
          size: Math.max(10, radius * 0.09),
          color: n === 0 ? hmi.red : hmi.muted,
          align: "center",
          baseline: "middle",
        });
      }
    }
    const angle = (position / SIZE) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = passing ? hmi.red : hmi.amber;
    ctx.lineWidth = Math.max(3, radius * 0.03);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(angle) * radius * 0.12, cy - Math.sin(angle) * radius * 0.12);
    ctx.lineTo(cx + Math.cos(angle) * radius * 0.9, cy + Math.sin(angle) * radius * 0.9);
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = hmi.ink;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  function trend(x: number, y: number, w: number, h: number, done: number, window: number) {
    panel.plate(x, y, w, h);
    const left = x + 44;
    const right = x + w - 14;
    const top = y + 34;
    const bottom = y + h - 26;
    panel.text("TREND · STOP POSITION", x + 14, y + 22, { size: 12, color: hmi.muted });
    for (const value of [0, 25, 50, 75, 99]) {
      const gy = bottom - (value / (SIZE - 1)) * (bottom - top);
      ctx.strokeStyle = value === 0 ? hmi.red : hmi.faint;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.lineTo(right, gy);
      ctx.stroke();
      panel.text(String(value), left - 8, gy, { size: 11, color: value === 0 ? hmi.red : hmi.muted, align: "right", baseline: "middle" });
    }
    const first = Math.max(0, done - window);
    const count = Math.max(1, done - first);
    const xOf = (i: number) => left + ((i - first) / Math.max(count, window)) * (right - left);
    const yOf = (value: number) => bottom - (value / (SIZE - 1)) * (bottom - top);
    ctx.strokeStyle = hmi.ink;
    ctx.lineWidth = window > WINDOW ? 1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(xOf(first), yOf(first === 0 ? START : steps[first - 1]!.to));
    for (let i = first; i < done; i++) {
      // A step line: the dial holds its position until the next rotation.
      ctx.lineTo(xOf(i + 1), yOf(i === 0 ? START : steps[i - 1]!.to));
      ctx.lineTo(xOf(i + 1), yOf(steps[i]!.to));
    }
    ctx.stroke();
    for (let i = first; i < done; i++) {
      const step = steps[i]!;
      if (step.zeros === 0) continue;
      // Stops on 0 are filled; passes through 0 during a rotation are outlined.
      const size = window > WINDOW ? 3 : 5;
      ctx.fillStyle = hmi.amber;
      ctx.strokeStyle = hmi.amberInk;
      ctx.lineWidth = 1.5;
      if (step.to === 0) ctx.fillRect(xOf(i + 1) - size, yOf(0) - size, 2 * size, 2 * size);
      else ctx.strokeRect(xOf(i + 1) - size, bottom + 6, 2 * size, 2 * size);
    }
  }

  function readout(x: number, y: number, w: number, label: string, value: string) {
    panel.plate(x, y, w, 58);
    panel.text(label, x + 12, y + 20, { size: 11, color: hmi.muted });
    panel.text(value, x + w - 12, y + 46, { size: 24, weight: 600, align: "right" });
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      const done = Math.min(Math.floor(cursor), steps.length);
      const moving = steps[done];
      const t = moving ? smooth(clamp(cursor - done)) : 0;
      const finale = smooth(clamp((cursor - steps.length) / tail));
      const from = done === 0 ? START : steps[done - 1]!.to;
      const position = moving ? from + moving.clicks * t : from;
      const wrapped = ((position % SIZE) + SIZE) % SIZE;
      const passing = moving !== undefined && (wrapped < 1.5 || wrapped > SIZE - 1.5);

      const wide = width > height * 1.25;
      const pad = 20;
      const dialBox = wide ? Math.min(height - 2 * pad - 140, width * 0.42) : Math.min(width - 2 * pad, height * 0.46);
      const radius = Math.max(40, dialBox / 2 - 18);
      const cx = wide ? pad + dialBox / 2 : width / 2;
      const cy = pad + dialBox / 2;
      dial(cx, cy, radius, position, passing);

      // Counters follow the report: they include the rotations already completed.
      const readWidth = Math.min(dialBox, 300);
      const readX = cx - readWidth / 2;
      readout(readX, cy + dialBox / 2 + 8, readWidth / 2 - 4, "STOPS ON 0", group(part1[done]!));
      readout(readX + readWidth / 2 + 4, cy + dialBox / 2 + 8, readWidth / 2 - 4, "CLICKS ON 0", group(part2[done]!));

      const tx = wide ? pad * 2 + dialBox : pad;
      const ty = wide ? pad : cy + dialBox / 2 + 80;
      const window = Math.round(WINDOW + (steps.length - WINDOW) * finale);
      trend(tx, ty, width - tx - pad, height - ty - pad, done, Math.max(WINDOW, window));
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
