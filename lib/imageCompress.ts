/**
 * Client-side Canvas image compression and strict image-source validation
 * utilities for the Before/After Smile Gallery.
 *
 * Keeps uploaded photos lightweight (~60-120KB) as compressed WebP/JPEG data
 * URLs so clinics can demo real patient cases locally without exhausting
 * browser `localStorage` quotas or needing a backend server.
 */

/** Strictly allowed upload MIME types for patient Before/After photos. */
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

/** Maximum raw file size allowed before client-side compression (10 MB). */
export const MAX_UPLOAD_FILE_BYTES = 10 * 1024 * 1024;

/** Maximum rendered width (in CSS pixels) after proportional downscaling. */
export const MAX_COMPRESSED_WIDTH = 900;

/** Lossy encoding quality passed to `canvas.toDataURL`. */
export const COMPRESSED_IMAGE_QUALITY = 0.72;

/** Maximum serialized data URL length permitted per single image (~350 KB). */
export const MAX_IMAGE_DATA_URL_LENGTH = 360_000;

/** Maximum URL string length permitted for pasted HTTPS image links. */
export const MAX_IMAGE_HTTPS_URL_LENGTH = 1_000;

const ALLOWED_MIME_SET = new Set<string>(ALLOWED_IMAGE_MIME_TYPES);

/** Safe raster data URL pattern (JPEG, PNG, or WebP base64 only). */
const RASTER_DATA_URL_RE =
  /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

/**
 * Validate a pasted image URL string for the Smile Gallery form.
 * Allows only credential-free `https://` URLs or base64-encoded raster
 * `data:image/(jpeg|png|webp)` URLs. Returns `null` when valid or a
 * user-facing error message when rejected.
 */
export function validatePastedSmileImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "Provide an image file or paste a valid https:// or data:image/ URL.";
  }

  if (trimmed.startsWith("data:")) {
    if (trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) {
      return "Pasted data image is too large. Upload the file instead to auto-compress it.";
    }
    if (!RASTER_DATA_URL_RE.test(trimmed)) {
      return "Only base64 JPEG, PNG, or WebP data:image/ URLs are permitted.";
    }
    return null;
  }

  if (trimmed.length > MAX_IMAGE_HTTPS_URL_LENGTH) {
    return "Image URL is too long (maximum 1,000 characters).";
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return "Only secure https:// image URLs (or compressed uploads) are allowed.";
    }
    if (parsed.username || parsed.password) {
      return "Image URLs must not contain embedded credentials.";
    }
    return null;
  } catch {
    return "Enter a valid https:// image URL or upload an image file.";
  }
}

/** Return true when `value` is a safe base64 raster data URL. */
export function isSafeRasterDataUrl(value: string): boolean {
  return (
    value.length <= MAX_IMAGE_DATA_URL_LENGTH && RASTER_DATA_URL_RE.test(value)
  );
}

/** Return true when `value` is a safe credential-free `https://` URL. */
export function isSafeHttpsImageUrl(value: string): boolean {
  if (!value || value.length > MAX_IMAGE_HTTPS_URL_LENGTH) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    return !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

/**
 * Estimate the decoded byte size of a `data:` URL (or UTF-8 byte length for
 * non-base64 data strings) for clean compression-size readouts in `/admin`.
 */
export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return 0;
  const header = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  if (header.includes(";base64")) {
    let padding = 0;
    if (payload.endsWith("==")) padding = 2;
    else if (payload.endsWith("=")) padding = 1;
    return Math.max(0, Math.floor((payload.length * 3) / 4) - padding);
  }
  return new TextEncoder().encode(payload).length;
}

/** Format a byte count into a concise KB / MB readout. */
export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Read the detected format label (`WebP`, `JPEG`, or `PNG`) from a data URL. */
export function getDataUrlFormatLabel(dataUrl: string): string {
  if (dataUrl.startsWith("data:image/webp")) return "WebP";
  if (dataUrl.startsWith("data:image/jpeg")) return "JPEG";
  if (dataUrl.startsWith("data:image/png")) return "PNG";
  if (dataUrl.startsWith("data:image/svg+xml")) return "SVG Demo";
  return "HTTPS Image";
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => {
      reject(
        new Error(
          "Could not read this image file. Please choose a valid JPG, PNG, or WebP photo.",
        ),
      );
    };
    img.src = src;
  });
}

/**
 * Validate, proportionally downscale to max width `900px`, and compress an
 * uploaded `File` to a lightweight `image/webp` data URL (falling back to
 * `image/jpeg` when WebP encoding is unavailable) at `0.72` quality.
 *
 * Strictly permits only `image/jpeg`, `image/png`, and `image/webp` up to 10 MB.
 */
export async function compressUploadedImage(file: File): Promise<string> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("Image compression is only available in the browser.");
  }

  if (!ALLOWED_MIME_SET.has(file.type)) {
    throw new Error(
      "Unsupported file type. Upload a JPG, PNG, or WebP image only.",
    );
  }

  if (file.size <= 0) {
    throw new Error("The selected image file appears to be empty.");
  }

  if (file.size > MAX_UPLOAD_FILE_BYTES) {
    throw new Error(
      `File exceeds the 10 MB limit (${formatByteSize(file.size)} selected). Choose a smaller photo.`,
    );
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(objectUrl);
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;

    if (sourceWidth <= 0 || sourceHeight <= 0) {
      throw new Error("Unable to determine image dimensions.");
    }

    const scale =
      sourceWidth > MAX_COMPRESSED_WIDTH
        ? MAX_COMPRESSED_WIDTH / sourceWidth
        : 1;
    const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Your browser could not initialize the image canvas.");
    }

    // Paint a neutral dark-slate backdrop only when flattening transparent PNGs
    // into JPEG fallback; WebP preserves alpha cleanly.
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

    const webpUrl = canvas.toDataURL("image/webp", COMPRESSED_IMAGE_QUALITY);
    if (webpUrl.startsWith("data:image/webp;base64,")) {
      return webpUrl;
    }

    // Fallback to JPEG when the browser canvas encoder lacks WebP support.
    const jpegCanvas = document.createElement("canvas");
    jpegCanvas.width = targetWidth;
    jpegCanvas.height = targetHeight;
    const jpegCtx = jpegCanvas.getContext("2d");
    if (!jpegCtx) {
      throw new Error("Your browser could not initialize the fallback canvas.");
    }
    jpegCtx.fillStyle = "#0F172A";
    jpegCtx.fillRect(0, 0, targetWidth, targetHeight);
    jpegCtx.imageSmoothingEnabled = true;
    jpegCtx.imageSmoothingQuality = "high";
    jpegCtx.drawImage(image, 0, 0, targetWidth, targetHeight);

    const jpegUrl = jpegCanvas.toDataURL("image/jpeg", COMPRESSED_IMAGE_QUALITY);
    if (!jpegUrl.startsWith("data:image/jpeg;base64,")) {
      throw new Error("Failed to compress image into WebP or JPEG format.");
    }
    return jpegUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
