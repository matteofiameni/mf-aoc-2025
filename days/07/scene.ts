import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import { magnitude, type Step } from "./solver.ts";

/** The manifold with the beams falling row by row, and the timelines per column on a log scale. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  const rows = steps.length;
  const cols = steps[0]?.line.length ?? 0;
  const start = Math.max(0, steps[0]?.line.indexOf("S") ?? 0);
  // Splitters hit at any time, so the ones no beam reaches stay grey.
  const reached = steps.map((step) => new Set(step.splits));
  // log10 of the timelines per column after each row, and the largest of the whole run.
  const logs = steps.map((step) => Float64Array.from(step.timelines, magnitude));
  const present = steps.map((step) => step.timelines.map((count) => count > 0n));
  const top = Math.max(1, ...logs.map((row) => Math.max(0, ...row)));
  const splits = [0];
  const totals = ["1"];
  for (const step of steps) {
    splits.push(splits.at(-1)! + step.splits.length);
    totals.push(step.timelines.reduce((sum, count) => sum + count, 0n).toString());
  }
  const tail = Math.max(12, Math.ceil(rows * 0.2));

  function manifold(x: number, y: number, cell: number, done: number, t: number) {
    const w = cols * cell;
    const h = rows * cell;
    panel.plate(x - 6, y - 6, w + 12, h + 12);
    const small = cell < 6;
    // Splitters: grey until a beam reaches them, amber on the row being crossed.
    for (let r = 0; r < rows; r++) {
      const line = steps[r]!.line;
      for (let c = line.indexOf("^"); c >= 0; c = line.indexOf("^", c + 1)) {
        const hit = reached[r]!.has(c);
        const color = hit && r < done ? hmi.ink : hit && r === done && t > 0.5 ? hmi.amber : hmi.faint;
        const cx = x + (c + 0.5) * cell;
        const cy = y + (r + 0.5) * cell;
        ctx.fillStyle = color;
        if (small) {
          ctx.fillRect(cx - cell / 2, cy - cell / 2, cell, cell);
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(cx, cy - cell * 0.42);
        ctx.lineTo(cx + cell * 0.45, cy + cell * 0.4);
        ctx.lineTo(cx - cell * 0.45, cy + cell * 0.4);
        ctx.closePath();
        ctx.fill();
      }
    }
    const sx = x + (start + 0.5) * cell;
    if (!small) {
      ctx.fillStyle = hmi.amber;
      ctx.fillRect(sx - cell * 0.3, y + cell * 0.2, cell * 0.6, cell * 0.6);
    }

    // Beams of the rows crossed, and the front of the row being crossed.
    function crossing(r: number, reach: number) {
      const incoming = r === 0 ? [start] : steps[r - 1]!.beams;
      const line = steps[r]!.line;
      const top = y + r * cell;
      for (const c of incoming) {
        const bx = x + (c + 0.5) * cell;
        const split = line[c] === "^";
        const stop = split ? 0.5 : 1;
        const from = r === 0 ? 0.5 : 0;
        ctx.moveTo(bx, top + from * cell);
        ctx.lineTo(bx, top + Math.max(from, Math.min(stop, reach)) * cell);
        if (!split || reach <= 0.5) continue;
        // A split beam leaves on both sides and falls from the middle of the cell.
        const fall = top + Math.min(1, reach) * cell;
        for (const side of [-1, 1]) {
          if (c + side < 0 || c + side >= cols) continue;
          const ox = bx + side * cell;
          ctx.moveTo(bx, top + cell / 2);
          ctx.lineTo(ox, top + cell / 2);
          ctx.lineTo(ox, fall);
        }
      }
    }
    ctx.strokeStyle = hmi.muted;
    ctx.lineWidth = Math.max(1, Math.min(2, cell * 0.18));
    ctx.beginPath();
    for (let r = 0; r < Math.min(done, rows); r++) crossing(r, 1);
    ctx.stroke();
    if (done < rows) {
      ctx.strokeStyle = hmi.amber;
      ctx.lineWidth = Math.max(1.5, Math.min(3, cell * 0.25));
      ctx.beginPath();
      crossing(done, smooth(t));
      ctx.stroke();
    }
  }

  function bars(x: number, y: number, cell: number, h: number, done: number, finale: number) {
    panel.plate(x - 6, y, cols * cell + 12, h);
    panel.text(cols * cell < 360 ? "TIMELINES · LOG10" : "TIMELINES PER COLUMN · LOG10", x, y + 18, { size: 11, color: hmi.muted });
    const bottom = y + h - 8;
    const height = h - 34;
    ctx.strokeStyle = hmi.faint;
    ctx.lineWidth = 1;
    // Decade lines, thinned out so their labels never crowd.
    const every = Math.max(1, Math.ceil(top / Math.max(1, Math.floor(height / 14))));
    for (let decade = 0; decade <= top; decade += every) {
      const gy = Math.round(bottom - ((decade + 1) / (top + 1)) * height) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + cols * cell, gy);
      ctx.stroke();
    }
    panel.text(`1e${Math.floor(top)}`, x + cols * cell, y + 18, { size: 11, color: hmi.muted, align: "right" });
    if (done === 0) {
      ctx.fillStyle = hmi.ink;
      ctx.fillRect(x + start * cell + cell * 0.1, bottom - height / (top + 1), Math.max(1, cell * 0.8), height / (top + 1));
      return;
    }
    const row = logs[done - 1]!;
    const on = present[done - 1]!;
    // The finale confirms the counts that left the manifold, from left to right.
    const confirmed = Math.floor(finale * (cols + 1));
    for (let c = 0; c < cols; c++) {
      if (!on[c]) continue;
      const bh = ((row[c]! + 1) / (top + 1)) * height;
      ctx.fillStyle = c < confirmed ? hmi.green : hmi.line;
      ctx.fillRect(x + c * cell + Math.min(1, cell * 0.1), bottom - bh, Math.max(1, cell - 2 * Math.min(1, cell * 0.1)), bh);
    }
  }

  const most = Math.max(1, ...steps.map((step) => step.splits.length));

  /** Splitters hit in each row, one bar per row as the beam goes down. */
  function trend(x: number, y: number, w: number, h: number, done: number) {
    panel.plate(x, y, w, h);
    panel.text("TREND · SPLITTERS HIT PER ROW", x + 14, y + 22, { size: Math.min(12, (w - 28) / (0.62 * 29)), color: hmi.muted });
    const slot = (w - 28) / Math.max(1, rows);
    const gap = slot > 6 ? 2 : slot > 3 ? 1 : 0;
    const bottom = y + h - 14;
    const room = Math.max(0, h - 50);
    for (let i = 0; i < rows; i++) {
      const bx = x + 14 + i * slot;
      const bw = Math.max(1, slot - gap);
      if (i < done) {
        const tall = Math.max(2, room * (steps[i]!.splits.length / most));
        ctx.fillStyle = i === done - 1 ? hmi.amber : hmi.muted;
        ctx.fillRect(bx, bottom - tall, bw, tall);
      } else {
        ctx.strokeStyle = hmi.faint;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(bx) + 0.5, bottom - 5.5, Math.max(1, Math.round(bw) - 1), 5);
      }
    }
  }

  function readout(x: number, y: number, w: number, label: string, value: string, color: string = hmi.ink) {
    panel.plate(x, y, w, 58);
    panel.text(label, x + 12, y + 20, { size: 11, color: hmi.muted });
    const size = Math.min(24, (w - 24) / (value.length * 0.6));
    panel.text(value, x + w - 12, y + 46, { size, weight: 600, align: "right", color });
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      if (rows === 0 || cols === 0) return;
      const done = Math.min(Math.floor(cursor), rows);
      const t = done < rows ? clamp(cursor - done) : 0;
      const finale = smooth(clamp((cursor - rows) / tail));
      const pad = 16;
      const wide = width > height * 1.1;
      const side = wide ? Math.min(300, width * 0.28) : 0;
      const readH = wide ? 0 : 66;
      const barH = Math.max(70, Math.min(140, height * 0.2));
      const availW = width - 2 * pad - 12 - (wide ? side + 12 : 0);
      const availH = height - 2 * pad - 12 - barH - 8 - readH;
      const cell = Math.max(1, Math.min(availW / cols, availH / rows, 22));
      // On wide screens the manifold sits on the left, next to the readouts and the trend.
      const gx = pad + 6 + (wide ? 0 : (availW - cols * cell) / 2);
      const gy = pad + 6;
      manifold(gx, gy, cell, done, t);
      bars(gx, gy + rows * cell + 14, cell, barH, done, finale);

      const total = group(totals[done]!);
      const hit = String(splits[done]!);
      const finished = done === rows ? hmi.green : hmi.ink;
      if (wide) {
        // The right column takes whatever the manifold leaves.
        const rx = gx + cols * cell + 18;
        const rw = width - pad - rx;
        readout(rx, pad, rw, "SPLITTERS HIT", hit);
        readout(rx, pad + 66, rw, "TIMELINES", total, finished);
        readout(rx, pad + 132, rw, "ROW", `${done} / ${rows}`);
        const ty = pad + 198;
        if (height - ty - pad > 100) trend(rx, ty, rw, height - ty - pad, done);
      } else {
        const half = (width - 2 * pad - 8) / 2;
        const ry = height - pad - 58;
        readout(pad, ry, half * 0.8, "SPLITTERS HIT", hit);
        readout(pad + half * 0.8 + 8, ry, width - 2 * pad - half * 0.8 - 8, "TIMELINES", total, finished);
      }
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
