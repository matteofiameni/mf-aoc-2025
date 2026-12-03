import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Width of a Plex Mono digit, as a share of the font size. */
const DIGIT = 0.6;

/** A range faceplate with a number line, the invalid IDs split into their blocks, and a totalizer. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  // sums[i] adds the invalid IDs of the ranges before step i.
  const sums = [0];
  for (const step of steps) sums.push(sums.at(-1)! + step.invalid.reduce((total, id) => total + id, 0));
  const most = Math.max(1, ...steps.map((step) => step.invalid.length));
  // The finale lists the largest invalid IDs of the run, the ones that weigh most in the sum.
  const largest = steps
    .flatMap((step) => step.invalid.map((value, i) => ({ value, size: step.blocks[i]! })))
    .sort((a, b) => b.value - a.value)
    .slice(0, 40);
  const tail = Math.max(12, Math.ceil(steps.length * 0.25));

  const label = (text: string, x: number, y: number, align: CanvasTextAlign = "left") =>
    panel.text(text, x, y, { size: 11, color: hmi.muted, align });
  const fit = (chars: number, room: number, largest: number) => clamp(room / (Math.max(1, chars) * DIGIT), 10, largest);
  const position = (step: Step, id: number) => (step.last === step.first ? 1 : (id - step.first) / (step.last - step.first));

  function range(x: number, y: number, w: number, h: number, step: Step | undefined, index: number, sweep: number, seen: number) {
    panel.plate(x, y, w, h);
    label(`RANGE ${index + 1} / ${steps.length}`, x + 14, y + 22);
    if (!step) return;
    const size = fit(String(step.last).length, w / 2 - 28, 24);
    label("FIRST", x + 14, y + 44);
    label("LAST", x + w - 14, y + 44, "right");
    panel.text(String(step.first), x + 14, y + 48 + size, { size, weight: 600 });
    panel.text(String(step.last), x + w - 14, y + 48 + size, { size, weight: 600, align: "right" });

    const left = x + 20;
    const right = x + w - 20;
    const line = y + h - 26;
    ctx.strokeStyle = hmi.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, line + 0.5);
    ctx.lineTo(right, line + 0.5);
    for (const end of [left, right]) {
      ctx.moveTo(Math.round(end) + 0.5, line - 6);
      ctx.lineTo(Math.round(end) + 0.5, line + 7);
    }
    ctx.stroke();
    for (let i = 0; i < seen; i++) {
      const at = Math.round(left + position(step, step.invalid[i]!) * (right - left));
      const latest = i === seen - 1 && sweep < 1;
      ctx.fillStyle = latest ? hmi.amber : hmi.ink;
      ctx.fillRect(at - (latest ? 1.5 : 1), line - (latest ? 18 : 12), latest ? 3 : 2, latest ? 18 : 12);
    }
    if (sweep > 0 && sweep < 1) {
      const at = Math.round(left + sweep * (right - left)) + 0.5;
      ctx.strokeStyle = hmi.amber;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(at, line - 24);
      ctx.lineTo(at, line + 10);
      ctx.stroke();
    }
  }

  /** One ID as its blocks: the first block in ink, the repetitions muted. */
  function id(value: number, size: number, x: number, y: number, digits: number, latest: boolean) {
    const text = String(value);
    const char = digits * DIGIT;
    const top = y + 4 - digits * 0.75 - 5;
    const tall = digits * 0.75 + 10;
    let at = x;
    for (let start = 0; start < text.length; start += size) {
      const chunk = text.slice(start, start + size);
      const w = chunk.length * char + 8;
      if (latest) {
        ctx.fillStyle = hmi.amber;
        ctx.fillRect(at, top, w, tall);
      }
      ctx.strokeStyle = latest ? hmi.amberInk : hmi.line;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(at) + 0.5, Math.round(top) + 0.5, Math.round(w) - 1, Math.round(tall) - 1);
      panel.text(chunk, at + 4, y + 4, { size: digits, weight: start === 0 ? 600 : 400, color: start === 0 || latest ? hmi.ink : hmi.muted });
      at += w + 3;
    }
    return at;
  }

  /**
   * IDs with their blocks. While sweeping, the newest are kept and `latest` lights the one
   * just reached; otherwise the list keeps its head.
   */
  function list(x: number, y: number, w: number, h: number, title: string, ids: number[], blocks: number[], latest: boolean, empty: string, tail = true) {
    panel.plate(x, y, w, h);
    label(title, x + 14, y + 22);
    if (ids.length === 0) {
      label(empty, x + 14, y + 48);
      return;
    }
    const longest = Math.max(...ids.map((value) => String(value).length));
    // The widest ID is the longest one split into one-digit blocks: a box of 11 pixels around each digit.
    const digits = clamp(((w - 80) / longest - 11) / DIGIT, 10, 16);
    const height = digits + 16;
    const rows = Math.max(1, Math.floor((h - 44) / height));
    const first = tail ? Math.max(0, ids.length - rows) : 0;
    const hidden = ids.length - Math.min(rows, ids.length);
    if (hidden > 0) label(`+${hidden} ${tail ? "earlier" : "more"}`, x + w - 14, y + 22, "right");
    for (let i = first; i < Math.min(ids.length, first + rows); i++) {
      const row = y + 40 + (i - first) * height + digits;
      const size = blocks[i]!;
      const end = id(ids[i]!, size, x + 14, row, digits, latest && i === ids.length - 1);
      panel.text(`× ${String(ids[i]).length / size}`, Math.min(end + 6, x + w - 14), row + 4, {
        size: 12,
        color: hmi.muted,
        align: end + 40 > x + w ? "right" : "left",
      });
    }
  }

  function readout(x: number, y: number, w: number, name: string, value: string) {
    panel.plate(x, y, w, 58);
    label(name, x + 12, y + 20);
    panel.text(value, x + w - 12, y + 46, { size: fit(value.length, w - 24, 24), weight: 600, align: "right" });
  }

  /** One bar per range: completed ranges rise with the invalid IDs they held. */
  function progress(x: number, y: number, w: number, h: number, done: number, sweep: number) {
    panel.plate(x, y, w, h);
    label("INVALID IDS PER RANGE", x + 14, y + 22);
    label(`MOST ${most}`, x + w - 14, y + 22, "right");
    const n = Math.max(1, steps.length);
    const left = x + 14;
    const slot = (w - 28) / n;
    const gap = slot > 6 ? 2 : slot > 3 ? 1 : 0;
    const bottom = y + h - 14;
    const room = Math.max(0, h - 64);
    for (let i = 0; i < steps.length; i++) {
      const bx = left + i * slot;
      const bw = Math.max(1, slot - gap);
      if (i < done) {
        const tall = 6 + room * (steps[i]!.invalid.length / most);
        ctx.fillStyle = hmi.muted;
        ctx.fillRect(bx, bottom - tall, bw, tall);
      } else {
        ctx.strokeStyle = hmi.faint;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(bx) + 0.5, bottom - 5.5, Math.max(1, Math.round(bw) - 1), 5);
        if (i === done && sweep > 0) {
          ctx.fillStyle = hmi.amber;
          ctx.fillRect(bx, bottom - 6, bw * sweep, 6);
        }
      }
    }
  }

  // Every invalid ID of the run in order, so the list can show all those found so far.
  const found = steps.flatMap((step) => step.invalid);
  const foundBlocks = steps.flatMap((step) => step.blocks);
  const startOf = [0];
  for (const step of steps) startOf.push(startOf.at(-1)! + step.invalid.length);

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      const done = Math.min(Math.floor(cursor), steps.length);
      // The range being swept; once the run is over, the last one stays on the faceplate.
      const index = done < steps.length ? done : steps.length - 1;
      const step = steps[index];
      const sweep = done < steps.length ? smooth(clamp(cursor - done)) : 1;
      const finale = smooth(clamp((cursor - steps.length) / tail));
      let seen = 0;
      if (step) while (seen < step.invalid.length && position(step, step.invalid[seen]!) <= sweep) seen++;
      const swept = step && done < steps.length ? step.invalid.slice(0, seen).reduce((total, value) => total + value, 0) : 0;

      const pad = 16;
      const gap = 8;
      const wide = width > height * 1.25;
      const left = wide ? Math.min(width * 0.52, 640) : width - 2 * pad;
      const rangeH = 150;
      const listX = wide ? pad + left + gap : pad;

      range(pad, pad, left, rangeH, step, Math.max(0, index), sweep, seen);
      const readY = pad + rangeH + gap;
      const third = (left - 2 * gap) / 3;
      readout(pad, readY, third, "IN RANGE", String(seen));
      readout(pad + third + gap, readY, 2 * third + gap, "SUM OF INVALID IDS", group(sums[done]! + swept));
      const show = (lx: number, ly: number, lw: number, lh: number) => {
        if (finale > 0) {
          list(lx, ly, lw, lh, "LARGEST INVALID IDS", largest.map((entry) => entry.value), largest.map((entry) => entry.size), false, "No invalid ID in the run", false);
        } else if (step) {
          const shown = startOf[index]! + seen;
          list(lx, ly, lw, lh, "INVALID IDS FOUND", found.slice(0, shown), foundBlocks.slice(0, shown), sweep < 1 && seen > 0, "None yet");
        } else panel.plate(lx, ly, lw, lh);
      };
      if (wide) {
        progress(pad, readY + 58 + gap, left, height - readY - 58 - gap - pad, done, sweep);
        show(listX, pad, width - listX - pad, height - 2 * pad);
      } else {
        const progressH = clamp(height * 0.16, 70, 140);
        const listY = readY + 58 + gap;
        show(pad, listY, left, height - listY - progressH - gap - pad);
        progress(pad, height - pad - progressH, left, progressH, done, sweep);
      }
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
