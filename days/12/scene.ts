import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

type Rect = { x: number; y: number; w: number; h: number };

/** Share of a step spent placing presents; the verdict shows for the rest. */
const PLACING = 0.7;

const lerp = (a: Rect, b: Rect, t: number): Rect => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });

/** The region being packed in large, the two bounds that settle it, and a lamp for every region. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  // fitting[i] counts the regions that fit before step i.
  const fitting = [0];
  for (const step of steps) fitting.push(fitting.at(-1)! + (step.fits ? 1 : 0));
  const tail = Math.max(20, Math.ceil(steps.length * 0.1));

  const verdictColor = (step: Step) => (step.verdict === "boxes fit" ? hmi.green : step.verdict === "too many cells" ? hmi.red : hmi.amber);
  const verdictText = (step: Step) => (step.verdict === "searched" ? (step.fits ? "SEARCHED · FITS" : "SEARCHED · NO FIT") : step.verdict.toUpperCase());

  function readout({ x, y, w, h }: Rect, label: string, value: string, color: string = hmi.ink) {
    panel.plate(x, y, w, h);
    panel.text(label, x + 10, y + 18, { size: 11, color: hmi.muted });
    panel.text(value, x + w - 10, y + h - 12, { size: w < 130 ? 15 : 20, weight: 600, color, align: "right" });
  }

  /** The presents of a region in order, each as the [row, col] of its cells. */
  function presents(step: Step): [number, number][][] {
    if (step.placed) return step.placed.map(({ cells }) => cells.map((cell) => [Math.floor(cell / step.width), cell % step.width]));
    if (step.verdict !== "boxes fit") return [];
    // A box each, row by row: the shape fits its box as written.
    const across = Math.floor(step.width / step.tile);
    const order = step.counts.flatMap((count, shape) => Array<number>(count).fill(shape));
    return order.map((shape, k) => {
      const top = Math.floor(k / across) * step.tile;
      const left = (k % across) * step.tile;
      return step.shapes[shape]!.map(([r, c]) => [top + r, left + c] as [number, number]);
    });
  }

  function region(box: Rect, step: Step, t: number) {
    panel.plate(box.x, box.y, box.w, box.h);
    panel.text(`REGION ${step.region + 1} · ${step.width} × ${step.height}`, box.x + 12, box.y + 20, { size: 11, color: hmi.muted });
    const inner = { x: box.x + 14, y: box.y + 34, w: box.w - 28, h: box.h - 48 };
    const size = Math.max(1, Math.min(inner.w / step.width, inner.h / step.height));
    const ox = inner.x + (inner.w - size * step.width) / 2;
    const oy = inner.y + (inner.h - size * step.height) / 2;
    const placing = smooth(clamp(t / PLACING));
    const decided = t >= PLACING;
    ctx.fillStyle = hmi.well;
    ctx.fillRect(ox, oy, size * step.width, size * step.height);
    if (size >= 6) {
      ctx.strokeStyle = hmi.faint;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < step.width; c++) {
        ctx.moveTo(Math.round(ox + c * size) + 0.5, oy);
        ctx.lineTo(Math.round(ox + c * size) + 0.5, oy + size * step.height);
      }
      for (let r = 1; r < step.height; r++) {
        ctx.moveTo(ox, Math.round(oy + r * size) + 0.5);
        ctx.lineTo(ox + size * step.width, Math.round(oy + r * size) + 0.5);
      }
      ctx.stroke();
    }
    const gap = size >= 6 ? 1 : 0;
    if (step.verdict === "too many cells") {
      // The cells asked for fill the region row by row, and the rest has nowhere to go.
      const filled = Math.round(Math.min(step.cells, step.area) * placing);
      const rows = Math.floor(filled / step.width);
      ctx.fillStyle = hmi.line;
      ctx.fillRect(ox, oy, size * step.width, size * rows);
      ctx.fillRect(ox, oy + size * rows, size * (filled - rows * step.width), size);
    } else {
      const all = presents(step);
      const shown = Math.round(all.length * placing);
      for (let k = 0; k < shown; k++) {
        ctx.fillStyle = k === shown - 1 && !decided ? hmi.amber : [hmi.ink, hmi.muted, hmi.line][k % 3]!;
        for (const [r, c] of all[k]!) ctx.fillRect(ox + c * size + gap, oy + r * size + gap, size - 2 * gap, size - 2 * gap);
      }
    }
    ctx.strokeStyle = decided ? verdictColor(step) : hmi.ink;
    ctx.lineWidth = decided ? 2 : 1;
    ctx.strokeRect(ox, oy, size * step.width, size * step.height);
    if (decided && step.verdict === "too many cells") {
      panel.text(`+${group(step.cells - step.area)} cells left over`, box.x + box.w - 12, box.y + 20, { size: 11, color: hmi.red, align: "right" });
    } else if (decided && !step.fits) {
      panel.text("no arrangement", box.x + box.w - 12, box.y + 20, { size: 11, color: hmi.amberInk, align: "right" });
    }
  }

  function meter({ x, y, w }: Rect, label: string, value: string, share: number, color: string) {
    panel.text(label, x, y, { size: 11, color: hmi.muted });
    panel.text(value, x + w, y, { size: 11, align: "right" });
    // The bar runs to 1.25 of the limit; the limit is the tick.
    const barY = y + 8;
    ctx.fillStyle = hmi.well;
    ctx.fillRect(x, barY, w, 12);
    ctx.fillStyle = color;
    ctx.fillRect(x, barY, (w * clamp(share, 0, 1.25)) / 1.25, 12);
    ctx.strokeStyle = hmi.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w / 1.25, barY - 3);
    ctx.lineTo(x + w / 1.25, barY + 15);
    ctx.stroke();
  }

  function bounds(box: Rect, step: Step, t: number) {
    panel.plate(box.x, box.y, box.w, box.h);
    const grow = smooth(clamp(t / PLACING));
    const decided = t >= PLACING;
    const inner = { x: box.x + 12, y: box.y + 24, w: box.w - 24, h: 0 };
    const over = step.cells > step.area;
    meter(inner, "CELLS / AREA", `${group(step.cells)} / ${group(step.area)}`, (step.cells / step.area) * grow, decided && over ? hmi.red : hmi.line);
    const boxes = step.slots > 0 ? step.presents / step.slots : step.presents > 0 ? 2 : 0;
    const enough = step.presents <= step.slots;
    meter({ ...inner, y: inner.y + 44 }, `PRESENTS / ${step.tile}×${step.tile} BOXES`, `${group(step.presents)} / ${group(step.slots)}`, boxes * grow, decided && !over ? (enough ? hmi.green : hmi.amber) : hmi.line);
  }

  function lamps(box: Rect, done: number, live: number) {
    panel.plate(box.x, box.y, box.w, box.h);
    panel.text("REGIONS", box.x + 12, box.y + 20, { size: 11, color: hmi.muted });
    const legend: [string, string][] = [["boxes fit", hmi.green], ["too many", hmi.red], ["searched", hmi.amber]];
    if (box.w > 340) {
      let lx = box.x + box.w - 12;
      for (const [text, color] of legend.reverse()) {
        panel.text(text, lx, box.y + 20, { size: 11, color: hmi.muted, align: "right" });
        lx -= text.length * 6.7 + 16;
        ctx.fillStyle = color;
        ctx.fillRect(lx + 4, box.y + 11, 9, 9);
        lx -= 8;
      }
    }
    const inner = { x: box.x + 12, y: box.y + 32, w: box.w - 24, h: box.h - 44 };
    const count = Math.max(1, steps.length);
    let size = Math.max(2, Math.floor(Math.sqrt((inner.w * inner.h) / count)));
    while (size > 2 && Math.ceil(count / Math.floor(inner.w / size)) * size > inner.h) size--;
    size = Math.min(size, 40);
    const across = Math.max(1, Math.floor(inner.w / size));
    const gap = size >= 10 ? 2 : size >= 5 ? 1 : 0;
    for (let i = 0; i < steps.length; i++) {
      const x = inner.x + (i % across) * size;
      const y = inner.y + Math.floor(i / across) * size;
      const step = steps[i]!;
      if (i < done) {
        ctx.fillStyle = verdictColor(step);
        if (step.verdict === "searched" && !step.fits && size >= 5) {
          ctx.strokeStyle = hmi.amber;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + gap + 0.75, y + gap + 0.75, size - 2 * gap - 1.5, size - 2 * gap - 1.5);
        } else {
          ctx.fillRect(x + gap, y + gap, size - 2 * gap, size - 2 * gap);
        }
      } else {
        ctx.fillStyle = hmi.well;
        ctx.fillRect(x + gap, y + gap, size - 2 * gap, size - 2 * gap);
      }
      if (i === live) {
        ctx.strokeStyle = hmi.ink;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.75, y + 0.75, size - 1.5, size - 1.5);
      }
    }
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      if (steps.length === 0) return;
      const done = Math.min(Math.floor(cursor), steps.length);
      // On a whole step the region just settled stays in view, so a paused frame shows a verdict.
      const settled = done === steps.length || (done > 0 && cursor === done);
      const live = settled ? done - 1 : done;
      const step = steps[live]!;
      const t = settled ? 1 : clamp(cursor - done);
      const finale = smooth(clamp((cursor - steps.length) / tail));
      const decided = t >= PLACING;
      const pad = 16;
      const gap = 8;
      const wide = width > height * 1.25;

      const readH = 58;
      const third = (width - 2 * pad - 2 * gap) / 3;
      readout({ x: pad, y: pad, w: third, h: readH }, "REGION", `${live + 1} / ${steps.length}`);
      readout({ x: pad + third + gap, y: pad, w: third, h: readH }, "VERDICT", decided ? verdictText(step) : "checking", decided ? (step.verdict === "searched" ? hmi.amberInk : verdictColor(step)) : hmi.muted);
      readout({ x: pad + 2 * (third + gap), y: pad, w: third, h: readH }, "FITTING", group(fitting[done]!), done === steps.length ? hmi.green : hmi.ink);

      const top = pad + readH + gap;
      const body: Rect = { x: pad, y: top, w: width - 2 * pad, h: height - top - pad };
      const boundsH = 96;
      let regionBox: Rect;
      let boundsBox: Rect;
      let lampBox: Rect;
      if (wide) {
        const left = Math.round(body.w * 0.56);
        regionBox = { x: body.x, y: body.y, w: left, h: body.h };
        boundsBox = { x: body.x + left + gap, y: body.y, w: body.w - left - gap, h: boundsH };
        lampBox = { x: boundsBox.x, y: body.y + boundsH + gap, w: boundsBox.w, h: body.h - boundsH - gap };
      } else {
        const regionH = Math.round((body.h - boundsH - 2 * gap) * 0.55);
        regionBox = { x: body.x, y: body.y, w: body.w, h: regionH };
        boundsBox = { x: body.x, y: body.y + regionH + gap, w: body.w, h: boundsH };
        lampBox = { x: body.x, y: boundsBox.y + boundsH + gap, w: body.w, h: body.h - regionH - boundsH - 2 * gap };
      }
      region(regionBox, step, t);
      bounds(boundsBox, step, t);
      // The finale widens the lamps to the whole panel below the readouts.
      lamps(lerp(lampBox, body, finale), done, done < steps.length ? live : -1);
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
