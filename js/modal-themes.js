/**
 * One visual theme per element category.
 * Theme ids drive SVG texture / glow / particle layers in CSS.
 */
const THEME_BY_CATEGORY = {
  "alkali-metal": "flame-core",
  "alkaline-earth": "crystal-vein",
  "transition-metal": "forge-grain",
  "post-transition": "liquid-mirror",
  metalloid: "prism-lattice",
  nonmetal: "life-leaf",
  halogen: "etch-fog",
  "noble-gas": "neon-arc",
  lanthanide: "rare-weave",
  actinide: "decay-ring",
  unknown: "void-grid",
};

/** Soft dual-tone border gradients keyed by category. */
const BORDER_GRADIENTS = {
  nonmetal: "linear-gradient(135deg, #e8a87c 0%, #c47a4a 42%, #8f5230 100%)",
  "noble-gas": "linear-gradient(135deg, #b8d0ff 0%, #7aa2f7 45%, #3d5fbf 100%)",
  "alkali-metal": "linear-gradient(135deg, #ff9aa2 0%, #f07178 40%, #c44536 100%)",
  "alkaline-earth": "linear-gradient(135deg, #ffe08a 0%, #f0c674 45%, #c9952e 100%)",
  metalloid: "linear-gradient(135deg, #e4f58a 0%, #c5e063 42%, #7fa82e 100%)",
  halogen: "linear-gradient(135deg, #ffc078 0%, #ff9f43 42%, #d46b12 100%)",
  "post-transition": "linear-gradient(135deg, #b8f0e0 0%, #7fd4be 45%, #3d9f88 100%)",
  "transition-metal": "linear-gradient(135deg, #9eecf7 0%, #5ccfe6 42%, #2a8fa8 100%)",
  lanthanide: "linear-gradient(135deg, #f5d09a 0%, #e0af68 45%, #b07830 100%)",
  actinide: "linear-gradient(135deg, #ffb0bf 0%, #f7768e 42%, #c43d5c 100%)",
  unknown: "linear-gradient(135deg, #8b93b0 0%, #565f89 50%, #343b58 100%)",
};

/** Inner panel base tuned to sit under the border color. */
const INNER_BACKGROUNDS = {
  nonmetal: "linear-gradient(165deg, rgba(72, 42, 28, 0.94) 0%, rgba(14, 12, 22, 0.96) 55%, rgba(10, 10, 18, 0.98) 100%)",
  "noble-gas": "linear-gradient(165deg, rgba(28, 40, 72, 0.94) 0%, rgba(12, 16, 32, 0.96) 55%, rgba(8, 10, 20, 0.98) 100%)",
  "alkali-metal": "linear-gradient(165deg, rgba(72, 28, 36, 0.94) 0%, rgba(18, 10, 18, 0.96) 55%, rgba(10, 8, 14, 0.98) 100%)",
  "alkaline-earth": "linear-gradient(165deg, rgba(68, 48, 22, 0.94) 0%, rgba(16, 14, 12, 0.96) 55%, rgba(10, 10, 12, 0.98) 100%)",
  metalloid: "linear-gradient(165deg, rgba(40, 56, 24, 0.94) 0%, rgba(12, 16, 14, 0.96) 55%, rgba(8, 12, 10, 0.98) 100%)",
  halogen: "linear-gradient(165deg, rgba(72, 40, 16, 0.94) 0%, rgba(18, 12, 10, 0.96) 55%, rgba(12, 8, 8, 0.98) 100%)",
  "post-transition": "linear-gradient(165deg, rgba(24, 56, 48, 0.94) 0%, rgba(10, 18, 20, 0.96) 55%, rgba(8, 12, 14, 0.98) 100%)",
  "transition-metal": "linear-gradient(165deg, rgba(20, 48, 58, 0.94) 0%, rgba(10, 16, 26, 0.96) 55%, rgba(8, 10, 18, 0.98) 100%)",
  lanthanide: "linear-gradient(165deg, rgba(60, 42, 22, 0.94) 0%, rgba(16, 14, 12, 0.96) 55%, rgba(10, 10, 12, 0.98) 100%)",
  actinide: "linear-gradient(165deg, rgba(68, 24, 40, 0.94) 0%, rgba(18, 10, 18, 0.96) 55%, rgba(12, 8, 14, 0.98) 100%)",
  unknown: "linear-gradient(165deg, rgba(36, 40, 56, 0.94) 0%, rgba(12, 14, 22, 0.96) 55%, rgba(8, 10, 16, 0.98) 100%)",
};

export function resolveModalTheme(element) {
  const category = element?.category || "unknown";
  const accent = element?.color || "#7aa2f7";
  return {
    category,
    theme: THEME_BY_CATEGORY[category] || "void-grid",
    accent,
    borderGradient: BORDER_GRADIENTS[category] || BORDER_GRADIENTS.unknown,
    innerBackground: INNER_BACKGROUNDS[category] || INNER_BACKGROUNDS.unknown,
  };
}
