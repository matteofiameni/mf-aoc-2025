import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Fractions of a step: the sheet scrolls to the problem, the numbers are read, the result is shown. */
const SCROLL = 0.25;
const READ = 0.8;
/** Plex Mono advances 0.6 em per character. */
const ADVANCE = 0.6;

/** The sheet as a faceplate with its problems in columns, and an adder that works the current one. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  // Where each problem starts on the sheet, in characters; problems are one blank column apart.
  const start = [0];
  for (const step of steps) start.push(start.at(-1)! + (step.rows[0]?.length ?? 0) + 1);
  const chars = Math.max(1, start.at(-1)! - 1);
  const center = (i: number) => (start[i]! + start[i + 1]! - 1) / 2;
  const lines = Math.max(1, ...steps.map((step) => step.rows.length));
  // total[i] adds up the results of the steps before i, as text: the sum outgrows 2^53.
  const total = ["0"];
  let sum = 0n;
  for (const step of steps) {
    sum += step.result;
    total.push(sum.toString());
  }
  const tail = Math.max(16, Math.ceil(steps.length * 0.12));

  function sheet(x: number, y: number, w: number, h: number, done: number, t: number, finale: number) {
    panel.plate(x, y, w, h);
    const step = steps[done];
    const byColumn = steps[0]?.by === "column";
    panel.text(byColumn ? "SHEET · READ BY COLUMN, RIGHT TO LEFT" : "SHEET · READ BY ROW", x + 14, y + 22, { size: 12, color: hmi.muted });
    if (steps.length === 0) return;
    const left = x + 14;
    const inner = w - 28;
    const top = y + 44;
    const lh = Math.min(26, (h - 64) / (lines + 1));
    const base = Math.max(8, Math.min(18, lh * 0.72)) * ADVANCE;
    // The finale shrinks the characters until the whole sheet fits.
    const cw = base + (Math.min(base, inner / chars) - base) * finale;
    const size = cw / ADVANCE;
    const glyphs = size >= 8;

    const previous = done === 0 ? 0 : center(done - 1);
    const target = step ? center(done) : center(steps.length - 1);
    let focus = previous + (target - previous) * smooth(clamp(t / SCROLL));
    focus += (chars / 2 - focus) * finale;
    const origin = clamp(left + inner / 2 - focus * cw, left + inner - chars * cw, left);
    const xOf = (char: number) => origin + char * cw;

    // The first problem on screen, by binary search: the sheet can hold thousands of them.
    let low = 0;
    let high = steps.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (xOf(start[middle + 1]!) < left - cw) low = middle + 1;
      else high = middle;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 1, y + 30, w - 2, h - 31);
    ctx.clip();
    for (let i = low; i < steps.length && xOf(start[i]!) <= left + inner + cw; i++) {
      const { rows, op } = steps[i]!;
      const width = rows[0]?.length ?? 0;
      const bx = xOf(start[i]!);
      const solved = i < done;
      const current = i === done;
      if (current) {
        ctx.fillStyle = hmi.well;
        ctx.fillRect(bx - cw * 0.4, top - 4, (width + 0.8) * cw, (rows.length + 1) * lh + 8);
        ctx.strokeStyle = hmi.amber;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - cw * 0.4, top - 4, (width + 0.8) * cw, (rows.length + 1) * lh + 8);
      }
      // The row or column being read is filled amber.
      const reading = current ? clamp((t - SCROLL) / (READ - SCROLL)) : 0;
      if (current && reading > 0 && reading < 1) {
        ctx.fillStyle = hmi.amber;
        if (byColumn) {
          const col = width - 1 - Math.min(width - 1, Math.floor(reading * width));
          ctx.fillRect(xOf(start[i]! + col), top, cw, rows.length * lh);
        } else {
          const row = Math.min(rows.length - 1, Math.floor(reading * rows.length));
          ctx.fillRect(bx, top + row * lh, width * cw, lh);
        }
      }
      const color = current ? hmi.ink : solved ? hmi.muted : hmi.ink;
      rows.forEach((row, r) => {
        const ry = top + r * lh + lh / 2;
        if (glyphs) {
          for (let c = 0; c < row.length; c++) {
            if (row[c] !== " ") panel.text(row[c]!, xOf(start[i]! + c) + cw / 2, ry, { size, color, align: "center", baseline: "middle" });
          }
        } else {
          const digits = row.trim();
          const offset = row.indexOf(digits);
          ctx.fillStyle = solved ? hmi.line : hmi.muted;
          ctx.fillRect(xOf(start[i]! + offset), ry - lh * 0.25, Math.max(0.5, digits.length * cw - 0.5), lh * 0.5);
        }
      });
      const oy = top + rows.length * lh + lh / 2;
      if (glyphs) panel.text(op === "+" ? "+" : "×", bx + cw / 2, oy, { size, weight: 600, color: current ? hmi.amberInk : hmi.muted, align: "center", baseline: "middle" });
      if (solved || finale > 0) {
        ctx.fillStyle = hmi.green;
        ctx.fillRect(bx, oy + lh * 0.45, Math.max(0.5, width * cw), 2);
      }
    }
    ctx.restore();

    // Reading direction, next to the current problem.
    if (step && finale === 0) {
      const width = step.rows[0]?.length ?? 0;
      const bx = xOf(start[done]!);
      ctx.strokeStyle = hmi.amberInk;
      ctx.fillStyle = hmi.amberInk;
      ctx.lineWidth = 1.5;
      const arrow = (x0: number, y0: number, x1: number, y1: number) => {
        const angle = Math.atan2(y1 - y0, x1 - x0);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - 6 * Math.cos(angle - 0.5), y1 - 6 * Math.sin(angle - 0.5));
        ctx.lineTo(x1 - 6 * Math.cos(angle + 0.5), y1 - 6 * Math.sin(angle + 0.5));
        ctx.closePath();
        ctx.fill();
      };
      if (byColumn) arrow(bx + width * cw, top - 10, bx - cw * 0.2, top - 10);
      else arrow(bx - cw * 0.4, top + (step.rows.length + 1) * lh + 14, bx + (width + 0.4) * cw, top + (step.rows.length + 1) * lh + 14);
    }
  }

  function adder(x: number, y: number, w: number, h: number, done: number, t: number) {
    panel.plate(x, y, w, h);
    panel.text("ADDER · CURRENT PROBLEM", x + 14, y + 22, { size: 12, color: hmi.muted });
    const step = steps[done] ?? steps[done - 1];
    if (!step) return;
    const live = done < steps.length;
    const shown = live ? Math.ceil(clamp((t - SCROLL) / (READ - SCROLL)) * step.numbers.length) : step.numbers.length;
    const texts = [...step.numbers.map((n) => group(n)), group(step.result)];
    const longest = Math.max(...texts.map((text) => text.length)) + 2;
    const lh = Math.min(40, (h - 50) / (step.numbers.length + 1.6));
    const size = Math.max(9, Math.min(28, lh * 0.7, (w - 28) / (longest * ADVANCE)));
    // The column of figures sits in the middle of the plate.
    const right = Math.min(x + w - 14, x + w / 2 + (longest * size * ADVANCE) / 2);
    const signX = right - longest * size * ADVANCE;
    if (w >= 320) panel.text(`Problem ${step.index + 1}`, x + w - 14, y + 22, { size: 12, color: hmi.muted, align: "right" });
    step.numbers.forEach((n, i) => {
      if (i >= shown) return;
      const ny = y + 40 + (i + 0.5) * lh;
      const newest = live && i === shown - 1 && t < READ;
      if (i > 0) panel.text(step.op === "+" ? "+" : "×", signX, ny, { size, color: hmi.muted, baseline: "middle" });
      panel.text(group(n), right, ny, { size, color: newest ? hmi.amberInk : hmi.ink, weight: newest ? 600 : 400, align: "right", baseline: "middle" });
    });
    const ry = y + 40 + step.numbers.length * lh + 6;
    ctx.fillStyle = hmi.line;
    ctx.fillRect(signX, ry, right - signX, 1);
    if (!live || t >= READ) panel.text(group(step.result), right, ry + lh * 0.7, { size, weight: 600, color: live ? hmi.amberInk : hmi.ink, align: "right", baseline: "middle" });
  }

  function readout(x: number, y: number, w: number, label: string, value: string, color: string = hmi.ink) {
    panel.plate(x, y, w, 58);
    panel.text(label, x + 12, y + 20, { size: 11, color: hmi.muted });
    const size = Math.min(24, (w - 24) / (value.length * ADVANCE));
    panel.text(value, x + w - 12, y + 46, { size, weight: 600, align: "right", color });
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      const done = Math.min(Math.floor(cursor), steps.length);
      const t = done < steps.length ? clamp(cursor - done) : 0;
      const finale = smooth(clamp((cursor - steps.length) / tail));
      const pad = 16;
      const wide = width > height * 1.25;
      const sheetH = Math.min(height * (wide ? 0.5 : 0.42), 64 + (lines + 1) * 26 + 24);
      sheet(pad, pad, width - 2 * pad, sheetH, done, t, finale);
      const below = pad + sheetH + 10;
      // The counter includes the problem whose result is on display.
      const counted = done < steps.length && t >= READ ? done + 1 : done;
      const totalText = group(total[counted]!);
      const doneText = `${counted} / ${steps.length}`;
      if (wide) {
        const side = Math.min(340, width * 0.34);
        adder(pad, below, width - 2 * pad - side - 8, height - below - pad, done, t);
        readout(width - pad - side, below, side, "PROBLEMS SOLVED", doneText);
        readout(width - pad - side, below + 66, side, "GRAND TOTAL", totalText, done === steps.length ? hmi.green : hmi.ink);
      } else {
        const side = (width - 2 * pad - 8) * 0.48;
        adder(pad, below, width - 2 * pad - side - 8, Math.max(124, height - below - pad), done, t);
        readout(width - pad - side, below, side, "SOLVED", doneText);
        readout(width - pad - side, below + 66, side, "GRAND TOTAL", totalText, done === steps.length ? hmi.green : hmi.ink);
      }
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
