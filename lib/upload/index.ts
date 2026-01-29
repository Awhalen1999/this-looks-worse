export const STORAGE_KEY = "cookedphoto_source";

// sessionStorage limit is ~5MB, and base64 adds ~33% overhead
export const MAX_FILE_SIZE_MB = 3;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * Check if a drag event contains a valid droppable image file
 */
export function isDroppableImage(e: DragEvent | React.DragEvent): boolean {
  const items = e.dataTransfer?.items;
  if (!items?.length) return false;
  const files = Array.from(items).filter((i) => i.kind === "file");
  if (!files.length) return false;
  return files.some((f) => f.type.startsWith("image/"));
}

/**
 * Check if a drag event contains any files
 */
export function hasDraggedFiles(e: DragEvent | React.DragEvent): boolean {
  return e.dataTransfer?.types.includes("Files") ?? false;
}
