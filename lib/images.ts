import { limits } from "./limits";

/** Scales dimensions down so the longest edge is at most `maxEdge`. Never scales up. */
export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Returns an error message when the picked file can't be used, or null when it's fine. */
export function checkPickedImage(file: { type: string; size: number }): string | null {
  if (!file.type.startsWith("image/")) return "That file isn't a photo. Pick an image.";
  if (file.size > limits.photoPickMaxBytes) {
    return `That photo is too big. Pick one under ${Math.round(limits.photoPickMaxBytes / (1024 * 1024))} MB.`;
  }
  return null;
}

export type ProcessedImage = { blob: Blob; width: number; height: number };

/**
 * Decodes a photo (honoring its EXIF rotation), resizes it, and re-encodes it as JPEG.
 * Redrawing on a canvas also drops EXIF metadata such as GPS location (ARCHITECTURE 5.6).
 * Browser only.
 */
export async function resizeToJpeg(file: File, maxEdge: number, quality = 0.82): Promise<ProcessedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { width, height } = fitWithin(bitmap.width, bitmap.height, maxEdge);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't process images.");
  // White behind transparent PNGs, since JPEG has no transparency.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("Couldn't prepare that photo.");
  return { blob, width, height };
}
