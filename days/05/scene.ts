import { clamp, createPanel, group, hmi, smooth } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import type { Range, Step } from "./solver.ts";

/** Share of a rank slot left empty between two merged ranges. */
const GAP = 0.3;
const ROW = 26;

/** The bounds a binary search keeps before each of its probes, and where it ends. */
function replay(ranges: Range[], id: number, probes: number[]) {
  let low = 0;
  let high = ranges.length - 1;
  const windows: { low: number; high: number }[] = [];
  for (const middle of probes) {
    windows.push({ low, high });
    const range = ranges[middle]!;
    if (id < range.first) high = middle - 1;
    else if (id > range.last) low = middle + 1;
  }
  return { windows, low };
}

/**
 * A rank scale of the merged ranges, each drawn with the same width whatever its size, so IDs
 * of fifteen digits stay readable; true values are in the ladder below it.
 */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  const head = steps[0];
  const ranges: Range[] = head?.type === "merge" ? head.ranges : [];
  const count = ranges.length;
  const measuring = steps[1]?.type === "measure";

  // Where each checked ID sits on the rank scale, in slots: inside its range, or in the gap it fell in.
  const rank = steps.map((step) => {
    if (step.type !== "check") return 0;
    if (step.range >= 0) {
      const { first, last } = ranges[step.range]!;
      return step.range + GAP / 2 + ((step.id - first + 0.5) / (last - first + 1)) * (1 - GAP);
    }
    return replay(ranges, step.id, step.probes).low;
  });
  // fresh[i], spoiled[i] and total[i] count what the steps before i found.
  const fresh = [0];
  const spoiled = [0];
  const total = [0];
  for (const step of steps) {
    fresh.push(fresh.at(-1)! + (step.type === "check" && step.range >= 0 ? 1 : 0));
    spoiled.push(spoiled.at(-1)! + (step.type === "check" && step.range < 0 ? 1 : 0));
    total.push(total.at(-1)! + (step.type === "measure" ? step.last - step.first + 1 : 0));
  }
  const tail = Math.max(16, Math.ceil(steps.length * 0.15));

  function scale(x: number, y: number, w: number, h: number, done: number, t: number) {
    panel.plate(x, y, w, h);
    panel.text("RANK SCALE · MERGED RANGES", x + 14, y + 22, { size: 12, color: hmi.muted });
    if (count === 0) return;
    const left = x + 14;
    const unit = (w - 28) / count;
    const mid = y + h / 2 + 8;
    const bar = Math.min(18, h * 0.18);
    const xOf = (slots: number) => left + slots * unit;
    const step = steps[done];
    const shown = done === 0 ? Math.ceil(count * t) : count;

    // Bracket of the binary search while a check plays.
    let probe = -1;
    if (step?.type === "check") {
      const { windows } = replay(ranges, step.id, step.probes);
      const k = Math.floor(t * (step.probes.length + 1));
      const window = windows[k];
      if (window && window.low <= window.high) {
        probe = step.probes[k]!;
        ctx.strokeStyle = hmi.amber;
        ctx.lineWidth = 1;
        ctx.strokeRect(xOf(window.low) + 0.5, mid - bar - 10 + 0.5, (window.high - window.low + 1) * unit - 1, 2 * bar + 20);
      }
    }

    for (let i = 0; i < shown; i++) {
      const sx = xOf(i + GAP / 2);
      const sw = Math.max(1, unit * (1 - GAP));
      ctx.fillStyle = i === probe ? hmi.amber : measuring && i < done - 1 ? hmi.line : hmi.well;
      ctx.fillRect(sx, mid - bar / 2, sw, bar);
      ctx.strokeStyle = i === probe ? hmi.amberInk : hmi.line;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(sx) + 0.5, Math.round(mid - bar / 2) + 0.5, Math.max(1, Math.round(sw) - 1), Math.round(bar) - 1);
    }
    if (measuring && step?.type === "measure") {
      ctx.fillStyle = hmi.amber;
      ctx.fillRect(xOf(step.range + GAP / 2), mid - bar / 2, Math.max(1, unit * (1 - GAP) * smooth(t)), bar);
    }

    // Checked IDs: fresh ones above the scale, spoiled ones below it.
    for (let i = 1; i < Math.min(done, steps.length); i++) {
      const check = steps[i]!;
      if (check.type !== "check") continue;
      ctx.fillStyle = check.range >= 0 ? hmi.green : hmi.red;
      const px = xOf(rank[i]!);
      if (check.range >= 0) ctx.fillRect(px - 1, mid - bar / 2 - 12, 2, 8);
      else ctx.fillRect(px - 1, mid + bar / 2 + 4, 2, 8);
    }
    if (step?.type === "check") {
      const settled = t * (step.probes.length + 1) >= step.probes.length;
      const px = xOf(rank[done]!);
      ctx.fillStyle = settled ? (step.range >= 0 ? hmi.green : hmi.red) : hmi.amber;
      ctx.beginPath();
      ctx.moveTo(px, mid - bar / 2 - 4);
      ctx.lineTo(px - 6, mid - bar / 2 - 16);
      ctx.lineTo(px + 6, mid - bar / 2 - 16);
      ctx.closePath();
      ctx.fill();
    }
    const first = ranges[0]!;
    const last = ranges[count - 1]!;
    panel.text(group(first.first), left, y + h - 10, { size: 11, color: hmi.muted });
    panel.text(group(last.last), x + w - 14, y + h - 10, { size: 11, color: hmi.muted, align: "right" });
  }

  function ladder(x: number, y: number, w: number, h: number, done: number, t: number, finale: number) {
    panel.plate(x, y, w, h);
    panel.text("LADDER · TRUE IDS", x + 14, y + 22, { size: 12, color: hmi.muted });
    if (count === 0) return;
    const top = y + 34;
    const room = h - 44;
    const fit = Math.max(1, Math.floor(room / ROW));
    // The finale squeezes the rows until every merged range is on the ladder.
    const rows = Math.round(fit + (Math.max(fit, count) - fit) * finale);
    const height = Math.min(ROW * 1.4, room / Math.max(1, Math.min(rows, count)));
    const step = steps[done];
    let focus = 0;
    let probe = -1;
    if (step?.type === "check") {
      const k = Math.floor(t * (step.probes.length + 1));
      probe = step.probes[k] ?? -1;
      focus = probe >= 0 ? probe : Math.min(count - 1, Math.floor(rank[done]!));
    } else if (step?.type === "measure") focus = step.range;
    else if (done >= steps.length) focus = count - 1;
    const start = Math.round(clamp(focus - Math.floor(rows / 2), 0, Math.max(0, count - rows)) * (1 - finale));
    const labels = height >= 16;
    const digits = 19 * 6.6;
    const wideLabels = labels && w > 2 * digits + 140;
    const barLeft = x + 14 + (wideLabels ? digits + 46 : 40);
    const barRight = x + w - 14 - (wideLabels ? digits + 10 : 10);

    for (let r = 0; r < Math.min(rows, count - start); r++) {
      const i = start + r;
      const ry = top + r * height;
      const { first, last } = ranges[i]!;
      const active = i === probe || (step?.type === "measure" && step.range === i);
      const measured = measuring && i < done - 1;
      const bar = wideLabels || !labels ? Math.max(2, height * 0.42) : height - 6;
      const by = ry + (height - bar) / 2;
      ctx.fillStyle = measured ? hmi.line : hmi.well;
      ctx.fillRect(barLeft, by, barRight - barLeft, bar);
      if (active && step?.type === "measure") {
        ctx.fillStyle = hmi.amber;
        ctx.fillRect(barLeft, by, (barRight - barLeft) * smooth(t), bar);
      }
      ctx.strokeStyle = active ? hmi.amberInk : hmi.line;
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(Math.round(barLeft) + 0.5, Math.round(by) + 0.5, Math.round(barRight - barLeft) - 1, Math.max(1, Math.round(bar) - 1));
      if (!labels) continue;
      const color = active ? hmi.amberInk : hmi.muted;
      panel.text(`R${i + 1}`, x + 14, ry + height / 2, { size: 11, color, baseline: "middle" });
      if (wideLabels) {
        panel.text(group(first), barLeft - 8, ry + height / 2, { size: 11, color, align: "right", baseline: "middle" });
        panel.text(group(last), barRight + 8, ry + height / 2, { size: 11, color, baseline: "middle" });
      } else {
        panel.text(`${group(first)} to ${group(last)}`, barLeft + 6, ry + height / 2, { size: 10, color: hmi.ink, baseline: "middle" });
      }
    }

    // The ID under test, on its rung or between two rungs.
    if (step?.type === "check" && t * (step.probes.length + 1) >= step.probes.length) {
      const where = rank[done]!;
      const row = Math.floor(where) - start;
      const inside = step.range >= 0;
      if (row >= -1 && row <= rows) {
        const ry = inside ? top + row * height + height / 2 : top + (where - start) * height;
        const px = inside ? barLeft + ((where - step.range - GAP / 2) / (1 - GAP)) * (barRight - barLeft) : barLeft + (barRight - barLeft) / 2;
        ctx.strokeStyle = inside ? hmi.green : hmi.red;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, ry - height * 0.4);
        ctx.lineTo(px, ry + height * 0.4);
        ctx.stroke();
        if (labels) panel.text(`ID ${group(step.id)}`, Math.min(px + 6, barRight - 140), ry - 8, { size: 11, weight: 600, color: inside ? hmi.green : hmi.red });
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
      const done = Math.min(Math.floor(cursor), steps.length);
      const t = done < steps.length ? clamp(cursor - done) : 0;
      const finale = smooth(clamp((cursor - steps.length) / tail));
      const pad = 16;
      const wide = width > height * 1.25;
      const scaleH = Math.max(110, Math.min(150, height * 0.26));
      scale(pad, pad, width - 2 * pad, scaleH, done, t);

      const values: [string, string, string?][] = measuring
        ? [
            ["RANGES MEASURED", `${Math.max(0, done - 1)} / ${count}`],
            ["FRESH IDS", group(total[done]!)],
          ]
        : [
            ["FRESH", group(fresh[done]!), hmi.green],
            ["SPOILED", group(spoiled[done]!), hmi.red],
          ];
      const below = pad + scaleH + 10;
      if (wide) {
        const side = Math.min(300, width * 0.3);
        values.forEach(([label, value, color], i) => readout(width - pad - side, below + i * 66, side, label, value, color));
        ladder(pad, below, width - 2 * pad - side - 8, height - below - pad, done, t, finale);
      } else {
        // The second counter can hold fifteen digits, so it gets the wider plate.
        const first = (width - 2 * pad - 8) * 0.38;
        values.forEach(([label, value, color], i) =>
          readout(i === 0 ? pad : pad + first + 8, below, i === 0 ? first : width - 2 * pad - first - 8, label, value, color),
        );
        ladder(pad, below + 66, width - 2 * pad, height - below - 66 - pad, done, t, finale);
      }
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
