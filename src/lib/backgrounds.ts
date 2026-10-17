export type PatternId =
  | "none"
  | "dots"
  | "grid"
  | "stripes"
  | "diagonal"
  | "checks"
  | "waves"
  | "confetti"
  | "bubbles";

export type BackgroundMode = "theme" | "color" | "gradient" | "pattern";

export type BackgroundSettings = {
  mode: BackgroundMode;
  color: string; // base color (hex)
  color2: string; // secondary color for gradients / pattern ink
  pattern: PatternId;
  scale: number; // pattern size in px
  opacity: number; // 0..1 pattern ink opacity
};

export const defaultBackground: BackgroundSettings = {
  mode: "theme",
  color: "#faf6ee",
  color2: "#d5a15e",
  pattern: "dots",
  scale: 28,
  opacity: 0.35,
};

export const PATTERNS: { id: PatternId; name: string }[] = [
  { id: "none", name: "Plain" },
  { id: "dots", name: "Polka dots" },
  { id: "grid", name: "Grid" },
  { id: "stripes", name: "Stripes" },
  { id: "diagonal", name: "Diagonal" },
  { id: "checks", name: "Checkers" },
  { id: "waves", name: "Waves" },
  { id: "confetti", name: "Confetti" },
  { id: "bubbles", name: "Bubbles" },
];

export const COLOR_SWATCHES = [
  "#faf6ee",
  "#fff2ea",
  "#eef6ff",
  "#f2f5ec",
  "#f5f0fa",
  "#fdf2f8",
  "#ecfeff",
  "#fffbeb",
  "#1f2126",
  "#141416",
];

export const INK_SWATCHES = [
  "#d5a15e",
  "#eb7a4f",
  "#5a9fd4",
  "#7fa663",
  "#8f6ec4",
  "#e05a8a",
  "#2bb3b3",
  "#f2b705",
  "#e2c88f",
  "#94a3b8",
];

function safeHex(hex: string, fallback: string): string {
  return /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex) ? hex : fallback;
}

function hexToRgba(hex: string, alpha: number): string {
  const h = safeHex(hex, "#000000").replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((x) => x + x)
          .join("")
      : h;
  const n = parseInt(full || "000000", 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function svgUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Returns inline CSS properties describing the chosen board background. */
export function backgroundStyle(bg: BackgroundSettings): React.CSSProperties {
  if (bg.mode === "theme") return {};
  const color = safeHex(bg.color, defaultBackground.color);
  const color2 = safeHex(bg.color2, defaultBackground.color2);
  if (bg.mode === "color") return { backgroundColor: color };
  if (bg.mode === "gradient") {
    return {
      backgroundColor: color,
      backgroundImage: `linear-gradient(140deg, ${color} 0%, ${color2} 100%)`,
    };
  }

  const scale = Number.isFinite(bg.scale) ? bg.scale : defaultBackground.scale;
  const opacity = Number.isFinite(bg.opacity) ? bg.opacity : defaultBackground.opacity;
  const s = Math.max(8, Math.min(120, scale));
  const ink = hexToRgba(color2, Math.max(0, Math.min(1, opacity)));
  const base: React.CSSProperties = { backgroundColor: color };

  switch (bg.pattern) {
    case "none":
      return base;
    case "dots":
      return {
        ...base,
        backgroundImage: `radial-gradient(${ink} ${Math.max(1.5, s * 0.09)}px, transparent ${Math.max(1.5, s * 0.09)}px)`,
        backgroundSize: `${s}px ${s}px`,
      };
    case "grid":
      return {
        ...base,
        backgroundImage: `linear-gradient(${ink} 1px, transparent 1px), linear-gradient(90deg, ${ink} 1px, transparent 1px)`,
        backgroundSize: `${s}px ${s}px`,
      };
    case "stripes":
      return {
        ...base,
        backgroundImage: `repeating-linear-gradient(0deg, ${ink} 0 ${s / 4}px, transparent ${s / 4}px ${s}px)`,
      };
    case "diagonal":
      return {
        ...base,
        backgroundImage: `repeating-linear-gradient(45deg, ${ink} 0 ${s / 6}px, transparent ${s / 6}px ${s / 2}px)`,
      };
    case "checks":
      return {
        ...base,
        backgroundImage: `linear-gradient(45deg, ${ink} 25%, transparent 25%, transparent 75%, ${ink} 75%), linear-gradient(45deg, ${ink} 25%, transparent 25%, transparent 75%, ${ink} 75%)`,
        backgroundSize: `${s}px ${s}px`,
        backgroundPosition: `0 0, ${s / 2}px ${s / 2}px`,
      };
    case "waves":
      return {
        ...base,
        backgroundImage: svgUrl(
          `<svg xmlns='http://www.w3.org/2000/svg' width='${s * 2}' height='${s}' viewBox='0 0 ${s * 2} ${s}'><path d='M0 ${s * 0.6} q ${s * 0.5} -${s * 0.5} ${s} 0 t ${s} 0' fill='none' stroke='${ink}' stroke-width='${Math.max(1.5, s * 0.07)}'/></svg>`,
        ),
        backgroundSize: `${s * 2}px ${s}px`,
      };
    case "confetti":
      return {
        ...base,
        backgroundImage: svgUrl(
          `<svg xmlns='http://www.w3.org/2000/svg' width='${s * 2}' height='${s * 2}' viewBox='0 0 ${s * 2} ${s * 2}'><g fill='${ink}'><rect x='${s * 0.2}' y='${s * 0.3}' width='${s * 0.3}' height='${s * 0.1}' rx='${s * 0.05}' transform='rotate(24 ${s * 0.3} ${s * 0.3})'/><rect x='${s * 1.2}' y='${s * 0.9}' width='${s * 0.3}' height='${s * 0.1}' rx='${s * 0.05}' transform='rotate(-38 ${s * 1.3} ${s})'/><circle cx='${s * 1.5}' cy='${s * 0.3}' r='${s * 0.07}'/><circle cx='${s * 0.6}' cy='${s * 1.5}' r='${s * 0.07}'/></g></svg>`,
        ),
        backgroundSize: `${s * 2}px ${s * 2}px`,
      };
    case "bubbles":
      return {
        ...base,
        backgroundImage: svgUrl(
          `<svg xmlns='http://www.w3.org/2000/svg' width='${s * 2}' height='${s * 2}' viewBox='0 0 ${s * 2} ${s * 2}'><g fill='none' stroke='${ink}' stroke-width='${Math.max(1, s * 0.05)}'><circle cx='${s * 0.5}' cy='${s * 0.5}' r='${s * 0.32}'/><circle cx='${s * 1.5}' cy='${s * 1.4}' r='${s * 0.45}'/><circle cx='${s * 1.6}' cy='${s * 0.4}' r='${s * 0.16}'/></g></svg>`,
        ),
        backgroundSize: `${s * 2}px ${s * 2}px`,
      };
    default:
      return base;
  }
}
