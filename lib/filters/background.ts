import { removeBackground } from "@imgly/background-removal";

/**
 * Removes background from a canvas and returns the foreground as an ImageBitmap.
 * This can be cached and reused across multiple background-swap filters.
 */
export async function extractForeground(
  canvas: HTMLCanvasElement
): Promise<ImageBitmap> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) reject(new Error("Failed to create blob from canvas"));
      else resolve(b);
    }, "image/png");
  });

  const resultBlob = await removeBackground(blob);
  return createImageBitmap(resultBlob);
}

/**
 * Draws a foreground image onto a canvas with a solid color background.
 */
export function compositeOnColor(
  ctx: CanvasRenderingContext2D,
  foreground: ImageBitmap,
  color: string,
  width: number,
  height: number
): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(foreground, 0, 0, width, height);
}

/**
 * Draws a foreground image onto a canvas with an image background.
 * The background image is loaded from the given URL and scaled to cover the canvas.
 */
export async function compositeOnImage(
  ctx: CanvasRenderingContext2D,
  foreground: ImageBitmap,
  bgUrl: string,
  width: number,
  height: number
): Promise<void> {
  const bgImg = new Image();
  bgImg.src = bgUrl;
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Background image load timeout")),
      10000
    );
    bgImg.onload = () => {
      clearTimeout(timeout);
      resolve();
    };
    bgImg.onerror = () => {
      clearTimeout(timeout);
      reject(new Error("Failed to load background image"));
    };
  });
  ctx.drawImage(bgImg, 0, 0, width, height);
  ctx.drawImage(foreground, 0, 0, width, height);
}
