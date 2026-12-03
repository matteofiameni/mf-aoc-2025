import type { AnyDay } from "../engine/types.ts";
import { mark } from "./shell.ts";
import { tag, units } from "./units.ts";

/** Faceplate size and the gaps between them, in SVG units. */
const PLATE = { width: 260, height: 132 };
const GAP = { x: 72, y: 76 };

/** Renders the synoptic overview and returns the function that tears it down. */
export function homePage(app: HTMLElement, days: AnyDay[]): () => void {
  const solved = units.map((_, i): number => days.find((d) => d.number === i + 1)?.stars ?? 0);
  const stars = solved.reduce((sum, parts) => sum + parts, 0);

  app.className = "screen home-page";
  app.innerHTML = `
    <header class="bar">
      ${mark}
      <h1>Control room 2025</h1>
      <p class="edition">Advent of Code 2025</p>
      <p class="stars"><b>${stars}</b> ${stars === 1 ? "star" : "stars"}</p>
    </header>
    <main class="synoptic" aria-label="Process units"></main>
    <footer class="bar log">
      <span role="status">${stars === 24 ? "All units running. Select one to replay its run." : "Select a running unit to replay its run."}</span>
      <a class="author" href="https://matteofiameni.com" target="_blank" rel="noopener">matteofiameni.com</a>
    </footer>`;

  const holder = app.querySelector<HTMLElement>(".synoptic")!;
  let columns = 0;

  /** Lays the units out as a serpentine process line: 4 columns on wide screens, 2 on tall ones. */
  function draw() {
    const next = holder.clientWidth / Math.max(1, holder.clientHeight) < 0.9 ? 2 : 4;
    if (next === columns) return;
    columns = next;
    const rows = Math.ceil(units.length / columns);
    const width = columns * PLATE.width + (columns - 1) * GAP.x + 2 * GAP.x;
    const height = rows * PLATE.height + (rows - 1) * GAP.y + 2 * GAP.y;
    const place = (i: number) => {
      const row = Math.floor(i / columns);
      const col = row % 2 === 0 ? i % columns : columns - 1 - (i % columns);
      return { x: GAP.x + col * (PLATE.width + GAP.x), y: GAP.y + row * (PLATE.height + GAP.y), row };
    };

    // The process line runs from unit to unit; a segment is live when both ends run.
    const pipes = units.slice(1).map((_, i) => {
      const a = place(i);
      const b = place(i + 1);
      const live = solved[i]! > 0 && solved[i + 1]! > 0;
      // Drawn from unit i to unit i + 1, so the arrow shows the order of the days.
      const path =
        a.row !== b.row
          ? `M${a.x + PLATE.width / 2} ${a.y + PLATE.height}v${GAP.y - 4}`
          : b.x > a.x
            ? `M${a.x + PLATE.width} ${a.y + PLATE.height / 2}h${GAP.x - 4}`
            : `M${a.x} ${a.y + PLATE.height / 2}h${-(GAP.x - 4)}`;
      return `<path class="pipe${live ? " live" : ""}" d="${path}" marker-end="url(#flow)" />`;
    });

    const plates = units.map((name, i) => {
      const { x, y } = place(i);
      const parts = solved[i]!;
      const body = `
        <rect class="plate" x="${x}" y="${y}" width="${PLATE.width}" height="${PLATE.height}" />
        <rect class="band${parts ? " on" : ""}" x="${x}" y="${y}" width="6" height="${PLATE.height}" />
        <text class="tag" x="${x + 24}" y="${y + 36}">${tag(i)}</text>
        <text class="name" x="${x + 24}" y="${y + 74}">${name}</text>
        <text class="state" x="${x + 24}" y="${y + 110}">${parts === 2 ? "RUNNING" : parts === 1 ? "PART LOAD" : "OFF"}</text>
        ${[0, 1].map((n) => `<rect class="lamp${n < parts ? " on" : ""}" x="${x + PLATE.width - 58 + n * 22}" y="${y + 22}" width="14" height="14" />`).join("")}`;
      return parts
        ? `<a href="#day-${i + 1}" aria-label="Day ${i + 1}, ${name}, ${parts} of 2 stars"><g class="unit">${body}</g></a>`
        : `<g class="unit off" aria-label="Day ${i + 1}, ${name}, not solved">${body}</g>`;
    });

    holder.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Synoptic of 12 process units, ${stars} of 24 stars">
        <defs>
          <marker id="flow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" />
          </marker>
        </defs>
        ${pipes.join("")}
        ${plates.join("")}
      </svg>`;
  }

  const observer = new ResizeObserver(draw);
  observer.observe(holder);
  draw();
  return () => observer.disconnect();
}
