import { clamp, createPanel, hmi } from "../../engine/hmi.ts";
import type { Scene } from "../../engine/types.ts";
import { compact, legs, routes } from "./legs.ts";
import type { Step } from "./solver.ts";

/** Devices whose names are always written, however small the blocks get. */
const NAMED = new Set(["you", "svr", "dac", "fft", "out"]);

/** The rack as a block diagram in levels, with the paths counted device by device. */
export const scene: Scene<Step> = (canvas, steps) => {
  const panel = createPanel(canvas);
  const { ctx } = panel;
  const source = steps[0]?.device ?? "";

  // The wiring known from the run: every counted device lists its outputs.
  const wiring = new Map<string, string[]>();
  for (const step of steps) if (!wiring.has(step.device)) wiring.set(step.device, step.outputs);
  const names: string[] = [];
  const ids = new Map<string, number>();
  const visit = (name: string) => {
    if (ids.has(name)) return;
    ids.set(name, names.length);
    names.push(name);
  };
  if (steps.length > 0) visit(source);
  for (let i = 0; i < names.length; i++) for (const next of wiring.get(names[i]!) ?? []) visit(next);
  const outputs = names.map((name) => (wiring.get(name) ?? []).map((next) => ids.get(next)!));

  // Level of a device: the longest path to it from the source, in topological order (Kahn).
  const inputs = names.map(() => 0);
  for (const list of outputs) for (const next of list) inputs[next]!++;
  const level = names.map(() => 0);
  const queue = names.length > 0 ? [0] : [];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head]!;
    for (const next of outputs[node]!) {
      level[next] = Math.max(level[next]!, level[node]! + 1);
      if (--inputs[next]! === 0) queue.push(next);
    }
  }
  const depth = Math.max(1, ...level);
  const columns: number[][] = Array.from({ length: depth + 1 }, () => []);
  for (const node of queue) columns[level[node]!]!.push(node);
  // Within a level, devices follow the mean position of their inputs, which uncrosses most links.
  const across = names.map(() => 0.5);
  const fed = names.map(() => [0, 0]);
  for (const column of columns) {
    const mean = (node: number) => (fed[node]![1]! > 0 ? fed[node]![0]! / fed[node]![1]! : 0.5);
    column.sort((a, b) => mean(a) - mean(b));
    column.forEach((node, rank) => {
      across[node] = (rank + 0.5) / column.length;
      for (const next of outputs[node]!) {
        fed[next]![0]! += across[node]!;
        fed[next]![1]!++;
      }
    });
  }
  const widest = Math.max(1, ...columns.map((column) => column.length));

  const found = legs(steps);
  const grouped = routes(found);
  const legOf = steps.map(() => 0);
  found.forEach((leg, i) => legOf.fill(i, leg.start, leg.end));
  const routeOf = found.map(() => 0);
  grouped.forEach((members, r) => members.forEach((leg) => (routeOf[leg] = r)));
  const at = steps.map((step) => ids.get(step.device)!);
  // The devices and links of a leg that lie on a path from its source to its target.
  const tracks = found.map((leg) => {
    const reaches = new Set<number>();
    for (let i = leg.end - 1; i >= leg.start; i--) {
      const node = at[i]!;
      if (steps[i]!.device === leg.to || outputs[node]!.some((next) => reaches.has(next))) reaches.add(node);
    }
    if (leg.result === 0n) reaches.clear();
    const links: number[] = [];
    for (const node of reaches) for (const next of outputs[node]!) if (reaches.has(next)) links.push(node, next);
    return { nodes: [...reaches], links };
  });
  const product = (r: number) => grouped[r]!.reduce((value, leg) => value * found[leg]!.result, 1n);
  const best = Math.max(0, grouped.findLastIndex((_, r) => product(r) > 0n));
  const tail = Math.max(20, Math.ceil(steps.length * 0.15));

  // Positions depend only on the size of the diagram, so they are kept until it changes.
  let laid = { key: "", x: new Float32Array(0), y: new Float32Array(0), flow: 0, cross: 0, wide: true };
  function layout(gx: number, gy: number, gw: number, gh: number, wide: boolean) {
    const key = `${gx} ${gy} ${gw} ${gh} ${wide}`;
    if (laid.key === key) return laid;
    const along = wide ? gw : gh;
    const side = wide ? gh : gw;
    // Blocks are wider than tall, whichever way the signal flows.
    const flow = clamp((along / (depth + 1)) * 0.5, 3, wide ? 72 : 26);
    const cross = clamp((side / widest) * 0.6, 3, wide ? 28 : 56);
    const x = new Float32Array(names.length);
    const y = new Float32Array(names.length);
    names.forEach((_, node) => {
      const a = flow / 2 + (level[node]! / depth) * (along - flow);
      const b = across[node]! * side;
      x[node] = wide ? gx + a : gx + b;
      y[node] = wide ? gy + b : gy + a;
    });
    laid = { key, x, y, flow, cross, wide };
    return laid;
  }

  function links(view: typeof laid, pairs: Iterable<[number, number]>, color: string, width: number, reach = 1) {
    const { x, y, flow, wide } = view;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [from, to] of pairs) {
      const x0 = x[from]! + (wide ? flow / 2 : 0);
      const y0 = y[from]! + (wide ? 0 : flow / 2);
      const x1 = x[to]! - (wide ? flow / 2 : 0);
      const y1 = y[to]! - (wide ? 0 : flow / 2);
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + (x1 - x0) * reach, y0 + (y1 - y0) * reach);
    }
    ctx.stroke();
  }

  function* pairsOf(list: number[]): Generator<[number, number]> {
    for (let i = 0; i < list.length; i += 2) yield [list[i]!, list[i + 1]!];
  }

  function* outgoing(nodes: Iterable<number>): Generator<[number, number]> {
    for (const node of nodes) for (const next of outputs[node]!) yield [node, next];
  }

  function block(view: typeof laid, node: number, fill: string, stroke: string, strokeWidth = 1) {
    const w = view.wide ? view.flow : view.cross;
    const h = view.wide ? view.cross : view.flow;
    const left = view.x[node]! - w / 2;
    const top = view.y[node]! - h / 2;
    ctx.fillStyle = fill;
    ctx.fillRect(left, top, w, h);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.strokeRect(left, top, w, h);
  }

  function label(view: typeof laid, node: number, text: string, color: string, inside: boolean) {
    const w = view.wide ? view.flow : view.cross;
    const h = view.wide ? view.cross : view.flow;
    if (inside) panel.text(text, view.x[node]!, view.y[node]! + 0.5, { size: 10, color, align: "center", baseline: "middle" });
    else panel.text(text, view.x[node]! + w / 2 + 3, view.y[node]! - h / 2 - 2, { size: 10, color, baseline: "bottom" });
  }

  function readout(x: number, y: number, w: number, h: number, title: string, value: string, color: string = hmi.ink) {
    panel.plate(x, y, w, h);
    panel.text(title, x + 10, y + 18, { size: 11, color: hmi.muted });
    panel.text(value, x + w - 10, y + h - 12, { size: h > 52 ? 20 : 16, weight: 600, color, align: "right" });
  }

  return {
    tail,

    frame(cursor) {
      panel.clear();
      const { width, height } = panel;
      if (steps.length === 0) return;
      const done = Math.min(Math.floor(cursor), steps.length);
      const finale = cursor >= steps.length;
      const live = Math.min(done, steps.length - 1);
      const leg = legOf[live]!;
      const route = finale ? best : routeOf[leg]!;
      const t = finale ? 1 : clamp(cursor - done);
      const pad = 16;
      const wide = width > height * 1.25;

      // Readouts: the device being counted, the legs of the route and their product.
      const members = grouped[route]!;
      const plates: [string, string, string][] = [];
      const moving = steps[live]!;
      plates.push(["DEVICE " + moving.device.toUpperCase(), finale ? "—" : compact(moving.paths), finale ? hmi.muted : hmi.amberInk]);
      for (const member of members) {
        const item = found[member]!;
        const over = finale || done >= item.end;
        const running = !over && done >= item.start;
        plates.push([
          item.name.toUpperCase(),
          over ? compact(item.result) : running ? "counting" : "waiting",
          over ? (item.result === 0n ? hmi.red : hmi.green) : running ? hmi.amberInk : hmi.muted,
        ]);
      }
      const routeOver = finale || done >= found[members.at(-1)!]!.end;
      const partial = members.filter((member) => finale || done >= found[member]!.end).reduce((value, member) => value * found[member]!.result, 1n);
      plates.push([members.length > 1 ? "PATHS · PRODUCT" : "PATHS", routeOver ? compact(product(route)) : members.some((m) => done >= found[m]!.end) ? `${compact(partial)} × …` : "—", routeOver ? hmi.ink : hmi.muted]);
      const perRow = Math.max(1, Math.min(plates.length, Math.floor((width - 2 * pad + 8) / 150)));
      const rows = Math.ceil(plates.length / perRow);
      const plateH = rows > 1 ? 50 : 58;
      plates.forEach(([title, value, color], i) => {
        const row = Math.floor(i / perRow);
        const inRow = Math.min(perRow, plates.length - row * perRow);
        const w = (width - 2 * pad - (inRow - 1) * 8) / inRow;
        readout(pad + (i % perRow) * (w + 8), pad + row * (plateH + 8), w, plateH, title, value, color);
      });

      const top = pad + rows * (plateH + 8);
      panel.plate(pad, top, width - 2 * pad, height - top - pad);
      panel.text(`SIGNAL FLOW · LEVEL = LONGEST PATH FROM ${source.toUpperCase()}`, pad + 12, top + 20, { size: 11, color: hmi.muted });
      const view = layout(pad + 14, top + 34, width - 2 * pad - 28, height - top - pad - 48, wide);
      const roomy = view.cross >= 16 && (view.wide ? view.flow : view.cross) >= 34;

      links(view, outgoing(names.keys()), hmi.faint, 0.75);
      for (let node = 0; node < names.length; node++) block(view, node, hmi.panel, hmi.line);

      const routed = new Set<number>();
      // Legs already over in this route light their paths, so the route builds up leg by leg.
      for (const member of members) {
        const item = found[member]!;
        if (!finale && (done < item.end || member === leg)) continue;
        links(view, pairsOf(tracks[member]!.links), hmi.green, 1.5);
        for (const node of tracks[member]!.nodes) {
          block(view, node, hmi.green, hmi.green);
          routed.add(node);
        }
        const target = ids.get(item.to);
        if (item.result === 0n && target !== undefined) block(view, target, hmi.panel, hmi.red, 2);
      }

      const values = new Map<number, bigint>();
      if (!finale) {
        const item = found[leg]!;
        const seen: number[] = [];
        for (let i = item.start; i < done; i++) seen.push(at[i]!);
        links(view, outgoing(seen), hmi.ink, 1);
        for (let i = item.start; i < done; i++) {
          block(view, at[i]!, hmi.ink, hmi.ink);
          values.set(at[i]!, steps[i]!.paths);
        }
        // The device being counted passes its paths on to its outputs.
        if (done < steps.length) {
          links(view, outgoing([at[done]!]), hmi.amber, 2, t);
          block(view, at[done]!, hmi.amber, hmi.amberInk, 2);
          values.set(at[done]!, steps[done]!.paths);
        }
        const target = ids.get(item.to);
        if (target !== undefined) block(view, target, "transparent", hmi.amberInk, 2);
      }

      for (let node = 0; node < names.length; node++) {
        const name = names[node]!;
        const value = values.get(node);
        if (roomy) {
          const lit = value !== undefined;
          const counting = !finale && node === at[done];
          const dark = lit || routed.has(node);
          label(view, node, lit ? compact(value) : name, counting ? hmi.ink : dark ? hmi.panel : hmi.muted, true);
          if (lit) label(view, node, name, NAMED.has(name) ? hmi.ink : hmi.muted, false);
        } else if (NAMED.has(name)) {
          label(view, node, name, hmi.ink, false);
        }
      }
      if (!roomy && !finale && done < steps.length) {
        // Blocks too small for text: the device being counted gets a tag on a plate of its own.
        const node = at[done]!;
        const text = `${names[node]} ${compact(steps[done]!.paths)}`;
        const w = view.wide ? view.flow : view.cross;
        const h = view.wide ? view.cross : view.flow;
        const tagW = text.length * 6.2 + 8;
        const tagX = Math.min(view.x[node]! + w / 2 + 1, width - pad - 4 - tagW);
        const tagY = view.y[node]! - h / 2 - 17;
        panel.plate(tagX, tagY, tagW, 15, hmi.panel, hmi.amberInk);
        panel.text(text, tagX + 4, tagY + 11, { size: 10, color: hmi.amberInk });
      }
    },

    resize(width, height) {
      panel.resize(width, height);
    },

    dispose() {},
  };
};
