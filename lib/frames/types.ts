/**
 * A Frame is a presentation unit - it defines what content to show
 * and how to display it (background color, name, etc.)
 *
 * The content can be anything: a filtered image, an image with text,
 * a CSS-styled mockup, etc. The page just renders frames without
 * knowing what's inside them.
 */
export type Frame = {
  id: string;
  name: string;
  backgroundColor: string;
  /**
   * Renders the content for this frame.
   * Returns a data URL for the content (image/canvas result).
   * The page will display this at max 75% viewport size.
   */
  renderContent: (
    source: HTMLImageElement,
    foreground?: ImageBitmap
  ) => Promise<string | null>;
  /** Whether this frame needs the background-removed foreground. */
  needsForeground?: boolean;
};
