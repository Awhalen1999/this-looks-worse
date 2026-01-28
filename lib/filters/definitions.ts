import type { FilterDef } from "./types";
import { getImageData, putImageData, clamp } from "./utils";
import { compositeOnColor, compositeOnImage } from "./background";

/**
 * Factory for a filter definition. Each filter has id, display name,
 * a frame color (used on the /worse page), and an apply function.
 */
function def(
  id: string,
  name: string,
  frameColor: string,
  apply: FilterDef["apply"],
  needsForeground?: boolean,
): FilterDef {
  return { id, name, frameColor, apply, needsForeground };
}

/**
 * Enabled filters only. Each filter owns its frame color; the UI uses
 * filter.frameColor for that filter's full-height frame background.
 */
export const filters: FilterDef[] = [
  def("invert", "Invert", "#1a1a2e", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
    putImageData(ctx, new ImageData(d, w, h));
  }),

  // good
  def("duotone-red", "Duotone Red", "#dc2626", (ctx, w, h) => {
    void w;
    void h;
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] + d[i + 1] + d[i + 2]) / 3 / 255;
      const t = l < 0.5 ? l * 2 : 1;
      d[i] = 220;
      d[i + 1] = Math.round(60 + (180 - 60) * (1 - t));
      d[i + 2] = Math.round(40 + (120 - 40) * (1 - t));
    }
    putImageData(ctx, data);
  }),

  def("posterize", "Posterize", "#7c3aed", (ctx, w, h) => {
    void w;
    void h;
    const levels = 4;
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = (Math.floor((d[i] / 256) * levels) / (levels - 1)) * 255;
      d[i + 1] = (Math.floor((d[i + 1] / 256) * levels) / (levels - 1)) * 255;
      d[i + 2] = (Math.floor((d[i + 2] / 256) * levels) / (levels - 1)) * 255;
    }
    putImageData(ctx, data);
  }),

  // good
  def("edge-detect", "Edge Detect", "#64748b", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const out = new Uint8ClampedArray(d.length);
    const kx = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
    const ky = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        let gx = 0;
        let gy = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const i = ((y + dy) * w + (x + dx)) * 4;
            const g = (d[i] + d[i + 1] + d[i + 2]) / 3;
            const ki = (dy + 1) * 3 + (dx + 1);
            gx += g * kx[ki];
            gy += g * ky[ki];
          }
        }
        const v = Math.min(255, Math.sqrt(gx * gx + gy * gy));
        const j = (y * w + x) * 4;
        out[j] = out[j + 1] = out[j + 2] = v;
        out[j + 3] = 255;
      }
    }
    putImageData(ctx, new ImageData(out, w, h));
  }),

  def("kaleidoscope", "Kaleidoscope", "#db2777", (ctx, w, h) => {
    void w;
    void h;
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;
    const src = ctx.getImageData(0, 0, cw, ch);
    const out = ctx.createImageData(cw, ch);
    const cx = cw / 2;
    const cy = ch / 2;
    const slices = 6;
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const angle = Math.atan2(dy, dx);
        const r = Math.sqrt(dx * dx + dy * dy);
        let a = ((angle / Math.PI) * slices * 0.5) % 1;
        if (a < 0) a += 1;
        if (a > 0.5) a = 1 - a;
        const baseAngle = (a * 2 * Math.PI) / slices;
        const sx = Math.round(cx + r * Math.cos(baseAngle));
        const sy = Math.round(cy + r * Math.sin(baseAngle));
        const si = (clamp(sy, 0, ch - 1) * cw + clamp(sx, 0, cw - 1)) * 4;
        const oi = (y * cw + x) * 4;
        out.data[oi] = src.data[si];
        out.data[oi + 1] = src.data[si + 1];
        out.data[oi + 2] = src.data[si + 2];
        out.data[oi + 3] = src.data[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // Subtle kaleidoscope - only 4 slices, preserves more of original image
  def("kaleidoscope-soft", "Kaleidoscope Soft", "#7c3aed", (ctx, w, h) => {
    void w;
    void h;
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;
    const src = ctx.getImageData(0, 0, cw, ch);
    const out = ctx.createImageData(cw, ch);
    const cx = cw / 2;
    const cy = ch / 2;
    const slices = 4; // Fewer slices = more recognizable
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const angle = Math.atan2(dy, dx);
        const r = Math.sqrt(dx * dx + dy * dy);
        // Simple angular mirroring
        let a = ((angle / Math.PI) * slices * 0.5) % 1;
        if (a < 0) a += 1;
        if (a > 0.5) a = 1 - a;
        const baseAngle = (a * 2 * Math.PI) / slices;
        const sx = Math.round(cx + r * Math.cos(baseAngle));
        const sy = Math.round(cy + r * Math.sin(baseAngle));
        const si = (clamp(sy, 0, ch - 1) * cw + clamp(sx, 0, cw - 1)) * 4;
        const oi = (y * cw + x) * 4;
        out.data[oi] = src.data[si];
        out.data[oi + 1] = src.data[si + 1];
        out.data[oi + 2] = src.data[si + 2];
        out.data[oi + 3] = src.data[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // good
  def("ascii", "ASCII Art", "#0a0a0a", (ctx, w, h) => {
    // Character ramp with more mid-tones for smoother gradients
    const chars = " .,:-~=+o*#%@";
    const data = getImageData(ctx);
    const d = data.data;
    // Larger cells for cleaner look, with proper aspect ratio for monospace
    const cols = 80;
    const cellW = Math.max(4, Math.floor(w / cols));
    const cellH = Math.floor(cellW * 1.8); // Monospace chars are ~1.8x taller than wide
    const outW = Math.ceil(w / cellW);
    const outH = Math.ceil(h / cellH);

    // Create output canvas at proper size
    const fontSize = Math.max(8, cellH);
    const charWidth = fontSize * 0.6;
    const canvas = document.createElement("canvas");
    canvas.width = outW * charWidth;
    canvas.height = outH * fontSize;
    const octx = canvas.getContext("2d")!;

    // Dark background
    octx.fillStyle = "#0a0a0a";
    octx.fillRect(0, 0, canvas.width, canvas.height);
    octx.font = `bold ${fontSize}px "Courier New", monospace`;
    octx.textBaseline = "top";
    octx.fillStyle = "#e0e0e0";

    for (let oy = 0; oy < outH; oy++) {
      for (let ox = 0; ox < outW; ox++) {
        let sum = 0;
        let n = 0;
        for (let dy = 0; dy < cellH && oy * cellH + dy < h; dy++) {
          for (let dx = 0; dx < cellW && ox * cellW + dx < w; dx++) {
            const i = ((oy * cellH + dy) * w + (ox * cellW + dx)) * 4;
            sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
            n++;
          }
        }
        if (n === 0) continue;

        const lum = sum / n / 255;
        // Map luminance to character
        const idx = Math.floor(lum * (chars.length - 1));
        const ch = chars[clamp(idx, 0, chars.length - 1)];

        octx.fillText(ch, ox * charWidth, oy * fontSize);
      }
    }

    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);
  }),

  def("waves", "Waves", "#0d9488", (ctx, w, h) => {
    const src = getImageData(ctx);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const amp = w / 18;
    const freq = (2 * Math.PI) / (h / 3);
    for (let y = 0; y < h; y++) {
      const offX = Math.round(amp * Math.sin(y * freq));
      for (let x = 0; x < w; x++) {
        const sx = clamp(x + offX, 0, w - 1);
        const si = (y * w + sx) * 4;
        const oi = (y * w + x) * 4;
        o[oi] = s[si];
        o[oi + 1] = s[si + 1];
        o[oi + 2] = s[si + 2];
        o[oi + 3] = s[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  def("sliding-tiles", "Sliding Tiles", "#ca8a04", (ctx, w, h) => {
    const nx = 8;
    const ny = 8;
    const tileW = w / nx;
    const tileH = h / ny;
    const src = getImageData(ctx);
    const s = src.data;
    const out = new Uint8ClampedArray(s.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ti = Math.floor(x / tileW);
        const tj = Math.floor(y / tileH);
        const dx = (((ti * 7 + tj * 11) % 7) - 3) * Math.floor(tileW * 0.35);
        const dy = (((ti * 13 + tj * 5) % 7) - 3) * Math.floor(tileH * 0.35);
        const sx = clamp(x + dx, 0, w - 1);
        const sy = clamp(y + dy, 0, h - 1);
        const si = (sy * w + sx) * 4;
        const oi = (y * w + x) * 4;
        out[oi] = s[si];
        out[oi + 1] = s[si + 1];
        out[oi + 2] = s[si + 2];
        out[oi + 3] = s[si + 3];
      }
    }
    putImageData(ctx, new ImageData(out, w, h));
  }),

  def("neon", "Neon", "#ec4899", (ctx, w, h) => {
    void w;
    void h;
    const palette = [
      [255, 0, 102],
      [0, 255, 204],
      [255, 255, 0],
      [255, 0, 255],
    ];
    const data = getImageData(ctx);
    const d = data.data;
    const levels = palette.length;
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] + d[i + 1] + d[i + 2]) / 3 / 255;
      const bin = Math.min(levels - 1, Math.floor(lum * levels));
      const [r, g, b] = palette[bin];
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
    putImageData(ctx, data);
  }),

  // good
  def("fisheye", "Fisheye", "#f97316", (ctx, w, h) => {
    const src = getImageData(ctx);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.sqrt(cx * cx + cy * cy);
    const strength = 0.4;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const r = Math.sqrt(dx * dx + dy * dy);
        if (r < 1) {
          const oi = (y * w + x) * 4;
          const si = (Math.floor(cy) * w + Math.floor(cx)) * 4;
          o[oi] = s[si];
          o[oi + 1] = s[si + 1];
          o[oi + 2] = s[si + 2];
          o[oi + 3] = s[si + 3];
        } else {
          const t = r / R;
          const rSrc = r * (1 - strength * t * t);
          const sx = clamp(Math.round(cx + (dx / r) * rSrc), 0, w - 1);
          const sy = clamp(Math.round(cy + (dy / r) * rSrc), 0, h - 1);
          const si = (sy * w + sx) * 4;
          const oi = (y * w + x) * 4;
          o[oi] = s[si];
          o[oi + 1] = s[si + 1];
          o[oi + 2] = s[si + 2];
          o[oi + 3] = s[si + 3];
        }
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // good
  def(
    "pink-bg",
    "Pink Background",
    "#ff69b4",
    (ctx, w, h, foreground) => {
      if (!foreground) return;
      compositeOnColor(ctx, foreground, "#ff69b4", w, h);
    },
    true, // needsForeground
  ),

  def(
    "bg1",
    "Cursed BG 1",
    "#1a1a1a",
    async (ctx, w, h, foreground) => {
      if (!foreground) return;
      await compositeOnImage(ctx, foreground, "/bg1.png", w, h);
    },
    true, // needsForeground
  ),

  def("triangle", "Triangle", "#2d1b4e", (ctx, w, h) => {
    // Get the original image data
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;

    // Fill output with background color
    for (let i = 0; i < o.length; i += 4) {
      o[i] = 45; // R
      o[i + 1] = 27; // G
      o[i + 2] = 78; // B
      o[i + 3] = 255; // A
    }

    // Triangle bounds with padding
    const padding = Math.min(w, h) * 0.05;
    const topY = padding;
    const bottomY = h - padding;
    const triHeight = bottomY - topY;

    // For each row in the triangle, map the full image width to the triangle width at that row
    for (let y = Math.floor(topY); y < Math.floor(bottomY); y++) {
      // How far down the triangle are we (0 = top point, 1 = bottom edge)
      const t = (y - topY) / triHeight;

      // Triangle width at this row (0 at top, full width at bottom)
      const triWidthAtY = t * (w - padding * 2);
      const triLeftX = w / 2 - triWidthAtY / 2;
      const triRightX = w / 2 + triWidthAtY / 2;

      if (triWidthAtY < 1) continue;

      // Map each pixel in this triangle row to the source image
      for (let x = Math.floor(triLeftX); x < Math.floor(triRightX); x++) {
        // Normalize x position within this triangle row (0 to 1)
        const nx = (x - triLeftX) / triWidthAtY;
        // Normalize y position (0 to 1)
        const ny = t;

        // Map to source image coordinates
        const sx = Math.floor(nx * w);
        const sy = Math.floor(ny * h);

        const si = (clamp(sy, 0, h - 1) * w + clamp(sx, 0, w - 1)) * 4;
        const oi = (y * w + x) * 4;

        o[oi] = s[si];
        o[oi + 1] = s[si + 1];
        o[oi + 2] = s[si + 2];
        o[oi + 3] = s[si + 3];
      }
    }

    ctx.putImageData(out, 0, 0);
  }),

  // Bulge - blows up a spot in the center of the image (extreme)
  def("bulge", "Bulge", "#dc2626", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.5; // Larger bulge radius
    const strength = 5; // Much stronger magnification

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const oi = (y * w + x) * 4;

        let sx: number, sy: number;

        if (dist < radius) {
          // Inside bulge area - extreme magnify
          const t = dist / radius; // 0 at center, 1 at edge
          // Stronger power curve for more dramatic center zoom
          const scale =
            Math.pow(t, 2.2) / strength + (1 - 1 / strength) * Math.pow(t, 0.4);
          sx = clamp(Math.round(cx + dx * scale), 0, w - 1);
          sy = clamp(Math.round(cy + dy * scale), 0, h - 1);
        } else {
          // Outside bulge - keep original
          sx = x;
          sy = y;
        }

        const si = (sy * w + sx) * 4;
        o[oi] = s[si];
        o[oi + 1] = s[si + 1];
        o[oi + 2] = s[si + 2];
        o[oi + 3] = s[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // Deep fried - extreme saturation, contrast, noise, and color shift
  def("deep-fried", "Deep Fried", "#ff4500", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;

    // Simple pseudo-random for consistent noise
    let seed = 12345;
    const random = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      // Step 1: Extreme contrast (S-curve)
      const contrast = (v: number) => {
        const f = (259 * (200 + 255)) / (255 * (259 - 200));
        return clamp(Math.round(f * (v - 128) + 128), 0, 255);
      };
      r = contrast(r);
      g = contrast(g);
      b = contrast(b);

      // Step 2: Boost saturation even more
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const satBoost = 4.0; // More extreme
      r = clamp(Math.round(gray + (r - gray) * satBoost), 0, 255);
      g = clamp(Math.round(gray + (g - gray) * satBoost), 0, 255);
      b = clamp(Math.round(gray + (b - gray) * satBoost), 0, 255);

      // Step 3: Stronger red/orange shift
      r = clamp(r + 50, 0, 255);
      g = clamp(Math.round(g * 0.8), 0, 255);
      b = clamp(Math.round(b * 0.5), 0, 255);

      // Step 4: More noise
      const noise = (random() - 0.5) * 90;
      r = clamp(Math.round(r + noise), 0, 255);
      g = clamp(Math.round(g + noise), 0, 255);
      b = clamp(Math.round(b + noise), 0, 255);

      // Step 5: Heavier posterization (fewer levels = more crushed)
      const levels = 5;
      r = Math.round(r / (256 / levels)) * (256 / levels);
      g = Math.round(g / (256 / levels)) * (256 / levels);
      b = Math.round(b / (256 / levels)) * (256 / levels);

      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }

    putImageData(ctx, data);

    // Step 6: Apply aggressive sharpening for that extra crunchy look
    const sharpened = ctx.getImageData(0, 0, w, h);
    const sd = sharpened.data;
    const kernel = [0, -2, 0, -2, 9, -2, 0, -2, 0]; // Stronger sharpen kernel

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const idx = ((y + ky) * w + (x + kx)) * 4 + c;
              sum += d[idx] * kernel[(ky + 1) * 3 + (kx + 1)];
            }
          }
          sd[(y * w + x) * 4 + c] = clamp(Math.round(sum), 0, 255);
        }
        sd[(y * w + x) * 4 + 3] = 255;
      }
    }

    ctx.putImageData(sharpened, 0, 0);
  }),

  // Melt - image drips/melts downward
  def("melt", "Melt", "#8b5cf6", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;

    // Pseudo-random for consistent drip pattern
    let seed = 42;
    const random = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };

    // Generate drip offsets per column
    const drips: number[] = [];
    for (let x = 0; x < w; x++) {
      // Vary drip intensity across the image
      const wave = Math.sin((x / w) * Math.PI * 4) * 0.5 + 0.5;
      drips[x] = random() * h * 0.4 * wave;
    }

    // Smooth the drips
    for (let i = 0; i < 3; i++) {
      for (let x = 1; x < w - 1; x++) {
        drips[x] = (drips[x - 1] + drips[x] * 2 + drips[x + 1]) / 4;
      }
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
        // More drip effect toward bottom
        const yProgress = y / h;
        const dripAmount = drips[x] * yProgress * yProgress;
        const sy = clamp(Math.round(y - dripAmount), 0, h - 1);
        const si = (sy * w + x) * 4;

        o[oi] = s[si];
        o[oi + 1] = s[si + 1];
        o[oi + 2] = s[si + 2];
        o[oi + 3] = s[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // Zoom Blur - intense radial blur from center
  def("zoom-blur", "Zoom Blur", "#0891b2", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const cy = h / 2;
    const samples = 35; // More samples for smoother blur
    const strength = 0.5; // Much stronger blur

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxDist = Math.sqrt(cx * cx + cy * cy);

        let r = 0,
          g = 0,
          b = 0;

        // Sample along the radial line - blur increases toward edges
        for (let i = 0; i < samples; i++) {
          const t = (i / samples) * strength * (dist / maxDist);
          const sx = clamp(Math.round(x - dx * t), 0, w - 1);
          const sy = clamp(Math.round(y - dy * t), 0, h - 1);
          const si = (sy * w + sx) * 4;

          r += s[si];
          g += s[si + 1];
          b += s[si + 2];
        }

        o[oi] = Math.round(r / samples);
        o[oi + 1] = Math.round(g / samples);
        o[oi + 2] = Math.round(b / samples);
        o[oi + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // Stretch Middle - stretches just the horizontal middle, making things look wide/fat
  def("stretch-middle", "Stretch Middle", "#ea580c", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const stretchZone = w * 0.4; // Middle 40% gets stretched
    const stretchFactor = 3.0; // How much to stretch

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
        const dx = x - cx;
        const absDx = Math.abs(dx);

        let sx: number;
        if (absDx < stretchZone) {
          // Inside stretch zone - compress source to stretch output
          const t = dx / stretchZone; // -1 to 1 in stretch zone
          const compressed = t / stretchFactor; // Compress the lookup
          sx = clamp(Math.round(cx + compressed * stretchZone), 0, w - 1);
        } else {
          // Outside stretch zone - shift to compensate
          const sign = dx > 0 ? 1 : -1;
          const excess = absDx - stretchZone;
          const stretchedZoneWidth = stretchZone / stretchFactor;
          sx = clamp(
            Math.round(cx + sign * (stretchedZoneWidth + excess)),
            0,
            w - 1
          );
        }

        const si = (y * w + sx) * 4;
        o[oi] = s[si];
        o[oi + 1] = s[si + 1];
        o[oi + 2] = s[si + 2];
        o[oi + 3] = s[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // JPEG Artifacts - simulates horrible JPEG compression with blocky artifacts
  def("jpeg-artifacts", "JPEG Artifacts", "#78716c", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const blockSize = 8; // Standard JPEG block size

    // Process in 8x8 blocks like JPEG
    for (let by = 0; by < h; by += blockSize) {
      for (let bx = 0; bx < w; bx += blockSize) {
        // Get average color for the block (simulate heavy quantization)
        let rSum = 0,
          gSum = 0,
          bSum = 0;
        let count = 0;

        for (let dy = 0; dy < blockSize && by + dy < h; dy++) {
          for (let dx = 0; dx < blockSize && bx + dx < w; dx++) {
            const i = ((by + dy) * w + (bx + dx)) * 4;
            rSum += d[i];
            gSum += d[i + 1];
            bSum += d[i + 2];
            count++;
          }
        }

        // Quantize heavily (fewer levels = more blocky)
        const levels = 8;
        const avgR =
          Math.round((rSum / count / 256) * levels) * Math.floor(256 / levels);
        const avgG =
          Math.round((gSum / count / 256) * levels) * Math.floor(256 / levels);
        const avgB =
          Math.round((bSum / count / 256) * levels) * Math.floor(256 / levels);

        // Fill block with quantized average + some variation for that JPEG look
        for (let dy = 0; dy < blockSize && by + dy < h; dy++) {
          for (let dx = 0; dx < blockSize && bx + dx < w; dx++) {
            const i = ((by + dy) * w + (bx + dx)) * 4;
            // Add block edge artifacts
            const edgeFactor =
              dx === 0 || dy === 0 || dx === blockSize - 1 || dy === blockSize - 1
                ? 20
                : 0;
            d[i] = clamp(avgR + edgeFactor, 0, 255);
            d[i + 1] = clamp(avgG + edgeFactor, 0, 255);
            d[i + 2] = clamp(avgB - edgeFactor, 0, 255);
          }
        }
      }
    }

    // Add color bleeding between blocks
    const bleed = ctx.createImageData(w, h);
    const bd = bleed.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const nx = clamp(x + (x % blockSize < 2 ? -2 : 0), 0, w - 1);
        const ni = (y * w + nx) * 4;
        bd[i] = Math.round((d[i] + d[ni]) / 2);
        bd[i + 1] = Math.round((d[i + 1] + d[ni + 1]) / 2);
        bd[i + 2] = Math.round((d[i + 2] + d[ni + 2]) / 2);
        bd[i + 3] = 255;
      }
    }
    putImageData(ctx, bleed);
  }),

  // Double Vision - image layered on itself slightly offset
  def("double-vision", "Double Vision", "#6366f1", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const offsetX = Math.round(w * 0.03); // 3% horizontal offset
    const offsetY = Math.round(h * 0.02); // 2% vertical offset

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;

        // Original position
        const si1 = (y * w + x) * 4;

        // Offset position
        const ox = clamp(x - offsetX, 0, w - 1);
        const oy = clamp(y - offsetY, 0, h - 1);
        const si2 = (oy * w + ox) * 4;

        // Blend with color channel separation for extra wrongness
        o[oi] = clamp(Math.round(s[si1] * 0.6 + s[si2] * 0.5), 0, 255); // Red from both
        o[oi + 1] = clamp(Math.round(s[si1 + 1] * 0.5 + s[si2 + 1] * 0.6), 0, 255); // Green
        o[oi + 2] = clamp(Math.round(s[si1 + 2] * 0.7 + s[si2 + 2] * 0.4), 0, 255); // Blue
        o[oi + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // Shattered Vision - multiple overlapping copies with wild offsets and color separation
  def("shattered-vision", "Shattered Vision", "#dc2626", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;

    // Multiple ghost copies with different offsets (toned down slightly)
    const ghosts = [
      { x: Math.round(w * 0.04), y: Math.round(h * 0.025), rMult: 1.0, gMult: 0.4, bMult: 0.2 },
      { x: Math.round(w * -0.03), y: Math.round(h * 0.04), rMult: 0.3, gMult: 0.9, bMult: 0.4 },
      { x: Math.round(w * 0.025), y: Math.round(h * -0.03), rMult: 0.2, gMult: 0.5, bMult: 1.0 },
      { x: Math.round(w * -0.045), y: Math.round(h * -0.015), rMult: 0.7, gMult: 0.7, bMult: 0.3 },
    ];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
        let r = 0, g = 0, b = 0;

        // Accumulate all ghost copies
        for (const ghost of ghosts) {
          const gx = clamp(x - ghost.x, 0, w - 1);
          const gy = clamp(y - ghost.y, 0, h - 1);
          const si = (gy * w + gx) * 4;

          r += s[si] * ghost.rMult;
          g += s[si + 1] * ghost.gMult;
          b += s[si + 2] * ghost.bMult;
        }

        // Normalize and add some extra chaos
        const numGhosts = ghosts.length;
        o[oi] = clamp(Math.round(r / numGhosts * 1.5), 0, 255);
        o[oi + 1] = clamp(Math.round(g / numGhosts * 1.5), 0, 255);
        o[oi + 2] = clamp(Math.round(b / numGhosts * 1.5), 0, 255);
        o[oi + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  // Dragonfly Eyes - hexagonal compound eye effect with many tiny duplicated facets
  def("dragonfly-eyes", "Dragonfly Eyes", "#22c55e", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;

    // Hexagon geometry - proper hex grid
    const hexRadius = Math.max(15, Math.min(w, h) / 16); // Radius of each hexagon
    const hexWidth = hexRadius * 2;
    const hexHeight = hexRadius * Math.sqrt(3);
    const horizSpacing = hexWidth * 0.75; // Horizontal distance between hex centers
    const vertSpacing = hexHeight; // Vertical distance between hex centers

    // Find nearest hexagon center for any point
    const findHexCenter = (px: number, py: number): { cx: number; cy: number; col: number; row: number } => {
      // Approximate row
      const row = Math.round(py / vertSpacing);
      const isOddRow = row % 2 !== 0;
      const rowOffset = isOddRow ? horizSpacing / 2 : 0;

      // Approximate column
      const col = Math.round((px - rowOffset) / horizSpacing);

      // Get candidate centers (current and neighbors)
      const candidates: { cx: number; cy: number; col: number; row: number }[] = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const r = row + dr;
          const c = col + dc;
          const odd = r % 2 !== 0;
          const offset = odd ? horizSpacing / 2 : 0;
          candidates.push({
            cx: c * horizSpacing + offset,
            cy: r * vertSpacing,
            col: c,
            row: r,
          });
        }
      }

      // Find closest center
      let closest = candidates[0];
      let minDist = Infinity;
      for (const cand of candidates) {
        const dx = px - cand.cx;
        const dy = py - cand.cy;
        const dist = dx * dx + dy * dy;
        if (dist < minDist) {
          minDist = dist;
          closest = cand;
        }
      }
      return closest;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;

        // Find which hexagon this pixel belongs to
        const hex = findHexCenter(x, y);
        const dx = x - hex.cx;
        const dy = y - hex.cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Fisheye bulge within the hexagon
        const maxDist = hexRadius * 0.85;
        let sx: number, sy: number;

        if (dist < maxDist) {
          const t = dist / maxDist;
          const warp = Math.pow(t, 0.5); // Bulge - center magnified
          sx = clamp(Math.round(hex.cx + dx * warp), 0, w - 1);
          sy = clamp(Math.round(hex.cy + dy * warp), 0, h - 1);
        } else {
          // Outside the main hex area - clamp to edge
          const angle = Math.atan2(dy, dx);
          sx = clamp(Math.round(hex.cx + Math.cos(angle) * maxDist * 0.95), 0, w - 1);
          sy = clamp(Math.round(hex.cy + Math.sin(angle) * maxDist * 0.95), 0, h - 1);
        }

        const si = (sy * w + sx) * 4;

        // Iridescent color shift based on hex position
        const hueShift = ((hex.col + hex.row) % 5) * 0.06;
        o[oi] = clamp(Math.round(s[si] * (1 + hueShift)), 0, 255);
        o[oi + 1] = clamp(Math.round(s[si + 1] * (1 - hueShift * 0.4)), 0, 255);
        o[oi + 2] = clamp(Math.round(s[si + 2] * (1 + hueShift * 0.2)), 0, 255);
        o[oi + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }),
];
