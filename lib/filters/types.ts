/**
 * A pure image filter - just the transformation function.
 * No presentation concerns (name, color, etc.) belong here.
 */
export type Filter = {
  id: string;
  /** Whether this filter needs the background-removed foreground image. */
  needsForeground?: boolean;
  apply: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    foreground?: ImageBitmap
  ) => void | Promise<void>;
};
