import type { FilterDef } from "./types";
import { getImageData, putImageData, clamp } from "./utils";

/**
 * Factory for a filter definition. Each filter has id, display name,
 * a frame color (used on the /worse page), and an apply function.
 */
function def(
  id: string,
  name: string,
  frameColor: string,
  apply: FilterDef["apply"]
): FilterDef {
  return { id, name, frameColor, apply };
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

  def("duotone-blue", "Duotone Blue", "#2563eb", (ctx, w, h) => {
    void w;
    void h;
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] + d[i + 1] + d[i + 2]) / 3 / 255;
      const t = l < 0.5 ? l * 2 : 1;
      d[i] = Math.round(20 + (255 - 20) * (1 - t));
      d[i + 1] = Math.round(80 + (200 - 80) * (1 - t));
      d[i + 2] = 220;
      d[i + 3] = 255;
    }
    putImageData(ctx, data);
  }),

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
      d[i] =
        (Math.floor((d[i] / 256) * levels) / (levels - 1)) * 255;
      d[i + 1] =
        (Math.floor((d[i + 1] / 256) * levels) / (levels - 1)) * 255;
      d[i + 2] =
        (Math.floor((d[i + 2] / 256) * levels) / (levels - 1)) * 255;
    }
    putImageData(ctx, data);
  }),

  def("pixelate", "Pixelate", "#16a34a", (ctx, w, h) => {
    const size = Math.max(4, Math.min(w, h) / 32);
    const data = getImageData(ctx);
    const d = data.data;
    const half = Math.floor(size / 2);
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        const cx = Math.min(x + half, w - 1);
        const cy = Math.min(y + half, h - 1);
        const i = (cy * w + cx) * 4;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        for (let dy = 0; dy < size && y + dy < h; dy++) {
          for (let dx = 0; dx < size && x + dx < w; dx++) {
            const j = ((y + dy) * w + (x + dx)) * 4;
            d[j] = r;
            d[j + 1] = g;
            d[j + 2] = b;
          }
        }
      }
    }
    putImageData(ctx, data);
  }),

  def("solarize", "Solarize", "#f59e0b", (ctx, w, h) => {
    void w;
    void h;
    const data = getImageData(ctx);
    const d = data.data;
    const thresh = 128;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = d[i] > thresh ? 255 - d[i] : d[i];
      d[i + 1] = d[i + 1] > thresh ? 255 - d[i + 1] : d[i + 1];
      d[i + 2] = d[i + 2] > thresh ? 255 - d[i + 2] : d[i + 2];
    }
    putImageData(ctx, data);
  }),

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

  def("ascii", "ASCII Art", "#0f172a", (ctx, w, h) => {
    const chars =
      " .'`^\",:;Il!i><~+_-?][}{1)(|/\\tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
    const data = getImageData(ctx);
    const d = data.data;
    const cellW = Math.max(2, Math.floor(w / 120));
    const cellH = cellW * 2;
    const outW = Math.ceil(w / cellW);
    const outH = Math.ceil(h / cellH);
    const canvas = document.createElement("canvas");
    canvas.width = outW * (cellW * 0.6);
    canvas.height = outH * cellH;
    const octx = canvas.getContext("2d")!;
    octx.fillStyle = "#0a0a0a";
    octx.fillRect(0, 0, canvas.width, canvas.height);
    octx.font = `${cellH * 0.9}px monospace`;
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
        const lum = n ? sum / n / 255 : 0;
        const idx = Math.floor((1 - lum) * (chars.length - 1));
        const ch = chars[clamp(idx, 0, chars.length - 1)];
        octx.fillText(ch, ox * cellW * 0.6, (oy + 1) * cellH);
      }
    }
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);
  }),

  def("glitch-slice", "Glitch Slices", "#06b6d4", (ctx, w, h) => {
    void w;
    void h;
    const data = getImageData(ctx);
    const d = data.data;
    const sliceH = 4;
    const out = new Uint8ClampedArray(d.length);
    out.set(d);
    for (let y = 0; y < h; y += sliceH) {
      const offset = (Math.random() - 0.5) * 20;
      const dx = Math.round(offset);
      for (let dy = 0; dy < sliceH && y + dy < h; dy++) {
        for (let x = 0; x < w; x++) {
          const sx = clamp(x + dx, 0, w - 1);
          const si = ((y + dy) * w + sx) * 4;
          const oi = ((y + dy) * w + x) * 4;
          out[oi] = d[si];
          out[oi + 1] = d[si + 1];
          out[oi + 2] = d[si + 2];
          out[oi + 3] = d[si + 3];
        }
      }
    }
    putImageData(ctx, new ImageData(out, w, h));
  }),
];
