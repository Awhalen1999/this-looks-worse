export type FilterDef = {
  id: string;
  name: string;
  /** Hex color for this filter's frame background. One color per filter. */
  frameColor: string;
  /** Whether this filter needs the background-removed foreground image. */
  needsForeground?: boolean;
  apply: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    foreground?: ImageBitmap
  ) => void | Promise<void>;
};
