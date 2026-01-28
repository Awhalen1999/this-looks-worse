import { resizeToFit } from "./utils";
import { filters } from "./definitions";
import type { FilterDef } from "./types";
export { extractForeground } from "./background";

export { filters };
export type { FilterDef } from "./types";
export * from "./utils";

export function getFilter(id: string): FilterDef | undefined {
  return filters.find((f) => f.id === id);
}

/** Check if any filter needs the background-removed foreground. */
export function anyFilterNeedsForeground(): boolean {
  return filters.some((f) => f.needsForeground);
}

/**
 * Run a single filter on a source image and return a data URL for display/download.
 * All processing is done in-memory; no server or storage.
 * Returns a Promise to support async filters (like background removal).
 *
 * @param foreground - Optional pre-computed background-removed foreground image.
 *                     Pass this for filters that have needsForeground=true.
 */
export async function runFilter(
  source: HTMLImageElement,
  filterId: string,
  maxDim: number = 800,
  foreground?: ImageBitmap
): Promise<string | null> {
  const filter = getFilter(filterId);
  if (!filter) return null;

  const { width, height } = resizeToFit(source.naturalWidth, source.naturalHeight, maxDim);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(source, 0, 0, width, height);
  await filter.apply(ctx, width, height, foreground);
  return canvas.toDataURL("image/png");
}
