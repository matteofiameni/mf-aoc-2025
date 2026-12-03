import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import { Circuits, type Step } from "./solver.ts";

/** A plan view of the boxes with their cables, and a trend of the circuits left. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  const boxes = steps[0]?.boxes ?? [];
  const n = boxes.length;
  const tail = Math.max(20, Math.ceil(steps.length * 0.15));

  // Cables in the order they were strung, and how many of them precede each step.
  const cables: number[] = [];
  const before = new Uint32Array(steps.length + 1);
  steps.forEach((step, i) => {
    if (step.joined) cables.push(i);
    before[i + 1] = cables.length;
  });

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of boxes) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);

  // The finale picks its story: the last cable when everything ends on one circuit, the three largest otherwise.
  const final = new Circuits(n);
  for (const i of cables) final.join(steps[i]!.a, steps[i]!.b);
  const single = n > 0 && final.count === 1;
  const sizes = new Map<number, number>();
  for (let box = 0; box < n; box++) sizes.set(final.find(box), (sizes.get(final.find(box)) ?? 0) + 1);
  const largest = new Set([...sizes].sort((p, q) => q[1] - p[1] || p[0] - q[0]).slice(0, 3).map(([root]) => root));
  const last = steps.at(-1);

  function readout(x: number, y: number, w: number, label: string, value: string, color: string = hmi.ink) {
    panel.plate(x, y, w, 58);
    // Monospace characters are about 0.6 em wide: long labels and values shrink to fit the plate.
    panel.text(label, x + 12, y + 20, { size: Math.min(11, (w - 24) / (0.62 * label.length)), color: hmi.muted });
    const size = Math.min(22, (w - 24) / (0.62 * value.length));
    panel.text(value, x + w - 12, y + 46, { size, weight: 600, align: "right", color });
  }

  function plan(x: number, y: number, w: number, h: number, done: number, moving: Step | undefined, t: number, finale: number) {
    panel.plate(x, y, w, h);
    panel.text("PLAN · X / Y", x + 14, y + 22, { size: 12, color: hmi.muted });
    const inner = { x: x + 16, y: y + 34, w: w - 32, h: h - 50 };
    const scale = Math.min(inner.w / spanX, inner.h / spanY);
    const ox = inner.x + (inner.w - spanX * scale) / 2;
    const oy = inner.y + (inner.h - spanY * scale) / 2;
    const px = (box: number) => ox + (boxes[box]![0] - minX) * scale;
    const py = (box: number) => oy + (maxY - boxes[box]![1]) * scale;

    // Circuits as they stand at the cursor: at most n - 1 cables, whatever the number of steps.
    const circuits = new Circuits(n);
    const strung = before[done]!;
    for (let k = 0; k < strung; k++) circuits.join(steps[cables[k]!]!.a, steps[cables[k]!]!.b);
    const active = moving ? circuits.find(moving.a) : -1;
    const highlight = (box: number) => (finale > 0 && !single ? largest.has(final.find(box)) : active >= 0 && circuits.find(box) === active);

    ctx.lineWidth = 1;
    ctx.strokeStyle = finale > 0 && !single ? hmi.faint : hmi.line;
    ctx.beginPath();
    for (let k = 0; k < strung; k++) {
      const { a, b } = steps[cables[k]!]!;
      ctx.moveTo(px(a), py(a));
      ctx.lineTo(px(b), py(b));
    }
    ctx.stroke();
    if (finale > 0 && !single) {
      ctx.strokeStyle = hmi.ink;
      ctx.beginPath();
      for (let k = 0; k < strung; k++) {
        const { a, b } = steps[cables[k]!]!;
        if (!largest.has(final.find(a))) continue;
        ctx.moveTo(px(a), py(a));
        ctx.lineTo(px(b), py(b));
      }
      ctx.stroke();
    }

    const size = n > 400 ? 3 : 5;
    for (let box = 0; box < n; box++) {
      const bx = px(box) - size / 2;
      const by = py(box) - size / 2;
      if (highlight(box)) {
        ctx.fillStyle = hmi.amber;
        ctx.fillRect(bx - 1, by - 1, size + 2, size + 2);
      } else if (circuits.size[circuits.find(box)]! > 1) {
        ctx.fillStyle = hmi.ink;
        ctx.fillRect(bx, by, size, size);
      } else {
        ctx.strokeStyle = hmi.muted;
        ctx.strokeRect(Math.round(bx) + 0.5, Math.round(by) + 0.5, size - 1, size - 1);
      }
    }

    if (moving) {
      // The cable reaches out from a to b; a pair already on one circuit flashes red instead.
      const reach = moving.joined ? smooth(clamp(t / 0.7)) : 1;
      const color = moving.joined ? hmi.amber : t < 0.6 ? hmi.red : hmi.faint;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px(moving.a), py(moving.a));
      ctx.lineTo(px(moving.a) + (px(moving.b) - px(moving.a)) * reach, py(moving.a) + (py(moving.b) - py(moving.a)) * reach);
      ctx.stroke();
      for (const box of [moving.a, moving.b]) {
        ctx.strokeStyle = color;
        ctx.strokeRect(px(box) - size, py(box) - size, 2 * size, 2 * size);
      }
    }
    if (finale > 0 && single && last) {
      ctx.strokeStyle = hmi.green;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px(last.a), py(last.a));
      ctx.lineTo(px(last.b), py(last.b));
      ctx.stroke();
      for (const box of [last.a, last.b]) ctx.strokeRect(px(box) - size - 2, py(box) - size - 2, 2 * size + 4, 2 * size + 4);
      const lx = (px(last.a) + px(last.b)) / 2;
      const ly = (py(last.a) + py(last.b)) / 2;
      panel.text("LAST CABLE", Math.min(Math.max(lx, x + 60), x + w - 60), ly - 10, { size: 11, weight: 600, color: hmi.green, align: "center" });
    }
    ctx.lineWidth = 1;
  }

  function trend(x: number, y: number, w: number, h: number, done: number) {
    panel.plate(x, y, w, h);
    panel.text("TREND · CIRCUITS LEFT", x + 14, y + 22, { size: Math.min(12, (w - 28) / (0.62 * 20)), color: hmi.muted });
    const left = x + 48;
    const right = x + w - 14;
    const top = y + 34;
    const bottom = y + h - 22;
    if (bottom - top < 20) return;
    for (const value of [n, Math.round(n / 2), 1]) {
      const gy = bottom - ((value - 1) / Math.max(1, n - 1)) * (bottom - top);
      ctx.strokeStyle = hmi.faint;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.lineTo(right, gy);
      ctx.stroke();
      panel.text(String(value), left - 8, gy, { size: 11, color: hmi.muted, align: "right", baseline: "middle" });
    }
    // One point per pixel column: the curve never costs more than the width of the trend.
    const columns = Math.max(1, Math.floor(right - left));
    const reached = (done / Math.max(1, steps.length)) * columns;
    const yOf = (circuits: number) => bottom - ((circuits - 1) / Math.max(1, n - 1)) * (bottom - top);
    ctx.strokeStyle = hmi.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(left, yOf(n));
    for (let c = 1; c <= reached; c++) {
      const i = Math.min(steps.length, Math.round((c / columns) * steps.length));
      ctx.lineTo(left + c, yOf(i === 0 ? n : steps[i - 1]!.circuits));
    }
    const now = done === 0 ? n : steps[done - 1]!.circuits;
    ctx.lineTo(left + reached, yOf(now));
    ctx.stroke();
    ctx.fillStyle = hmi.amber;
    ctx.fillRect(left + reached - 3, yOf(now) - 3, 6, 6);
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      const done = Math.min(Math.floor(cursor), steps.length);
      const moving = steps[done];
      const t = moving ? clamp(cursor - done) : 0;
      const finale = clamp((cursor - steps.length) / tail);

      const wide = width > height * 1.25;
      const pad = 20;
      const side = wide ? Math.min(360, width * 0.34) : width - 2 * pad;
      const planW = wide ? width - side - 3 * pad : width - 2 * pad;
      const planH = wide ? height - 2 * pad : Math.max(160, Math.min(planW, height * 0.55));
      plan(pad, pad, planW, planH, done, moving, t, finale);

      const sx = wide ? 2 * pad + planW : pad;
      let sy = wide ? pad : 2 * pad + planH - 8;
      const cell = (side - 16) / 3;
      const circuits = done === 0 ? n : steps[done - 1]!.circuits;
      readout(sx, sy, cell, "CIRCUITS", group(circuits), finale > 0 ? hmi.green : hmi.ink);
      readout(sx + cell + 8, sy, cell, "CABLES", group(before[done]!));
      readout(sx + 2 * (cell + 8), sy, cell, "PAIRS", group(done));
      sy += 66;
      if (finale > 0 && last) {
        const value = single
          ? `${group(boxes[last.a]![0])} × ${group(boxes[last.b]![0])}`
          : [...largest].map((root) => sizes.get(root)!).join(" × ");
        readout(sx, sy, side, single ? "X OF THE LAST CABLE" : "THREE LARGEST CIRCUITS", value, hmi.green);
        sy += 66;
      }
      trend(sx, sy, side, height - sy - pad, done);
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
