import type { FilterDef } from "./types";
import {
  getImageData,
  putImageData,
  addNoise,
  clamp,
  rgbToHsl,
  hslToRgb,
  MAX_CANVAS_DIM,
} from "./utils";

function def(id: string, name: string, apply: FilterDef["apply"]): FilterDef {
  return { id, name, apply };
}

export const filters: FilterDef[] = [
  def("invert", "Invert", (ctx, w, h) => {
    const d = getImageData(ctx).data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
    putImageData(ctx, new ImageData(d, w, h));
  }),

  def("grayscale", "Grayscale", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      d[i] = d[i + 1] = d[i + 2] = g;
    }
    putImageData(ctx, data);
  }),

  def("duotone-blue", "Duotone Blue", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] + d[i + 1] + d[i + 2]) / 3 / 255;
      const t = l < 0.5 ? l * 2 : 1;
      d[i] = Math.round(20 + (255 - 20) * (1 - t));
      d[i + 1] = Math.round(80 + (200 - 80) * (1 - t));
      d[i + 2] = Math.round(220);
      d[i + 3] = 255;
    }
    putImageData(ctx, data);
  }),

  def("duotone-red", "Duotone Red", (ctx, w, h) => {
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

  def("duotone-green", "Duotone Green", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] + d[i + 1] + d[i + 2]) / 3 / 255;
      const t = l < 0.5 ? l * 2 : 1;
      d[i] = Math.round(30 + (180 - 30) * (1 - t));
      d[i + 1] = 200;
      d[i + 2] = Math.round(80 + (160 - 80) * (1 - t));
    }
    putImageData(ctx, data);
  }),

  def("posterize", "Posterize", (ctx, w, h) => {
    const levels = 4;
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.floor(d[i] / 256 * levels) / (levels - 1) * 255;
      d[i + 1] = Math.floor(d[i + 1] / 256 * levels) / (levels - 1) * 255;
      d[i + 2] = Math.floor(d[i + 2] / 256 * levels) / (levels - 1) * 255;
    }
    putImageData(ctx, data);
  }),

  def("posterize-2", "Posterize 2 Colors", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = (d[i] + d[i + 1] + d[i + 2]) / 3;
      const v = g > 127 ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    putImageData(ctx, data);
  }),

  def("threshold", "Threshold", (ctx, w, h) => {
    const thresh = 128;
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = (d[i] + d[i + 1] + d[i + 2]) / 3;
      const v = g >= thresh ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    putImageData(ctx, data);
  }),

  def("noise-heavy", "Heavy Noise", (ctx, w, h) => {
    const data = getImageData(ctx);
    putImageData(ctx, addNoise(data, 80));
  }),

  def("noise-grain", "Film Grain", (ctx, w, h) => {
    const data = getImageData(ctx);
    putImageData(ctx, addNoise(data, 25));
  }),

  def("pixelate", "Pixelate", (ctx, w, h) => {
    const size = Math.max(4, Math.min(w, h) / 32);
    const data = getImageData(ctx);
    const d = data.data;
    const half = Math.floor(size / 2);
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        const cx = Math.min(x + half, w - 1);
        const cy = Math.min(y + half, h - 1);
        const i = (cy * w + cx) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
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

  def("pixelate-chunky", "Chunky Pixelate", (ctx, w, h) => {
    const size = Math.max(12, Math.min(w, h) / 12);
    const data = getImageData(ctx);
    const d = data.data;
    const half = Math.floor(size / 2);
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        const cx = Math.min(x + half, w - 1);
        const cy = Math.min(y + half, h - 1);
        const i = (cy * w + cx) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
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

  def("blur-heavy", "Heavy Blur", (ctx, w, h) => {
    const r = 8;
    const src = getImageData(ctx);
    const out = new ImageData(w, h);
    const s = src.data;
    const o = out.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let rSum = 0, gSum = 0, bSum = 0, aSum = 0, n = 0;
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const nx = clamp(x + dx, 0, w - 1);
            const ny = clamp(y + dy, 0, h - 1);
            const i = (ny * w + nx) * 4;
            rSum += s[i];
            gSum += s[i + 1];
            bSum += s[i + 2];
            aSum += s[i + 3];
            n++;
          }
        }
        const j = (y * w + x) * 4;
        o[j] = rSum / n;
        o[j + 1] = gSum / n;
        o[j + 2] = bSum / n;
        o[j + 3] = aSum / n;
      }
    }
    putImageData(ctx, out);
  }),

  def("scanlines", "Scanlines", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const step = 4;
    const darken = 0.6;
    for (let y = 0; y < h; y++) {
      if (y % step === 0) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          d[i] *= darken;
          d[i + 1] *= darken;
          d[i + 2] *= darken;
        }
      }
    }
    putImageData(ctx, data);
  }),

  def("glitch-rgb", "RGB Glitch", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const shift = 6;
    const out = new Uint8ClampedArray(d.length);
    out.set(d);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const xr = clamp(x + (y % 3 === 0 ? shift : 0), 0, w - 1);
        const xb = clamp(x + (y % 3 === 1 ? -shift : 0), 0, w - 1);
        const jr = (y * w + xr) * 4;
        const jb = (y * w + xb) * 4;
        out[i] = d[jr];
        out[i + 1] = d[i + 1];
        out[i + 2] = d[jb + 2];
      }
    }
    putImageData(ctx, new ImageData(out, w, h));
  }),

  def("chromatic-aberration", "Chromatic Aberration", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const off = 4;
    const out = new Uint8ClampedArray(d.length);
    out.set(d);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const xl = clamp(x - off, 0, w - 1);
        const xr = clamp(x + off, 0, w - 1);
        out[i] = d[(y * w + xl) * 4];
        out[i + 1] = d[i + 1];
        out[i + 2] = d[(y * w + xr) * 4 + 2];
      }
    }
    putImageData(ctx, new ImageData(out, w, h));
  }),

  def("rgb-split", "RGB Split", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const dx = 5;
    const out = new Uint8ClampedArray(d.length);
    out.fill(0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const x0 = clamp(x - dx, 0, w - 1);
        const x2 = clamp(x + dx, 0, w - 1);
        out[i] = d[(y * w + x0) * 4];
        out[i + 1] = d[i + 1];
        out[i + 2] = d[(y * w + x2) * 4 + 2];
        out[i + 3] = d[i + 3];
      }
    }
    putImageData(ctx, new ImageData(out, w, h));
  }),

  def("hue-shift", "Hue Shift", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const shift = 90;
    for (let i = 0; i < d.length; i += 4) {
      const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
      const [r, g, b] = hslToRgb((h + shift) % 360, s, l);
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
    putImageData(ctx, data);
  }),

  def("solarize", "Solarize", (ctx, w, h) => {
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

  def("edge-detect", "Edge Detect", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const out = new Uint8ClampedArray(d.length);
    const kx = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
    const ky = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        let gx = 0, gy = 0;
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

  def("dither-bayer", "Bayer Dither", (ctx, w, h) => {
    const bayer = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ].flat();
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = (d[i] + d[i + 1] + d[i + 2]) / 3;
      const x = (i / 4) % w;
      const y = Math.floor(i / 4 / w);
      const thresh = (bayer[(y % 4) * 4 + (x % 4)] / 16) * 255;
      const v = g > thresh ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    putImageData(ctx, data);
  }),

  def("vignette", "Vignette", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const cx = w / 2, cy = h / 2;
    const r = Math.max(w, h) * 0.6;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
        const t = Math.max(0, 1 - dist / r);
        const factor = 0.3 + 0.7 * t;
        const i = (y * w + x) * 4;
        d[i] *= factor;
        d[i + 1] *= factor;
        d[i + 2] *= factor;
      }
    }
    putImageData(ctx, data);
  }),

  def("crushed-blacks", "Crushed Blacks", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const lift = 40;
    const mult = 1.3;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = clamp((d[i] - lift) * mult, 0, 255);
      d[i + 1] = clamp((d[i + 1] - lift) * mult, 0, 255);
      d[i + 2] = clamp((d[i + 2] - lift) * mult, 0, 255);
    }
    putImageData(ctx, data);
  }),

  def("blown-highlights", "Blown Highlights", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const knee = 180;
    const mult = 1.4;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] > knee ? clamp((d[i] - knee) * mult + knee, 0, 255) : d[i];
      const g = d[i + 1] > knee ? clamp((d[i + 1] - knee) * mult + knee, 0, 255) : d[i + 1];
      const b = d[i + 2] > knee ? clamp((d[i + 2] - knee) * mult + knee, 0, 255) : d[i + 2];
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
    putImageData(ctx, data);
  }),

  def("kaleidoscope", "Kaleidoscope", (ctx, w, h) => {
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

  def("ascii", "ASCII Art", (ctx, w, h) => {
    const chars = " .'`^\",:;Il!i><~+_-?][}{1)(|/\\tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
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

  def("green-tint", "Green / Magenta Tint", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = clamp(d[i] * 0.9, 0, 255);
      d[i + 1] = clamp(d[i + 1] * 1.15, 0, 255);
      d[i + 2] = clamp(d[i + 2] * 0.85, 0, 255);
    }
    putImageData(ctx, data);
  }),

  def("cyan-orange", "Cyan / Orange", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] + d[i + 1] + d[i + 2]) / 3 / 255;
      if (l < 0.5) {
        d[i] = clamp(d[i] * 1.2, 0, 255);
        d[i + 1] = clamp(d[i + 1] * 1.1, 0, 255);
        d[i + 2] = clamp(d[i + 2] * 0.7, 0, 255);
      } else {
        d[i] = clamp(d[i] * 0.85, 0, 255);
        d[i + 1] = clamp(d[i + 1] * 0.9, 0, 255);
        d[i + 2] = clamp(d[i + 2] * 1.25, 0, 255);
      }
    }
    putImageData(ctx, data);
  }),

  def("bad-blocks", "Bad Compression Blocks", (ctx, w, h) => {
    const block = 16;
    const data = getImageData(ctx);
    const d = data.data;
    for (let by = 0; by < h; by += block) {
      for (let bx = 0; bx < w; bx += block) {
        let r = 0, g = 0, b = 0, n = 0;
        for (let dy = 0; dy < block && by + dy < h; dy++) {
          for (let dx = 0; dx < block && bx + dx < w; dx++) {
            const i = ((by + dy) * w + (bx + dx)) * 4;
            r += d[i];
            g += d[i + 1];
            b += d[i + 2];
            n++;
          }
        }
        r = Math.round(r / n);
        g = Math.round(g / n);
        b = Math.round(b / n);
        for (let dy = 0; dy < block && by + dy < h; dy++) {
          for (let dx = 0; dx < block && bx + dx < w; dx++) {
            const i = ((by + dy) * w + (bx + dx)) * 4;
            d[i] = r;
            d[i + 1] = g;
            d[i + 2] = b;
          }
        }
      }
    }
    putImageData(ctx, data);
  }),

  def("contrast-punch", "Contrast Punch", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const factor = 1.8;
    const mid = 128;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = clamp((d[i] - mid) * factor + mid, 0, 255);
      d[i + 1] = clamp((d[i + 1] - mid) * factor + mid, 0, 255);
      d[i + 2] = clamp((d[i + 2] - mid) * factor + mid, 0, 255);
    }
    putImageData(ctx, data);
  }),

  def("double-exposure", "Double Exposure", (ctx, w, h) => {
    const data = getImageData(ctx);
    const d = data.data;
    const copy = new Uint8ClampedArray(d);
    const offset = Math.min(40, Math.floor(h * 0.1));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const blend = (Math.sin((x / w) * Math.PI * 2) + 1) / 2;
        const sy = clamp(y + offset, 0, h - 1);
        const j = (sy * w + x) * 4;
        d[i] = clamp(d[i] * (1 - blend) + copy[j] * blend, 0, 255);
        d[i + 1] = clamp(d[i + 1] * (1 - blend) + copy[j + 1] * blend, 0, 255);
        d[i + 2] = clamp(d[i + 2] * (1 - blend) + copy[j + 2] * blend, 0, 255);
      }
    }
    putImageData(ctx, data);
  }),

  def("glitch-slice", "Glitch Slices", (ctx, w, h) => {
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
