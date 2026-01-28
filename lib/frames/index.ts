export { frames } from "./definitions";
export type { Frame } from "./types";

import { frames } from "./definitions";

/** Check if any frame needs the background-removed foreground. */
export function anyFrameNeedsForeground(): boolean {
  return frames.some((f) => f.needsForeground);
}
