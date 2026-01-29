import type { Frame } from "./types";
import { applyFilter, getFilter, resizeToFit } from "@/lib/filters";

/**
 * Creates a simple frame that applies a single filter to the image.
 */
function filterFrame(
  filterId: string,
  name: string,
  backgroundColor: string,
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
 * Creates a frame with a classic beveled picture frame effect.
 * Light brown on top/left, dark brown on bottom/right for 3D depth.
 */
function pictureFrame(
  filterId: string,
  name: string,
  backgroundColor: string,
): Frame {
  const filter = getFilter(filterId);
  return {
    id: `${filterId}-framed`,
    name,
    backgroundColor,
    needsForeground: filter?.needsForeground,
    renderContent: async (source, foreground) => {
      const dataUrl = await applyFilter(source, filterId, 800, foreground);
      if (!dataUrl) return null;

      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error("Image load timeout")),
          10000,
        );
        img.onload = () => {
          clearTimeout(timeout);
          resolve();
        };
        img.onerror = () => {
          clearTimeout(timeout);
          reject(new Error("Failed to load image"));
        };
      });

      const { width, height } = resizeToFit(
        source.naturalWidth,
        source.naturalHeight,
        800,
      );
      const canvas = document.createElement("canvas");
      canvas.width = width + 40 * 2;
      canvas.height = height + 40 * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      const lightBrown = "#c9a66b";
      const darkBrown = "#5c4033";
      const midBrown = "#8b6914";

      // Outer dark edge (bottom-right shadow)
      ctx.fillStyle = darkBrown;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Light edge (top-left highlight) - draw as triangles
      ctx.fillStyle = lightBrown;
      // Top edge
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(canvas.width, 0);
      ctx.lineTo(canvas.width - 40, 40);
      ctx.lineTo(40, 40);
      ctx.closePath();
      ctx.fill();
      // Left edge
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(40, 40);
      ctx.lineTo(40, canvas.height - 40);
      ctx.lineTo(0, canvas.height);
      ctx.closePath();
      ctx.fill();

      // Inner flat area (mid brown)
      ctx.fillStyle = midBrown;
      ctx.fillRect(
        40 * 0.3,
        40 * 0.3,
        canvas.width - 40 * 0.6,
        canvas.height - 40 * 0.6,
      );

      // Draw the image
      ctx.drawImage(img, 40, 40, width, height);

      return canvas.toDataURL("image/png");
    },
  };
}

/**
 * Creates a void frame with a thick black border.
 * The image appears to shrink into the void with a 100px border.
 */
function voidFrame(
  filterId: string,
  name: string,
  backgroundColor: string,
): Frame {
  const filter = getFilter(filterId);
  return {
    id: `${filterId}-void`,
    name,
    backgroundColor,
    needsForeground: filter?.needsForeground,
    renderContent: async (source, foreground) => {
      const dataUrl = await applyFilter(source, filterId, 800, foreground);
      if (!dataUrl) return null;

      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error("Image load timeout")),
          10000,
        );
        img.onload = () => {
          clearTimeout(timeout);
          resolve();
        };
        img.onerror = () => {
          clearTimeout(timeout);
          reject(new Error("Failed to load image"));
        };
      });

      const { width, height } = resizeToFit(
        source.naturalWidth,
        source.naturalHeight,
        800,
      );
      const borderThickness = 500;
      const canvas = document.createElement("canvas");
      canvas.width = width + borderThickness * 2;
      canvas.height = height + borderThickness * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      // Pure black background
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw thick black border frame inside the canvas
      ctx.fillStyle = "#000000";
      // Top border
      ctx.fillRect(0, 0, canvas.width, borderThickness);
      // Bottom border
      ctx.fillRect(
        0,
        canvas.height - borderThickness,
        canvas.width,
        borderThickness,
      );
      // Left border
      ctx.fillRect(0, 0, borderThickness, canvas.height);
      // Right border
      ctx.fillRect(
        canvas.width - borderThickness,
        0,
        borderThickness,
        canvas.height,
      );

      // Draw the image inset within the border
      ctx.drawImage(img, borderThickness, borderThickness, width, height);

      return canvas.toDataURL("image/png");
    },
  };
}

/**
 * Frame definitions - maps filters to presentation.
 * This is where we define names, colors, and what content each frame shows.
 */
const frameDefinitions: Frame[] = [
  filterFrame("duotone-red", "Duotone Red", "#dc2626"),
  pictureFrame("posterize", "Posterize", "#7c3aed"),
  filterFrame("edge-detect", "Edge Detect", "#64748b"),
  filterFrame("kaleidoscope", "Kaleidoscope", "#db2777"),
  filterFrame("ascii", "ASCII Art", "#0a0a0a"),
  filterFrame("waves", "Waves", "#FFD58C"),
  filterFrame("sliding-tiles", "Sliding Tiles", "#70BBC2"),
  filterFrame("neon", "Neon", "#BB00D4"),
  filterFrame("fisheye", "Fisheye", "#f97316"),
  filterFrame("sick", "Sick", "#1a1a1a"),
  filterFrame("trippy", "Trippy", "#2E001F"),
  voidFrame("void", "Void", "#000000"),
  filterFrame("triangle", "Triangle", "#2d1b4e"),
  filterFrame("bulge", "Bulge", "#1A5328"),
  filterFrame("deep-fried", "Deep Fried", "#C1FF18"),
  filterFrame("zoom-blur", "Zoom Blur", "#0891b2"),
  filterFrame("stretch-middle", "Stretch Middle", "#ff4500"),
  filterFrame("stretch-middle-vertical", "Stretch Middle Vertical", "#FFE4C4"),
  filterFrame("mirror", "Mirror", "#1e3a5f"),
  filterFrame("mirror-horizontal", "Mirror Horizontal", "#0f3460"),
  filterFrame("drunk", "Drunk", "#ca8a04"),
  filterFrame("perspective", "Perspective", "#374151"),
  filterFrame("jpeg-artifacts", "JPEG Artifacts", "#EFEFEF"),
  filterFrame("double-vision", "Double Vision", "#6366f1"),
  filterFrame("shattered-vision", "Shattered Vision", "#590000"),
  filterFrame("dragonfly-eyes", "Dragonfly Eyes", "#22c55e"),
];

/** Shuffle array using Fisher-Yates algorithm */
function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const frames: Frame[] = shuffle(frameDefinitions);
