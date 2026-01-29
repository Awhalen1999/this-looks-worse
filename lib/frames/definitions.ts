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
 * Creates a frame that looks like an old CRT TV.
 */
function crtTvFrame(
  filterId: string,
  name: string,
  backgroundColor: string,
): Frame {
  const filter = getFilter(filterId);
  return {
    id: `${filterId}-crt`,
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

      // TV frame dimensions
      const bezelSize = 35;
      const bottomPanel = 70; // control panel area at bottom
      const canvas = document.createElement("canvas");
      canvas.width = width + bezelSize * 2;
      canvas.height = height + bezelSize * 2 + bottomPanel;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      // TV body (dark gray plastic)
      ctx.fillStyle = "#3a3a3a";
      roundRect(ctx, 0, 0, canvas.width, canvas.height, 16);
      ctx.fill();

      // Inner bezel (darker)
      ctx.fillStyle = "#222";
      roundRect(
        ctx,
        12,
        12,
        canvas.width - 24,
        height + bezelSize * 2 - 24,
        10,
      );
      ctx.fill();

      // Screen bezel (black)
      ctx.fillStyle = "#111";
      roundRect(ctx, bezelSize - 8, bezelSize - 8, width + 16, height + 16, 6);
      ctx.fill();

      // Draw the filtered image (no modifications)
      ctx.drawImage(img, bezelSize, bezelSize, width, height);

      // Bottom control panel - integrated into frame
      const panelY = height + bezelSize + 8;
      const panelHeight = bottomPanel - 10;
      const knobY = panelY + panelHeight / 2 + 8;

      // Power LED (left side)
      ctx.fillStyle = "#00dd00";
      ctx.shadowColor = "#00ff00";
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(50, knobY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Two small buttons to the left of the knob
      ctx.fillStyle = "#2a2a2a";
      ctx.beginPath();
      ctx.arc(canvas.width - 110, knobY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4a4a4a";
      ctx.beginPath();
      ctx.arc(canvas.width - 110, knobY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2a2a2a";
      ctx.beginPath();
      ctx.arc(canvas.width - 85, knobY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4a4a4a";
      ctx.beginPath();
      ctx.arc(canvas.width - 85, knobY, 5, 0, Math.PI * 2);
      ctx.fill();

      // Right knob (volume)
      ctx.fillStyle = "#2a2a2a";
      ctx.beginPath();
      ctx.arc(canvas.width - 50, knobY, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#555";
      ctx.beginPath();
      ctx.arc(canvas.width - 50, knobY, 12, 0, Math.PI * 2);
      ctx.fill();
      // Knob indicator line
      ctx.strokeStyle = "#222";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(canvas.width - 50, knobY - 10);
      ctx.lineTo(canvas.width - 50, knobY - 4);
      ctx.stroke();

      return canvas.toDataURL("image/png");
    },
  };
}

/** Helper to draw rounded rectangles */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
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
  crtTvFrame("invert", "Invert TV", "#1a1a2e"),
  filterFrame("duotone-red", "Duotone Red", "#dc2626"),
  pictureFrame("posterize", "Posterize", "#7c3aed"),
  filterFrame("edge-detect", "Edge Detect", "#64748b"),
  filterFrame("kaleidoscope", "Kaleidoscope", "#db2777"),
  filterFrame("kaleidoscope-soft", "Kaleidoscope Soft", "#5c4033"),
  filterFrame("ascii", "ASCII Art", "#0a0a0a"),
  filterFrame("waves", "Waves", "#FFD58C"),
  filterFrame("sliding-tiles", "Sliding Tiles", "#ca8a04"),
  filterFrame("neon", "Neon", "#BB00D4"),
  filterFrame("fisheye", "Fisheye", "#f97316"),
  filterFrame("pink-bg", "Pink Background", "#ff69b4"),
  filterFrame("cursed-bg", "Cursed BG", "#1a1a1a"),
  filterFrame("cursed-bg-2", "Cursed BG 2", "#2E001F"),
  voidFrame("void", "Void", "#000000"),
  filterFrame("triangle", "Triangle", "#2d1b4e"),
  filterFrame("bulge", "Bulge", "#1A5328"),
  filterFrame("deep-fried", "Deep Fried", "#C1FF18"),
  filterFrame("zoom-blur", "Zoom Blur", "#0891b2"),
  filterFrame("stretch-middle", "Stretch Middle", "#ff4500"),
  filterFrame("jpeg-artifacts", "JPEG Artifacts", "#78716c"),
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
