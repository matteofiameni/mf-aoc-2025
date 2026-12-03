import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Share of each step spent on the picks; the rest holds the finished bank. */
const PICKING = 0.85;
/** Largest cell of the bank faceplate, and the most lines it wraps onto. */
const CELL = 40;
const LINES = 10;
const ROW = 10;

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
// Rating 1 is a light grey that still stands out from the faceplate, 9 a dark one.
const light = rgb(hmi.panel).map((channel, i) => Math.round((channel + rgb(hmi.faint)[i]!) / 2));
const dark = rgb(hmi.muted);
/** Grey by rating, darker for a higher rating. */
const shades = Array.from({ length: 10 }, (_, rating) => light.map((channel, i) => Math.round(channel + ((dark[i]! - channel) * Math.max(0, rating - 1)) / 8)));
const css = ([r, g, b]: number[]) => `rgb(${r} ${g} ${b})`;

/** The current bank, cell by cell, with the greedy search; below it the rack of every bank. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  // totals[i] adds the joltage of the banks before step i.
  const totals = [0];
  for (const step of steps) totals.push(totals.at(-1)! + step.joltage);
  const length = Math.max(1, ...steps.map((step) => step.ratings.length));
  const tail = Math.max(12, Math.ceil(steps.length * 0.25));

  // The rack is drawn once at one pixel per battery and scaled up: ratings, then the picks on top.
  function image(paint: (data: Uint8ClampedArray, step: Step, row: number) => void) {
    const offscreen = document.createElement("canvas");
    offscreen.width = length;
    offscreen.height = Math.max(1, steps.length);
    const pixels = new ImageData(length, Math.max(1, steps.length));
    steps.forEach((step, row) => paint(pixels.data, step, row));
    offscreen.getContext("2d")!.putImageData(pixels, 0, 0);
    return offscreen;
  }
  const put = (data: Uint8ClampedArray, at: number, [r, g, b]: number[]) => {
    data.set([r!, g!, b!, 255], at * 4);
  };
  const rack = image((data, step, row) => step.ratings.forEach((rating, col) => put(data, row * length + col, shades[rating]!)));
  const picks = image((data, step, row) => {
    for (const col of step.chosen) put(data, row * length + col, rgb(hmi.amberInk));
  });

  const label = (text: string, x: number, y: number, align: CanvasTextAlign = "left") =>
    panel.text(text, x, y, { size: 11, color: hmi.muted, align });

  /** How the bank wraps to get the largest cells in a box `width` × `height`. */
  function wrap(width: number, height: number) {
    let best = { lines: 1, perLine: length, cell: 0 };
    for (let lines = 1; lines <= LINES; lines++) {
      const perLine = Math.ceil(length / lines);
      const cell = Math.min(CELL, width / perLine, height / lines - 10);
      if (cell > best.cell) best = { lines, perLine, cell };
    }
    return best;
  }
  const bankHeight = (width: number, room: number) => {
    const { lines, cell } = wrap(width - 28, room - 50);
    return 44 + lines * (cell + 10) + 6;
  };

  function bank(x: number, y: number, w: number, h: number, step: Step | undefined, index: number, t: number) {
    panel.plate(x, y, w, h);
    label(`BANK ${index + 1} / ${steps.length}`, x + 14, y + 22);
    if (!step) return;
    const { ratings, chosen } = step;
    const count = chosen.length;
    label(`TURN ON ${count}`, x + w - 14, y + 22, "right");
    const { perLine, cell } = wrap(w - 28, h - 50);
    const left = x + (w - perLine * cell) / 2;
    const top = y + 38;
    const place = (i: number) => [left + (i % perLine) * cell, top + Math.floor(i / perLine) * (cell + 10)] as const;

    // The pick under way, the window it searches and how far the search has gone.
    const progress = clamp(t / PICKING) * count;
    const pick = Math.min(count, Math.floor(progress));
    let lit = pick;
    let start = -1;
    let end = -1;
    let best = -1;
    let scan = -1;
    if (pick < count) {
      start = pick === 0 ? 0 : chosen[pick - 1]! + 1;
      end = ratings.length - (count - pick);
      scan = Math.min(end, start + Math.floor((progress - pick) * (end - start + 1)));
      best = start;
      for (let i = start + 1; i <= scan; i++) if (ratings[i]! > ratings[best]!) best = i;
    } else lit = count;

    const on = new Set(chosen.slice(0, lit));
    const gap = cell >= 8 ? 1 : 0;
    for (let i = 0; i < ratings.length; i++) {
      const [cx, cy] = place(i);
      const rating = ratings[i]!;
      ctx.fillStyle = on.has(i) ? hmi.amber : css(shades[rating]!);
      ctx.fillRect(cx + gap, cy, cell - 2 * gap, cell);
      if (cell >= 14) {
        panel.text(String(rating), cx + cell / 2, cy + cell / 2 + 1, {
          size: Math.min(16, cell * 0.55),
          weight: on.has(i) ? 600 : 400,
          color: on.has(i) || rating < 6 ? hmi.ink : hmi.panel,
          align: "center",
          baseline: "middle",
        });
      }
      if (i >= start && i <= end) {
        // The search window, underlined; the part already scanned is solid.
        ctx.fillStyle = i <= scan ? hmi.amber : hmi.faint;
        ctx.fillRect(cx, cy + cell + 3, cell, 3);
      }
    }
    if (best >= 0) {
      const [cx, cy] = place(best);
      ctx.strokeStyle = hmi.amberInk;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx + 1, cy + 1, cell - 2, cell - 2);
    }
  }

  function readout(x: number, y: number, w: number, name: string, value: string) {
    panel.plate(x, y, w, 58);
    label(name, x + 12, y + 20);
    panel.text(value, x + w - 12, y + 46, { size: clamp((w - 24) / (Math.max(1, value.length) * 0.6), 10, 24), weight: 600, align: "right" });
  }

  function shelf(x: number, y: number, w: number, h: number, index: number, done: number, finale: number) {
    panel.plate(x, y, w, h);
    // On narrow plates the range of banks is the more useful of the two labels.
    if (w > 220) label("RACK", x + 14, y + 22);
    if (steps.length === 0) return;
    const room = h - 46;
    const usual = Math.min(steps.length, Math.max(1, Math.floor(room / ROW)));
    const shown = Math.round(usual + (steps.length - usual) * finale);
    const row = Math.min(ROW, room / shown);
    const last = Math.max(index + 1, Math.min(steps.length, shown));
    const first = Math.max(0, last - shown);
    label(`BANKS ${first + 1} TO ${last}`, x + w - 14, y + 22, "right");
    const left = x + 24;
    const top = y + 34;
    const width = w - 38;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(rack, 0, first, length, last - first, left, top, width, (last - first) * row);
    const picked = Math.min(done, last) - first;
    if (picked > 0) ctx.drawImage(picks, 0, first, length, picked, left, top, width, picked * row);
    if (index < steps.length && finale === 0) {
      // The bank on the faceplate.
      ctx.fillStyle = hmi.amber;
      ctx.fillRect(x + 12, top + (index - first) * row, 6, Math.max(2, row - 1));
    }
  }

  const highest = Math.max(1, ...steps.map((step) => step.joltage));

  /** One bar per bank, rising with its joltage once the bank is done. */
  function trend(x: number, y: number, w: number, h: number, done: number) {
    panel.plate(x, y, w, h);
    label("TREND · JOLTAGE PER BANK", x + 14, y + 22);
    label(`MOST ${group(highest)}`, x + w - 14, y + 22, "right");
    const n = Math.max(1, steps.length);
    const left = x + 14;
    const slot = (w - 28) / n;
    const gap = slot > 6 ? 2 : slot > 3 ? 1 : 0;
    const bottom = y + h - 14;
    const room = Math.max(0, h - 50);
    for (let i = 0; i < steps.length; i++) {
      const bx = left + i * slot;
      const bw = Math.max(1, slot - gap);
      if (i < done) {
        const tall = Math.max(2, room * (steps[i]!.joltage / highest));
        ctx.fillStyle = i === done - 1 ? hmi.amber : hmi.muted;
        ctx.fillRect(bx, bottom - tall, bw, tall);
      } else {
        ctx.strokeStyle = hmi.faint;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(bx) + 0.5, bottom - 5.5, Math.max(1, Math.round(bw) - 1), 5);
      }
    }
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      const done = Math.min(Math.floor(cursor), steps.length);
      const index = done < steps.length ? done : steps.length - 1;
      const step = steps[index];
      const t = done < steps.length ? clamp(cursor - done) : 1;
      const finale = smooth(clamp((cursor - steps.length) / tail));

      // The joltage as its digits come in, with a dot for each pick still to make.
      let joltage = "";
      if (step) {
        const lit = t >= PICKING ? step.chosen.length : Math.floor((t / PICKING) * step.chosen.length);
        joltage = step.chosen.map((at, i) => (i < lit ? String(step.ratings[at]) : "·")).join("");
      }

      const pad = 16;
      const gap = 8;
      const wide = width > height * 1.25;
      const column = wide ? Math.min(width * 0.55, 720) : width - 2 * pad;
      const bankH = bankHeight(column, wide ? height - 2 * pad - 58 - gap : height * 0.4);
      bank(pad, pad, column, bankH, step, Math.max(0, index), t);
      const readY = pad + bankH + gap;
      const half = (column - gap) / 2;
      readout(pad, readY, half, "BANK JOLTAGE", joltage);
      readout(pad + half + gap, readY, half, "TOTAL", group(totals[done]!));
      if (wide) {
        shelf(pad + column + gap, pad, width - column - gap - 2 * pad, height - 2 * pad, index, done, finale);
        const trendY = readY + 58 + gap;
        if (height - trendY - pad > 100) trend(pad, trendY, column, height - trendY - pad, done);
      }
      else shelf(pad, readY + 58 + gap, column, height - readY - 58 - gap - pad, index, done, finale);
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
