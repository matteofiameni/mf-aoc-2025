/**
 * Palette of the control panel, after ISA-101: grey for everything normal, color only for
 * what needs attention. Amber marks the live value, red an alarm, green a confirmed state.
 */
export const hmi = {
  screen: "#c9cccd",
  panel: "#dfe1e2",
  well: "#d4d7d8",
  ink: "#1e272c",
  muted: "#4b5458",
  line: "#8a9094",
  faint: "#b2b7ba",
  amber: "#c9822e",
  amberInk: "#7d4a12",
  red: "#b3412b",
  green: "#4a5d3a",
  blue: "#2f5f8a",
};

export type Text = { size?: number; weight?: 400 | 600; color?: string; align?: CanvasTextAlign; baseline?: CanvasTextBaseline; font?: "mono" | "sans" };

/** A 2D canvas sized to its box and to the screen's pixel ratio; drawing uses CSS pixels. */
export function createPanel(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const state = { width: 1, height: 1 };
  return {
    ctx,
    get width() {
      return state.width;
    },
    get height() {
      return state.height;
    },
    resize(width: number, height: number) {
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      state.width = width;
      state.height = height;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    clear(color: string = hmi.well) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, state.width, state.height);
    },
    text(value: string, x: number, y: number, { size = 14, weight = 400, color = hmi.ink, align = "left", baseline = "alphabetic", font = "mono" }: Text = {}) {
      ctx.font = `${weight} ${size}px ${font === "mono" ? '"Plex Mono", monospace' : '"Plex Sans", sans-serif'}`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillText(value, x, y);
    },
    /** A faceplate: a flat panel with a hairline border, as HMI displays draw equipment. */
    plate(x: number, y: number, w: number, h: number, fill: string = hmi.panel, stroke: string = hmi.line) {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
    },
  };
}

export type Panel = ReturnType<typeof createPanel>;

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const smooth = (value: number) => value * value * (3 - 2 * value);
/** Thousands separated by thin spaces, so long counters stay readable. */
export const group = (value: number | bigint | string) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
