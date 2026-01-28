import { resizeToFit } from "./utils";
import { filters } from "./definitions";
import type { Filter } from "./types";

export { filters };
export type { Filter } from "./types";
export { extractForeground } from "./background";
export * from "./utils";

export function getFilter(id: string): Filter | undefined {
  return filters.find((f) => f.id === id);
}

/** Check if any filter needs the background-removed foreground. */
export function anyFilterNeedsForeground(filterIds?: string[]): boolean {
  if (filterIds) {
    return filterIds.some((id) => getFilter(id)?.needsForeground);
  }
  return filters.some((f) => f.needsForeground);
}

/**
 * Apply a filter to a source image and return the result as a data URL.
 */
export async function applyFilter(
  source: HTMLImageElement,
  filterId: string,
  maxDim: number = 800,
  foreground?: ImageBitmap
): Promise<string | null> {
  const filter = getFilter(filterId);
  if (!filter) return null;

  const { width, height } = resizeToFit(
    source.naturalWidth,
    source.naturalHeight,
    maxDim
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(source, 0, 0, width, height);
  await filter.apply(ctx, width, height, foreground);
  return canvas.toDataURL("image/png");
}
