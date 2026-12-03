import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Below this cell size, or above this many cells, the floor is painted pixel by pixel and scaled. */
const VECTOR = 6;
const CELLS = 5000;

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const mix = (from: string, to: string, share: number) => {
  const a = rgb(from);
  const b = rgb(to);
  return a.map((channel, i) => Math.round(channel + (b[i]! - channel) * share));
};
const css = ([r, g, b]: number[]) => `rgb(${r} ${g} ${b})`;
/** ImageData is little-endian RGBA, so a pixel reads as ABGR. */
const packed = ([r, g, b]: number[]) => ((255 << 24) | (b! << 16) | (g! << 8) | r!) >>> 0;

/** The floor seen from above, with a trend of the rolls found per step. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  const floor = steps[0]?.floor ?? { rows: 0, cols: 0, rolls: new Uint8Array() };
  const { rows, cols } = floor;
  const rounds = steps[0]?.type === "round";
  // at[cell] is the step that finds the roll: reached in part 1, removed in part 2.
  const never = steps.length + 1;
  const at = new Int32Array(rows * cols).fill(never);
  steps.forEach((step, i) => {
    for (const cell of step.cells) at[cell] = i;
  });
  const totals = [0];
  for (const step of steps) totals.push(totals.at(-1)! + step.cells.length);
  const rolls = floor.rolls.reduce((total, roll) => total + roll, 0);
  const largest = Math.max(1, ...steps.map((step) => step.cells.length));
  const tail = Math.max(12, Math.ceil(steps.length * 0.25));

  const offscreen = document.createElement("canvas");
  offscreen.width = Math.max(1, cols);
  offscreen.height = Math.max(1, rows);
  const pixels = new ImageData(offscreen.width, offscreen.height);
  const words = new Uint32Array(pixels.data.buffer);
  const colors = {
    floor: rgb(hmi.panel),
    active: rgb(hmi.amber),
    gone: mix(hmi.panel, hmi.faint, 0.5),
  };

  const label = (text: string, x: number, y: number, align: CanvasTextAlign = "left") =>
    panel.text(text, x, y, { size: 11, color: hmi.muted, align });

  /**
   * In the finale part 2 shades each removed roll by its round, darker for later rounds, and
   * the rolls left turn darkest: the floor reads like a peeled onion.
   */
  const peel = (round: number, finale: number) => mix(hmi.panel, hmi.muted, (finale * 0.85 * (round + 1)) / Math.max(1, steps.length));

  function grid(x: number, y: number, w: number, h: number, done: number, t: number, finale: number) {
    panel.plate(x, y, w, h);
    label(`FLOOR · ${cols} × ${rows}`, x + 14, y + 22);
    if (rows === 0) return;
    const size = Math.min((w - 28) / cols, (h - 48) / rows);
    const left = x + (w - size * cols) / 2;
    const top = y + 34 + (h - 48 - size * rows) / 2;
    // Part 1 sweeps the current row cell by cell.
    const sweep = Math.floor(t * cols);
    const state = (cell: number) => {
      if (!floor.rolls[cell]) return "floor";
      const found = at[cell]!;
      if (found < done) return rounds ? "gone" : "active";
      if (found === done && (rounds ? t > 0 : cell % cols < sweep)) return "active";
      return "roll";
    };

    const kept = rounds ? mix(hmi.line, hmi.ink, finale) : rgb(hmi.line);
    const rest = css(kept);
    if (size >= VECTOR && rows * cols <= CELLS) {
      const gap = size >= 10 ? 1.5 : 1;
      ctx.lineWidth = 1;
      for (let cell = 0; cell < rows * cols; cell++) {
        const kind = state(cell);
        if (kind === "floor") continue;
        const cx = left + (cell % cols) * size;
        const cy = top + Math.floor(cell / cols) * size;
        if (kind === "gone") {
          if (finale > 0) {
            ctx.fillStyle = css(peel(at[cell]!, finale));
            ctx.fillRect(cx + gap, cy + gap, size - 2 * gap, size - 2 * gap);
          }
          ctx.strokeStyle = hmi.faint;
          ctx.strokeRect(Math.round(cx + gap) + 0.5, Math.round(cy + gap) + 0.5, Math.max(1, Math.round(size - 2 * gap) - 1), Math.max(1, Math.round(size - 2 * gap) - 1));
        } else {
          ctx.fillStyle = kind === "active" ? hmi.amber : rest;
          ctx.fillRect(cx + gap, cy + gap, size - 2 * gap, size - 2 * gap);
        }
      }
    } else {
      const paint = { floor: packed(colors.floor), roll: packed(kept), active: packed(colors.active), gone: packed(colors.gone) };
      for (let cell = 0; cell < rows * cols; cell++) {
        const kind = state(cell);
        words[cell] = kind === "gone" && finale > 0 ? packed(peel(at[cell]!, finale)) : paint[kind];
      }
      offscreen.getContext("2d")!.putImageData(pixels, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offscreen, left, top, size * cols, size * rows);
    }

    const step = steps[done];
    if (step?.type === "row" && t > 0) {
      ctx.strokeStyle = hmi.amberInk;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left - 2, top + step.row * size - 2, size * cols + 4, size + 4);
      ctx.fillStyle = hmi.amber;
      ctx.fillRect(left + sweep * size - 1, top + step.row * size - 6, 2, size + 12);
    }
  }

  function readout(x: number, y: number, w: number, name: string, value: string) {
    panel.plate(x, y, w, 58);
    label(name, x + 12, y + 20);
    panel.text(value, x + w - 12, y + 46, { size: 24, weight: 600, align: "right" });
  }

  function trend(x: number, y: number, w: number, h: number, done: number, t: number, current: number) {
    panel.plate(x, y, w, h);
    label(rounds ? "TREND · REMOVED PER ROUND" : "TREND · REACHABLE PER ROW", x + 14, y + 22);
    const left = x + 40;
    const right = x + w - 14;
    const top = y + 36;
    const bottom = y + h - 20;
    for (const value of [0, largest]) {
      const gy = Math.round(bottom - (value / largest) * (bottom - top)) + 0.5;
      ctx.strokeStyle = hmi.faint;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.lineTo(right, gy);
      ctx.stroke();
      panel.text(String(value), left - 8, gy, { size: 11, color: hmi.muted, align: "right", baseline: "middle" });
    }
    const slot = (right - left) / Math.max(1, steps.length);
    const gap = slot > 6 ? 2 : slot > 3 ? 1 : 0;
    const scale = (bottom - top) / largest;
    ctx.fillStyle = hmi.muted;
    for (let i = 0; i < Math.min(done, steps.length); i++) {
      const tall = steps[i]!.cells.length * scale;
      ctx.fillRect(left + i * slot, bottom - tall, Math.max(1, slot - gap), tall);
    }
    if (done < steps.length && t > 0) {
      const tall = current * scale;
      ctx.fillStyle = hmi.amber;
      ctx.fillRect(left + done * slot, bottom - tall, Math.max(1, slot - gap), tall);
    }
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      const done = Math.min(Math.floor(cursor), steps.length);
      const t = done < steps.length ? clamp(cursor - done) : 0;
      const finale = smooth(clamp((cursor - steps.length) / tail));
      // What the step under way has found so far: the whole round, or the row up to the sweep.
      const step = steps[done];
      let current = 0;
      if (step && t > 0) {
        const sweep = Math.floor(t * cols);
        current = rounds ? step.cells.length : step.cells.filter((cell) => cell % cols < sweep).length;
      }
      const found = totals[done]! + (rounds ? 0 : current);

      const pad = 16;
      const gap = 8;
      const wide = width > height * 1.25;
      const side = wide ? clamp(width * 0.34, 260, 460) : width - 2 * pad;
      const gridW = wide ? width - side - gap - 2 * pad : width - 2 * pad;
      const gridH = wide ? height - 2 * pad : Math.min(height * 0.55, (gridW - 28) * (rows / Math.max(1, cols)) + 48);
      grid(pad, pad, gridW, gridH, done, t, finale);

      const sx = wide ? pad + gridW + gap : pad;
      const sy = wide ? pad : pad + gridH + gap;
      const half = (side - gap) / 2;
      readout(sx, sy, half, rounds ? "REMOVED" : "REACHABLE", group(found));
      readout(sx + half + gap, sy, half, rounds ? "ROLLS LEFT" : "ROLLS", group(rounds ? rolls - found : rolls));
      const ty = sy + 58 + gap;
      trend(sx, ty, side, height - ty - pad, done, t, current);
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
