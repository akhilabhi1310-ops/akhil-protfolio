export type ThemeId = "cream" | "sky" | "sage" | "lavender" | "charcoal" | "sunset";

export const THEMES: { id: ThemeId; name: string; swatches: string[]; preview: string }[] = [
  {
    id: "cream",
    name: "Warm Cream",
    swatches: ["#faf6ee", "#f2e6cf", "#d5a15e", "#3c3630"],
    preview: "Default calm neutral",
  },
  {
    id: "sky",
    name: "Soft Sky",
    swatches: ["#eef6ff", "#c9e0f7", "#5a9fd4", "#1e3a5f"],
    preview: "Cool and airy",
  },
  {
    id: "sage",
    name: "Fresh Sage",
    swatches: ["#f2f5ec", "#d5e2c1", "#7fa663", "#2f3d2b"],
    preview: "Grounded and natural",
  },
  {
    id: "lavender",
    name: "Gentle Lavender",
    swatches: ["#f5f0fa", "#e0d0f0", "#8f6ec4", "#2f2340"],
    preview: "Soothing and soft",
  },
  {
    id: "sunset",
    name: "Sunset Peach",
    swatches: ["#fff2ea", "#ffd7bd", "#eb7a4f", "#3d1f14"],
    preview: "Warm and cheerful",
  },
  {
    id: "charcoal",
    name: "Charcoal Night",
    swatches: ["#141416", "#1f2126", "#e2c88f", "#f5f1e6"],
    preview: "Low-glare dark mode",
  },
];
