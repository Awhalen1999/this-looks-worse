export type FilterDef = {
  id: string;
  name: string;
  apply: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
};
