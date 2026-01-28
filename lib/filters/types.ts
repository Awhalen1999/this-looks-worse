export type FilterDef = {
  id: string;
  name: string;
  /** Hex color for this filter's frame background. One color per filter. */
  frameColor: string;
  apply: (ctx: CanvasRenderingContext2D, width: number, height: number) => void | Promise<void>;
};
