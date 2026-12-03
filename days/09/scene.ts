import { clamp, createPanel, group, hmi } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import { area, type Step } from "./solver.ts";

/** The loop of red tiles in plan, the best rectangle so far, and a trend of its area. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  const tiles = steps[0]?.tiles ?? [];
  const tail = Math.max(12, Math.ceil(steps.length * 0.12));
  const final = steps.at(-1);
  const most = Math.max(1, final?.area ?? 0);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of tiles) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);

  function readout(x: number, y: number, w: number, label: string, value: string, color: string = hmi.ink) {
    panel.plate(x, y, w, 58);
    panel.text(label, x + 12, y + 20, { size: 11, color: hmi.muted });
    // Monospace digits are about 0.6 em wide: long values shrink to fit the plate.
    const size = Math.min(22, (w - 24) / (0.62 * value.length));
    panel.text(value, x + w - 12, y + 46, { size, weight: 600, align: "right", color });
  }

  function plan(x: number, y: number, w: number, h: number, done: number, moving: Step | undefined, t: number, finale: number) {
    panel.plate(x, y, w, h);
    panel.text("PLAN · RED TILES", x + 14, y + 22, { size: 12, color: hmi.muted });
    const inner = { x: x + 16, y: y + 34, w: w - 32, h: h - 50 };
    const scale = Math.min(inner.w / spanX, inner.h / spanY);
    const ox = inner.x + (inner.w - spanX * scale) / 2;
    const oy = inner.y + (inner.h - spanY * scale) / 2;
    const px = (tile: number) => ox + (tiles[tile]![0] - minX) * scale;
    const py = (tile: number) => oy + (tiles[tile]![1] - minY) * scale;

    if (tiles.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(px(0), py(0));
    for (let i = 1; i < tiles.length; i++) ctx.lineTo(px(i), py(i));
    ctx.closePath();
    ctx.fillStyle = hmi.screen;
    ctx.fill();
    ctx.strokeStyle = hmi.line;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Rectangles cover their corner tiles, so they reach to the far edge of each corner.
    const rect = (a: number, b: number, stroke: string, width: number, fill?: string) => {
      const x1 = Math.min(px(a), px(b));
      const y1 = Math.min(py(a), py(b));
      const rw = Math.abs(px(a) - px(b)) + Math.max(1, scale);
      const rh = Math.abs(py(a) - py(b)) + Math.max(1, scale);
      if (fill) {
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = fill;
        ctx.fillRect(x1, y1, rw, rh);
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.strokeRect(x1, y1, rw, rh);
    };

    const best = finale > 0 ? final?.best : steps[done - 1]?.best;
    if (best) rect(best[0], best[1], finale > 0 ? hmi.green : hmi.amber, finale > 0 ? 3 : 2, finale > 0 ? hmi.green : hmi.amber);
    if (moving) {
      // A rectangle that beat the best but left the loop flashes red early in the step.
      if (moving.rejected !== null && t < 0.6) rect(moving.tile, moving.rejected, hmi.red, 2);
      const previous = steps[done - 1]?.area ?? 0;
      if (moving.best && moving.area > previous && t > 0.4) {
        ctx.setLineDash([6, 4]);
        rect(moving.best[0], moving.best[1], hmi.amberInk, 2);
        ctx.setLineDash([]);
      }
    }

    const size = tiles.length > 300 ? 2 : 4;
    ctx.fillStyle = hmi.ink;
    for (let i = 0; i < tiles.length; i++) ctx.fillRect(px(i) - size / 2, py(i) - size / 2, size, size);
    if (moving) {
      const cx = px(moving.tile);
      const cy = py(moving.tile);
      ctx.strokeStyle = hmi.amber;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(inner.x, cy);
      ctx.lineTo(inner.x + inner.w, cy);
      ctx.moveTo(cx, inner.y);
      ctx.lineTo(cx, inner.y + inner.h);
      ctx.stroke();
      ctx.fillStyle = hmi.amber;
      ctx.fillRect(cx - 4, cy - 4, 8, 8);
    }
    ctx.lineWidth = 1;
  }

  function trend(x: number, y: number, w: number, h: number, done: number) {
    panel.plate(x, y, w, h);
    panel.text("TREND · BEST AREA", x + 14, y + 22, { size: 12, color: hmi.muted });
    const left = x + 14;
    const right = x + w - 14;
    const top = y + 34;
    const bottom = y + h - 16;
    if (bottom - top < 20) return;
    ctx.strokeStyle = hmi.faint;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    ctx.moveTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.stroke();
    // One point per pixel column, so the cost follows the width and not the run.
    const columns = Math.max(1, Math.floor(right - left));
    const reached = (done / Math.max(1, steps.length)) * columns;
    const yOf = (value: number) => bottom - (value / most) * (bottom - top);
    ctx.strokeStyle = hmi.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(left, yOf(0));
    for (let c = 1; c <= reached; c++) {
      const i = Math.min(steps.length, Math.round((c / columns) * steps.length));
      ctx.lineTo(left + c, yOf(i === 0 ? 0 : steps[i - 1]!.area));
    }
    const now = done === 0 ? 0 : steps[done - 1]!.area;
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
      const planH = wide ? height - 2 * pad : Math.max(160, Math.min(planW * (spanY / spanX) + 50, height * 0.55));
      plan(pad, pad, planW, planH, done, moving, t, finale);

      const sx = wide ? 2 * pad + planW : pad;
      let sy = wide ? pad : 2 * pad + planH - 8;
      const half = (side - 8) / 2;
      const current = done === 0 ? undefined : steps[done - 1];
      const best = finale > 0 ? final : current;
      readout(sx, sy, side, "BEST AREA", group(best?.area ?? 0), finale > 0 ? hmi.green : hmi.ink);
      sy += 66;
      const pair = best?.best;
      const sizeText = pair ? `${group(Math.abs(tiles[pair[0]]![0] - tiles[pair[1]]![0]) + 1)} × ${group(Math.abs(tiles[pair[0]]![1] - tiles[pair[1]]![1]) + 1)}` : "-";
      // Counts the corners already tried, like the step counter and the report.
      readout(sx, sy, half, "CORNERS DONE", `${done} / ${steps.length}`);
      readout(sx + half + 8, sy, half, "W × H", sizeText);
      sy += 66;
      if (moving?.rejected != null && t < 0.6) {
        panel.text(`LEAVES THE LOOP · ${group(area(tiles[moving.tile]!, tiles[moving.rejected]!))}`, sx + 4, sy + 10, { size: 11, weight: 600, color: hmi.red });
      }
      sy += 20;
      trend(sx, sy, side, height - sy - pad, done);
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
