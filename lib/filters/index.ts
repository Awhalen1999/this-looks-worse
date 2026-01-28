import { resizeToFit } from "./utils";
import { filters } from "./definitions";
import type { FilterDef } from "./types";

export { filters };
export type { FilterDef } from "./types";
export * from "./utils";

export function getFilter(id: string): FilterDef | undefined {
  return filters.find((f) => f.id === id);
}

/**
 * Run a single filter on a source image and return a data URL for display/download.
 * All processing is done in-memory; no server or storage.
 * Returns a Promise to support async filters (like background removal).
 */
export async function runFilter(
  source: HTMLImageElement,
  filterId: string,
  maxDim: number = 800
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
  await filter.apply(ctx, width, height);
  return canvas.toDataURL("image/png");
}
