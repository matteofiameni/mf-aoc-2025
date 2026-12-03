import { clamp, createPanel, group, hmi } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import type { Step } from "./solver.ts";

/** Share of a step spent pressing buttons; the rest holds the result. */
const PRESSING = 0.8;

/** A faceplate per machine whose buttons replay the presses found, and a bar per machine. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  const tail = Math.max(8, Math.ceil(steps.length * 0.1));
  const before = [0];
  for (const step of steps) before.push(before.at(-1)! + step.total);
  const most = Math.max(1, ...steps.map((step) => step.total));

  /** Fits monospace text to a width: Plex Mono advances about 0.6 em per character. */
  const fit = (text: string, width: number, largest: number) => Math.max(8, Math.min(largest, width / (0.62 * Math.max(1, text.length))));

  function readout(x: number, y: number, w: number, label: string, value: string, color: string = hmi.ink) {
    panel.plate(x, y, w, 58);
    panel.text(label, x + 12, y + 20, { size: 11, color: hmi.muted });
    panel.text(value, x + w - 12, y + 46, { size: fit(value, w - 24, 22), weight: 600, align: "right", color });
  }

  function machine(x: number, y: number, w: number, h: number, step: Step, pressed: number, finale: number) {
    const { lights, buttons, joltage } = step.setup;
    const joltageMode = step.goal === "joltage";
    panel.plate(x, y, w, h);
    panel.text(`MACHINE ${step.machine + 1} / ${steps.length} · ${joltageMode ? "JOLTAGE" : "LIGHTS"}`, x + 14, y + 22, { size: 12, color: hmi.muted });

    // The presses in button order; the first `pressed` of them have been applied.
    const order: number[] = [];
    step.counts.forEach((times, button) => {
      for (let k = 0; k < times; k++) order.push(button);
    });
    const done = Math.min(Math.floor(pressed), order.length);
    const active = pressed < order.length ? order[Math.floor(pressed)] : undefined;
    const counter = lights.map(() => 0);
    const presses = buttons.map(() => 0);
    for (let k = 0; k < done; k++) {
      presses[order[k]!]!++;
      for (const light of buttons[order[k]!]!) counter[light]!++;
    }
    const complete = done === order.length;

    const inner = { x: x + 16, w: w - 32 };
    const slot = inner.w / lights.length;
    const lx = (light: number) => inner.x + slot * (light + 0.5);

    // Buttons, in one row or two when they are many.
    const rows = buttons.length * 64 > inner.w ? 2 : 1;
    const perRow = Math.ceil(buttons.length / rows);
    const gap = 8;
    const bw = Math.min(120, (inner.w - gap * (perRow - 1)) / perRow);
    const bh = 44;
    const rowsWidth = perRow * bw + (perRow - 1) * gap;
    const by0 = y + h - 16 - rows * bh - (rows - 1) * gap;
    const bx = (button: number) => inner.x + (inner.w - rowsWidth) / 2 + (button % perRow) * (bw + gap);
    const by = (button: number) => by0 + Math.floor(button / perRow) * (bh + gap);

    // Indicators: lamps for the lights, bars up to the target for the joltage.
    const indTop = y + 40;
    const indBottom = joltageMode ? Math.max(indTop + 60, Math.min(by0 - 60, indTop + (by0 - indTop) * 0.62)) : indTop + 62;
    const radius = Math.max(6, Math.min(22, slot * 0.3));
    const highest = Math.max(1, ...joltage);
    const anchor = joltageMode ? indBottom + 22 : indTop + 2 * radius + 24;

    ctx.lineWidth = 1;
    buttons.forEach((wires, button) => {
      ctx.strokeStyle = button === active ? hmi.amber : hmi.faint;
      ctx.lineWidth = button === active ? 2 : 1;
      ctx.beginPath();
      for (const light of wires) {
        ctx.moveTo(bx(button) + bw / 2, by(button));
        ctx.lineTo(lx(light), anchor);
      }
      ctx.stroke();
    });
    ctx.lineWidth = 1;

    lights.forEach((target, light) => {
      const cx = lx(light);
      if (joltageMode) {
        const barW = Math.max(6, Math.min(28, slot * 0.45));
        const level = (value: number) => indBottom - (value / highest) * (indBottom - indTop - 10);
        const reached = counter[light] === joltage[light];
        ctx.strokeStyle = hmi.line;
        ctx.strokeRect(Math.round(cx - barW / 2) + 0.5, Math.round(indTop + 10) + 0.5, Math.round(barW), Math.round(indBottom - indTop - 10));
        ctx.fillStyle = reached && (complete || finale > 0) ? hmi.green : hmi.amber;
        ctx.fillRect(cx - barW / 2 + 1, level(counter[light]!), barW - 2, indBottom - level(counter[light]!));
        ctx.strokeStyle = hmi.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - barW / 2 - 4, level(joltage[light]!));
        ctx.lineTo(cx + barW / 2 + 4, level(joltage[light]!));
        ctx.stroke();
        ctx.lineWidth = 1;
        const label = `${counter[light]}/${joltage[light]}`;
        panel.text(label, cx, indBottom + 14, { size: fit(label, slot - 4, 12), color: hmi.muted, align: "center" });
      } else {
        const on = counter[light]! % 2 === 1;
        const cy = indTop + radius + 4;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        if (on) {
          ctx.fillStyle = complete && on === target ? hmi.green : hmi.amber;
          ctx.fill();
        }
        ctx.strokeStyle = hmi.ink;
        ctx.stroke();
        // The wanted state under each lamp: a filled mark for on, an outline for off.
        const mark = Math.max(4, radius * 0.5);
        const my = cy + radius + 8;
        if (target) {
          ctx.fillStyle = hmi.ink;
          ctx.fillRect(cx - mark / 2, my, mark, mark);
        } else {
          ctx.strokeStyle = hmi.muted;
          ctx.strokeRect(Math.round(cx - mark / 2) + 0.5, Math.round(my) + 0.5, Math.round(mark) - 1, Math.round(mark) - 1);
        }
      }
    });

    buttons.forEach((wires, button) => {
      const isActive = button === active;
      const used = step.counts[button]! > 0;
      panel.plate(bx(button), by(button), bw, bh, isActive ? hmi.amber : hmi.panel, used ? hmi.ink : hmi.line);
      const label = `(${wires.join(",")})`;
      panel.text(label, bx(button) + bw / 2, by(button) + 17, { size: fit(label, bw - 8, 12), color: used ? hmi.ink : hmi.muted, align: "center" });
      const count = `${presses[button]}/${step.counts[button]}`;
      panel.text(count, bx(button) + bw / 2, by(button) + 35, { size: fit(count, bw - 8, 12), weight: 600, color: used ? hmi.ink : hmi.line, align: "center" });
    });
  }

  function bars(x: number, y: number, w: number, h: number, current: number, finale: number) {
    panel.plate(x, y, w, h);
    panel.text("PRESSES PER MACHINE", x + 14, y + 22, { size: 12, color: hmi.muted });
    const left = x + 14;
    const bottom = y + h - 12;
    const top = y + 34;
    if (bottom - top < 12 || steps.length === 0) return;
    const cell = (w - 28) / steps.length;
    ctx.strokeStyle = hmi.faint;
    ctx.beginPath();
    ctx.moveTo(left, bottom + 0.5);
    ctx.lineTo(left + cell * steps.length, bottom + 0.5);
    ctx.stroke();
    // Machines not yet set stay on the baseline, so the chart does not give their presses away.
    for (let i = 0; i < Math.min(current + 1, steps.length); i++) {
      const height = (steps[i]!.total / most) * (bottom - top);
      ctx.fillStyle = finale > 0 ? hmi.green : i === current ? hmi.amber : hmi.ink;
      ctx.fillRect(left + i * cell + (cell > 4 ? 1 : 0), bottom - height, Math.max(1, cell - (cell > 4 ? 2 : 0)), height);
    }
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      if (steps.length === 0) return;
      const done = Math.min(Math.floor(cursor), steps.length);
      const finale = clamp((cursor - steps.length) / tail);
      const current = Math.min(done, steps.length - 1);
      const step = steps[current]!;
      const pressed = done < steps.length ? clamp((cursor - done) / PRESSING) * step.total : step.total;

      const wide = width > height * 1.25;
      const pad = 20;
      const side = wide ? Math.min(360, width * 0.34) : width - 2 * pad;
      const plateW = wide ? width - side - 3 * pad : width - 2 * pad;
      const plateH = wide ? height - 2 * pad : Math.max(220, height * 0.56);
      machine(pad, pad, plateW, plateH, step, pressed, finale);

      const sx = wide ? 2 * pad + plateW : pad;
      let sy = wide ? pad : 2 * pad + plateH - 8;
      const half = (side - 8) / 2;
      const applied = Math.min(step.total, Math.floor(pressed));
      readout(sx, sy, side, "TOTAL PRESSES", group(before[current]! + applied), finale > 0 ? hmi.green : hmi.ink);
      sy += 66;
      readout(sx, sy, half, "THIS MACHINE", `${applied} / ${step.total}`);
      readout(sx + half + 8, sy, half, "MACHINE", `${step.machine + 1} / ${steps.length}`);
      sy += 66;
      bars(sx, sy, side, height - sy - pad, done < steps.length ? done : steps.length, finale);
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
