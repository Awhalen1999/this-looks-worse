import type { Filter } from "./types";
import { getImageData, putImageData, clamp, lerp } from "./utils";
import { compositeOnColor, compositeOnImage } from "./background";

/**
 * Pure filter definitions - just id and apply function.
 * No presentation concerns (names, colors) belong here.
 */

function filter(
  id: string,
  apply: Filter["apply"],
  needsForeground?: boolean,
): Filter {
  return { id, apply, needsForeground };
}

export const filters: Filter[] = [
  filter("duotone-red", (ctx) => {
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

  filter("posterize", (ctx) => {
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

  filter("edge-detect", (ctx, w, h) => {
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

  filter("kaleidoscope", (ctx) => {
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

  filter("ascii", (ctx, w, h) => {
    const chars = " .,:-~=+o*#%@";
    const data = getImageData(ctx);
    const d = data.data;
    const cols = 80;
    const cellW = Math.max(4, Math.floor(w / cols));
    const cellH = Math.floor(cellW * 1.8);
    const outW = Math.ceil(w / cellW);
    const outH = Math.ceil(h / cellH);

    const fontSize = Math.max(8, cellH);
    const charWidth = fontSize * 0.6;
    const canvas = document.createElement("canvas");
    canvas.width = outW * charWidth;
    canvas.height = outH * fontSize;
    const octx = canvas.getContext("2d")!;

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
        const idx = Math.floor(lum * (chars.length - 1));
        const ch = chars[clamp(idx, 0, chars.length - 1)];

        octx.fillText(ch, ox * charWidth, oy * fontSize);
      }
    }

    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);
  }),

  filter("waves", (ctx, w, h) => {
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

  filter("sliding-tiles", (ctx, w, h) => {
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

  filter("neon", (ctx) => {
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

  filter("fisheye", (ctx, w, h) => {
    const src = getImageData(ctx);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.sqrt(cx * cx + cy * cy);
    const strength = 0.75;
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

  filter(
    "void",
    (ctx, w, h, foreground) => {
      if (!foreground) return;

      // Pure black background
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);

      // Draw foreground to temp canvas for warping
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = w;
      tempCanvas.height = h;
      const tempCtx = tempCanvas.getContext("2d");
      if (!tempCtx) return;

      tempCtx.drawImage(foreground, 0, 0, w, h);

      // Apply swirl effect - spiral/vortex distortion
      const src = getImageData(tempCtx);
      const s = src.data;
      const out = tempCtx.createImageData(w, h);
      const o = out.data;
      const cx = w / 2;
      const cy = h / 2;
      const maxRadius = Math.sqrt(cx * cx + cy * cy);
      const swirlStrength = 0.4; // How many full rotations at center
      const pullStrength = 0.15; // Slight pull toward center

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const oi = (y * w + x) * 4;

          if (dist < 1) {
            // Center point - sample from center
            const si = (Math.floor(cy) * w + Math.floor(cx)) * 4;
            o[oi] = s[si];
            o[oi + 1] = s[si + 1];
            o[oi + 2] = s[si + 2];
            o[oi + 3] = s[si + 3];
          } else {
            // Swirl effect - rotate pixels around center
            const t = dist / maxRadius;
            // More rotation near center, less at edges
            const rotation = swirlStrength * (1 - t) * Math.PI * 2;
            // Slight pull toward center for black hole effect
            const newDist = dist * (1 - pullStrength * (1 - t * t));
            const originalAngle = Math.atan2(dy, dx);
            const newAngle = originalAngle + rotation;
            const sx = clamp(
              Math.round(cx + Math.cos(newAngle) * newDist),
              0,
              w - 1,
            );
            const sy = clamp(
              Math.round(cy + Math.sin(newAngle) * newDist),
              0,
              h - 1,
            );
            const si = (sy * w + sx) * 4;
            o[oi] = s[si];
            o[oi + 1] = s[si + 1];
            o[oi + 2] = s[si + 2];
            o[oi + 3] = s[si + 3];
          }
        }
      }
      tempCtx.putImageData(out, 0, 0);

      // Draw warped foreground onto black background
      ctx.drawImage(tempCanvas, 0, 0, w, h);
    },
    true,
  ),

  filter(
    "sick",
    async (ctx, w, h, foreground) => {
      if (!foreground) return;
      await compositeOnImage(ctx, foreground, "/bg1.png", w, h);
    },
    true,
  ),

  filter(
    "trippy",
    async (ctx, w, h, foreground) => {
      if (!foreground) return;

      // Load background image
      const bgImg = new Image();
      bgImg.src = "/bg2.png";
      await new Promise<void>((resolve, reject) => {
        bgImg.onload = () => resolve();
        bgImg.onerror = reject;
      });
      ctx.drawImage(bgImg, 0, 0, w, h);

      // Process foreground: posterize + bend
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = w;
      tempCanvas.height = h;
      const tempCtx = tempCanvas.getContext("2d");
      if (!tempCtx) return;

      // Draw foreground to temp canvas
      tempCtx.drawImage(foreground, 0, 0, w, h);

      // Apply posterize
      const levels = 4;
      const data = getImageData(tempCtx);
      const d = data.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = (Math.floor((d[i] / 256) * levels) / (levels - 1)) * 255;
        d[i + 1] = (Math.floor((d[i + 1] / 256) * levels) / (levels - 1)) * 255;
        d[i + 2] = (Math.floor((d[i + 2] / 256) * levels) / (levels - 1)) * 255;
      }
      putImageData(tempCtx, data);

      // Apply bending/wave effect
      const src = getImageData(tempCtx);
      const s = src.data;
      const out = tempCtx.createImageData(w, h);
      const o = out.data;
      const amp = w * 0.04; // Increased amplitude for more waviness
      const freq = (2 * Math.PI) / (h * 0.5); // More wave cycles

      for (let y = 0; y < h; y++) {
        const offsetX = Math.round(amp * Math.sin(y * freq));
        for (let x = 0; x < w; x++) {
          const sx = clamp(x + offsetX, 0, w - 1);
          const si = (y * w + sx) * 4;
          const oi = (y * w + x) * 4;
          o[oi] = s[si];
          o[oi + 1] = s[si + 1];
          o[oi + 2] = s[si + 2];
          o[oi + 3] = s[si + 3];
        }
      }
      tempCtx.putImageData(out, 0, 0);

      // Composite processed foreground onto background
      ctx.drawImage(tempCanvas, 0, 0, w, h);
    },
    true,
  ),

  filter("triangle", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;

    for (let i = 0; i < o.length; i += 4) {
      o[i] = 45;
      o[i + 1] = 27;
      o[i + 2] = 78;
      o[i + 3] = 255;
    }

    const padding = Math.min(w, h) * 0.05;
    const topY = padding;
    const bottomY = h - padding;
    const triHeight = bottomY - topY;

    for (let y = Math.floor(topY); y < Math.floor(bottomY); y++) {
      const t = (y - topY) / triHeight;
      const triWidthAtY = t * (w - padding * 2);
      const triLeftX = w / 2 - triWidthAtY / 2;
      const triRightX = w / 2 + triWidthAtY / 2;

      if (triWidthAtY < 1) continue;

      for (let x = Math.floor(triLeftX); x < Math.floor(triRightX); x++) {
        const nx = (x - triLeftX) / triWidthAtY;
        const ny = t;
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

  filter("bulge", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.5;
    const strength = 5;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const oi = (y * w + x) * 4;

        let sx: number, sy: number;

        if (dist < radius) {
          const t = dist / radius;
          const scale =
            Math.pow(t, 2.2) / strength + (1 - 1 / strength) * Math.pow(t, 0.4);
          sx = clamp(Math.round(cx + dx * scale), 0, w - 1);
          sy = clamp(Math.round(cy + dy * scale), 0, h - 1);
        } else {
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

  filter("deep-fried", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;

    let seed = (Math.random() * 0x7fffffff) | 0;
    const random = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      const contrast = (v: number) => {
        const f = (259 * (200 + 255)) / (255 * (259 - 200));
        return clamp(Math.round(f * (v - 128) + 128), 0, 255);
      };
      r = contrast(r);
      g = contrast(g);
      b = contrast(b);

      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const satBoost = 4.0;
      r = clamp(Math.round(gray + (r - gray) * satBoost), 0, 255);
      g = clamp(Math.round(gray + (g - gray) * satBoost), 0, 255);
      b = clamp(Math.round(gray + (b - gray) * satBoost), 0, 255);

      r = clamp(r + 50, 0, 255);
      g = clamp(Math.round(g * 0.8), 0, 255);
      b = clamp(Math.round(b * 0.5), 0, 255);

      const noise = (random() - 0.5) * 90;
      r = clamp(Math.round(r + noise), 0, 255);
      g = clamp(Math.round(g + noise), 0, 255);
      b = clamp(Math.round(b + noise), 0, 255);

      const levels = 5;
      r = Math.round(r / (256 / levels)) * (256 / levels);
      g = Math.round(g / (256 / levels)) * (256 / levels);
      b = Math.round(b / (256 / levels)) * (256 / levels);

      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }

    putImageData(ctx, data);

    const sharpened = ctx.getImageData(0, 0, w, h);
    const sd = sharpened.data;
    const kernel = [0, -2, 0, -2, 9, -2, 0, -2, 0];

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

  filter("melt", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;

    let seed = (Math.random() * 0x7fffffff) | 0;
    const random = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };

    const drips: number[] = [];
    for (let x = 0; x < w; x++) {
      const wave = Math.sin((x / w) * Math.PI * 4) * 0.5 + 0.5;
      drips[x] = random() * h * 0.4 * wave;
    }

    for (let i = 0; i < 3; i++) {
      for (let x = 1; x < w - 1; x++) {
        drips[x] = (drips[x - 1] + drips[x] * 2 + drips[x + 1]) / 4;
      }
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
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

  filter("zoom-blur", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const cy = h / 2;
    const samples = 35;
    const strength = 0.5;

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

  filter("stretch-middle", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const stretchZone = w * 0.2;
    const stretchFactor = 3.0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
        const dx = x - cx;
        const absDx = Math.abs(dx);

        let sx: number;
        if (absDx < stretchZone) {
          const t = dx / stretchZone;
          const compressed = t / stretchFactor;
          sx = clamp(Math.round(cx + compressed * stretchZone), 0, w - 1);
        } else {
          const sign = dx > 0 ? 1 : -1;
          const excess = absDx - stretchZone;
          const stretchedZoneWidth = stretchZone / stretchFactor;
          sx = clamp(
            Math.round(cx + sign * (stretchedZoneWidth + excess)),
            0,
            w - 1,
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

  filter("stretch-middle-vertical", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cy = h / 2;
    const stretchZone = h * 0.2;
    const stretchFactor = 3.0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
        const dy = y - cy;
        const absDy = Math.abs(dy);

        let sy: number;
        if (absDy < stretchZone) {
          const t = dy / stretchZone;
          const compressed = t / stretchFactor;
          sy = clamp(Math.round(cy + compressed * stretchZone), 0, h - 1);
        } else {
          const sign = dy > 0 ? 1 : -1;
          const excess = absDy - stretchZone;
          const stretchedZoneHeight = stretchZone / stretchFactor;
          sy = clamp(
            Math.round(cy + sign * (stretchedZoneHeight + excess)),
            0,
            h - 1,
          );
        }

        const si = (sy * w + x) * 4;
        o[oi] = s[si];
        o[oi + 1] = s[si + 1];
        o[oi + 2] = s[si + 2];
        o[oi + 3] = s[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  filter("mirror", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const midX = w / 2;
    const midY = h / 2;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const sx = x < midX ? x : w - 1 - x;
        const sy = y < midY ? y : h - 1 - y;
        const si = (sy * w + sx) * 4;
        const oi = (y * w + x) * 4;
        o[oi] = s[si];
        o[oi + 1] = s[si + 1];
        o[oi + 2] = s[si + 2];
        o[oi + 3] = s[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  filter("perspective", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const cx = w / 2;
    const scaleTop = 0.35; // top edge appears narrower (receding) — more intense

    for (let y = 0; y < h; y++) {
      const t = y / h;
      const scale = scaleTop + (1 - scaleTop) * t;
      for (let x = 0; x < w; x++) {
        const sx = cx + (x - cx) * scale;
        const sy = y;
        const oi = (y * w + x) * 4;

        const x0 = Math.floor(sx);
        const y0 = Math.floor(sy);
        const x1 = clamp(x0 + 1, 0, w - 1);
        const y1 = clamp(y0 + 1, 0, h - 1);
        const fx = sx - x0;
        const fy = sy - y0;
        const x0c = clamp(x0, 0, w - 1);

        const i00 = (y0 * w + x0c) * 4;
        const i10 = (y0 * w + x1) * 4;
        const i01 = (y1 * w + x0c) * 4;
        const i11 = (y1 * w + x1) * 4;

        for (let c = 0; c < 4; c++) {
          const v00 = s[i00 + c];
          const v10 = s[i10 + c];
          const v01 = s[i01 + c];
          const v11 = s[i11 + c];
          const v0 = lerp(v00, v10, fx);
          const v1 = lerp(v01, v11, fx);
          o[oi + c] = Math.round(lerp(v0, v1, fy));
        }
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  filter("mirror-horizontal", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const midX = w / 2;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const sx = x < midX ? x : w - 1 - x;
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

  filter("drunk", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;

    // 1. Yellow tint
    const tinted = ctx.createImageData(w, h);
    const t = tinted.data;
    for (let i = 0; i < s.length; i += 4) {
      t[i] = clamp(Math.round(s[i] * 1.18), 0, 255);
      t[i + 1] = clamp(Math.round(s[i + 1] * 1.12), 0, 255);
      t[i + 2] = clamp(Math.round(s[i + 2] * 0.65), 0, 255);
      t[i + 3] = s[i + 3];
    }

    // 2. Box blur (radius 5 = 11x11 kernel)
    const blurred = ctx.createImageData(w, h);
    const b = blurred.data;
    const radius = 5;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, bl = 0, a = 0, count = 0;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const sx = clamp(x + dx, 0, w - 1);
            const sy = clamp(y + dy, 0, h - 1);
            const i = (sy * w + sx) * 4;
            r += t[i];
            g += t[i + 1];
            bl += t[i + 2];
            a += t[i + 3];
            count++;
          }
        }
        const oi = (y * w + x) * 4;
        b[oi] = Math.round(r / count);
        b[oi + 1] = Math.round(g / count);
        b[oi + 2] = Math.round(bl / count);
        b[oi + 3] = Math.round(a / count);
      }
    }

    // 3. Slight wave displacement
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const ampX = w / 45;
    const ampY = h / 60;
    const freqX = (2 * Math.PI) / (h / 2.5);
    const freqY = (2 * Math.PI) / (w / 2.5);
    for (let y = 0; y < h; y++) {
      const offX = Math.round(ampX * Math.sin(y * freqX));
      for (let x = 0; x < w; x++) {
        const offY = Math.round(ampY * Math.sin(x * freqY));
        const sx = clamp(x + offX, 0, w - 1);
        const sy = clamp(y + offY, 0, h - 1);
        const si = (sy * w + sx) * 4;
        const oi = (y * w + x) * 4;
        o[oi] = b[si];
        o[oi + 1] = b[si + 1];
        o[oi + 2] = b[si + 2];
        o[oi + 3] = b[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  filter("jpeg-artifacts", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const blockSize = 8;

    for (let by = 0; by < h; by += blockSize) {
      for (let bx = 0; bx < w; bx += blockSize) {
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

        const levels = 8;
        const avgR =
          Math.round((rSum / count / 256) * levels) * Math.floor(256 / levels);
        const avgG =
          Math.round((gSum / count / 256) * levels) * Math.floor(256 / levels);
        const avgB =
          Math.round((bSum / count / 256) * levels) * Math.floor(256 / levels);

        for (let dy = 0; dy < blockSize && by + dy < h; dy++) {
          for (let dx = 0; dx < blockSize && bx + dx < w; dx++) {
            const i = ((by + dy) * w + (bx + dx)) * 4;
            const edgeFactor =
              dx === 0 ||
              dy === 0 ||
              dx === blockSize - 1 ||
              dy === blockSize - 1
                ? 20
                : 0;
            d[i] = clamp(avgR + edgeFactor, 0, 255);
            d[i + 1] = clamp(avgG + edgeFactor, 0, 255);
            d[i + 2] = clamp(avgB - edgeFactor, 0, 255);
          }
        }
      }
    }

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

  filter("double-vision", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const offsetX = Math.round(w * 0.03);
    const offsetY = Math.round(h * 0.02);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
        const si1 = (y * w + x) * 4;
        const ox = clamp(x - offsetX, 0, w - 1);
        const oy = clamp(y - offsetY, 0, h - 1);
        const si2 = (oy * w + ox) * 4;

        o[oi] = clamp(Math.round(s[si1] * 0.6 + s[si2] * 0.5), 0, 255);
        o[oi + 1] = clamp(
          Math.round(s[si1 + 1] * 0.5 + s[si2 + 1] * 0.6),
          0,
          255,
        );
        o[oi + 2] = clamp(
          Math.round(s[si1 + 2] * 0.7 + s[si2 + 2] * 0.4),
          0,
          255,
        );
        o[oi + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  filter("shattered-vision", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;

    const ghosts = [
      {
        x: Math.round(w * 0.04),
        y: Math.round(h * 0.025),
        rMult: 1.0,
        gMult: 0.4,
        bMult: 0.2,
      },
      {
        x: Math.round(w * -0.03),
        y: Math.round(h * 0.04),
        rMult: 0.3,
        gMult: 0.9,
        bMult: 0.4,
      },
      {
        x: Math.round(w * 0.025),
        y: Math.round(h * -0.03),
        rMult: 0.2,
        gMult: 0.5,
        bMult: 1.0,
      },
      {
        x: Math.round(w * -0.045),
        y: Math.round(h * -0.015),
        rMult: 0.7,
        gMult: 0.7,
        bMult: 0.3,
      },
    ];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const oi = (y * w + x) * 4;
        let r = 0,
          g = 0,
          b = 0;

        for (const ghost of ghosts) {
          const gx = clamp(x - ghost.x, 0, w - 1);
          const gy = clamp(y - ghost.y, 0, h - 1);
          const si = (gy * w + gx) * 4;

          r += s[si] * ghost.rMult;
          g += s[si + 1] * ghost.gMult;
          b += s[si + 2] * ghost.bMult;
        }

        const numGhosts = ghosts.length;
        o[oi] = clamp(Math.round((r / numGhosts) * 1.5), 0, 255);
        o[oi + 1] = clamp(Math.round((g / numGhosts) * 1.5), 0, 255);
        o[oi + 2] = clamp(Math.round((b / numGhosts) * 1.5), 0, 255);
        o[oi + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }),

  filter("dragonfly-eyes", (ctx, w, h) => {
    const src = ctx.getImageData(0, 0, w, h);
    const s = src.data;
    const out = ctx.createImageData(w, h);
    const o = out.data;

    const hexRadius = Math.max(15, Math.min(w, h) / 16);
    const hexWidth = hexRadius * 2;
    const hexHeight = hexRadius * Math.sqrt(3);
    const horizSpacing = hexWidth * 0.75;
    const vertSpacing = hexHeight;

    const findHexCenter = (
      px: number,
      py: number,
    ): { cx: number; cy: number; col: number; row: number } => {
      const row = Math.round(py / vertSpacing);
      const isOddRow = row % 2 !== 0;
      const rowOffset = isOddRow ? horizSpacing / 2 : 0;
      const col = Math.round((px - rowOffset) / horizSpacing);

      const candidates: { cx: number; cy: number; col: number; row: number }[] =
        [];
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
        const hex = findHexCenter(x, y);
        const dx = x - hex.cx;
        const dy = y - hex.cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        const maxDist = hexRadius * 0.85;
        let sx: number, sy: number;

        if (dist < maxDist) {
          const t = dist / maxDist;
          const warp = Math.pow(t, 0.5);
          sx = clamp(Math.round(hex.cx + dx * warp), 0, w - 1);
          sy = clamp(Math.round(hex.cy + dy * warp), 0, h - 1);
        } else {
          const angle = Math.atan2(dy, dx);
          sx = clamp(
            Math.round(hex.cx + Math.cos(angle) * maxDist * 0.95),
            0,
            w - 1,
          );
          sy = clamp(
            Math.round(hex.cy + Math.sin(angle) * maxDist * 0.95),
            0,
            h - 1,
          );
        }

        const si = (sy * w + sx) * 4;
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
