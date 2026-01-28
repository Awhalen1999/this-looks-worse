import type { Frame } from "./types";
import { applyFilter, getFilter } from "@/lib/filters";

/**
 * Creates a simple frame that applies a single filter to the image.
 */
function filterFrame(
  filterId: string,
  name: string,
  backgroundColor: string
): Frame {
  const filter = getFilter(filterId);
  return {
    id: filterId,
    name,
    backgroundColor,
    needsForeground: filter?.needsForeground,
    renderContent: (source, foreground) =>
      applyFilter(source, filterId, 800, foreground),
  };
}

/**
 * Frame definitions - maps filters to presentation.
 * This is where we define names, colors, and what content each frame shows.
 */
export const frames: Frame[] = [
  filterFrame("invert", "Invert", "#1a1a2e"),
  filterFrame("duotone-red", "Duotone Red", "#dc2626"),
  filterFrame("posterize", "Posterize", "#7c3aed"),
  filterFrame("edge-detect", "Edge Detect", "#64748b"),
  filterFrame("kaleidoscope", "Kaleidoscope", "#db2777"),
  filterFrame("kaleidoscope-soft", "Kaleidoscope Soft", "#7c3aed"),
  filterFrame("ascii", "ASCII Art", "#0a0a0a"),
  filterFrame("waves", "Waves", "#0d9488"),
  filterFrame("sliding-tiles", "Sliding Tiles", "#ca8a04"),
  filterFrame("neon", "Neon", "#ec4899"),
  filterFrame("fisheye", "Fisheye", "#f97316"),
  filterFrame("pink-bg", "Pink Background", "#ff69b4"),
  filterFrame("cursed-bg", "Cursed BG", "#1a1a1a"),
  filterFrame("triangle", "Triangle", "#2d1b4e"),
  filterFrame("bulge", "Bulge", "#dc2626"),
  filterFrame("deep-fried", "Deep Fried", "#ff4500"),
  filterFrame("melt", "Melt", "#8b5cf6"),
  filterFrame("zoom-blur", "Zoom Blur", "#0891b2"),
  filterFrame("stretch-middle", "Stretch Middle", "#ea580c"),
  filterFrame("jpeg-artifacts", "JPEG Artifacts", "#78716c"),
  filterFrame("double-vision", "Double Vision", "#6366f1"),
  filterFrame("shattered-vision", "Shattered Vision", "#dc2626"),
  filterFrame("dragonfly-eyes", "Dragonfly Eyes", "#22c55e"),
];
