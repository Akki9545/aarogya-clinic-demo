/**
 * Client-side ECC-H QR code generation, domain sanitization, and HD PNG /
 * vector SVG download helpers powered by the `qrcode` package.
 *
 * Kept pure (no React) so admin printable assets stay cleanly separated from
 * the existing lightweight ECC-M rate card generator in `lib/qr.ts`.
 */

import QRCode from "qrcode";

/** Supported downloadable QR asset types inside the admin Setup tab. */
export type QrAssetKind = "booking" | "review" | "care";

/** Print-grade QR rendering defaults shared across previews and downloads. */
export const QR_PRINT_DEFAULTS = {
  /** High-resolution square PNG export dimension in pixels. */
  pngSize: 1024,
  /** Quiet-zone border width in QR modules (ISO standard recommends 4). */
  quietZoneModules: 4,
  /** Highest ISO/IEC 18004 error correction level (~30% damage recovery). */
  errorCorrectionLevel: "H" as const,
  /** High-contrast dark slate module ink for reliable optical scanning. */
  darkColor: "#0F172A",
  /** Pure white background ink for maximum scanner contrast on print. */
  lightColor: "#FFFFFF",
} as const;

/** Static metadata for one auto-synced clinic QR asset. */
export interface QrAssetSpec {
  /** Stable asset kind identifier. */
  kind: QrAssetKind;
  /** Full card title displayed inside the admin QR preview grid. */
  title: string;
  /** Compact explanation of where the QR routes patients. */
  subtitle: string;
  /** Route suffix appended to the sanitized active base URL. */
  path: string;
  /** Short badge label describing the printed target surface. */
  surfaceTag: string;
}

/** Ordered list of the 3 live auto-synced QR codes generated in `/admin`. */
export const QR_ASSET_SPECS: readonly QrAssetSpec[] = [
  {
    kind: "booking",
    title: "Booking & 3-Language Rate Card QR",
    subtitle: "Opens instant slot booking and the EN / MR / HI fee schedule.",
    path: "/#book",
    surfaceTag: "Standee Block 1",
  },
  {
    kind: "review",
    title: "Smart Google Review Shield QR",
    subtitle: "Routes 4–5 star ratings to Google and 1–3 star feedback privately.",
    path: "/review",
    surfaceTag: "Standee Block 2",
  },
  {
    kind: "care",
    title: "3-Language Post-Op Care QR (For Rx Stickers)",
    subtitle: "Opens recovery steps in English, Marathi, and Hindi on prescriptions.",
    path: "/care",
    surfaceTag: "Rx Stickers",
  },
] as const;

/** Precomputed compact SVG geometry for rendering an ECC-H QR code inline. */
export interface QrVectorGeometry {
  /** Matrix dimension in modules (excluding quiet zone). */
  size: number;
  /** Run-length-encoded SVG path string (`M x y h w v 1 h -w z`). */
  path: string;
}

/** Result returned by `sanitizeQrBaseUrl` for live input validation. */
export type BaseUrlValidationResult =
  | {
      ok: true;
      url: string;
      upgradedFromHttp: boolean;
    }
  | {
      ok: false;
      error: string;
    };

/** Validate a hostname as a real public domain (e.g. `smile32dental.in`). */
function isValidDomainHostname(hostname: string): boolean {
  if (!hostname || hostname.length > 253) return false;
  if (hostname.startsWith(".") || hostname.endsWith(".") || hostname.includes("..")) {
    return false;
  }
  const labels = hostname.split(".");
  if (labels.length < 2) return false;
  const labelPattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  if (!labels.every((label) => labelPattern.test(label))) return false;
  const tld = labels[labels.length - 1];
  return /^[a-z]{2,63}$/i.test(tld);
}

/**
 * Strip trailing slashes from a URL string safely (without regex backtracking).
 */
export function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charCodeAt(end - 1) === 47) {
    end -= 1;
  }
  return value.slice(0, end);
}

/**
 * Sanitize and validate a user-entered custom live domain override.
 * - Accepts bare domains (`smile32dental.in`) by prepending `https://`.
 * - Upgrades `http://` inputs to `https://` and flags `upgradedFromHttp`.
 * - Rejects non-HTTP(S) schemes, credentials, invalid hosts, and malformed URLs.
 * - Strips query strings, hashes, and trailing slashes.
 */
export function sanitizeQrBaseUrl(rawInput: string): BaseUrlValidationResult {
  const cleaned = rawInput.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!cleaned) {
    return { ok: false, error: "Enter a domain such as https://smile32dental.in." };
  }

  let candidate = cleaned;
  let upgradedFromHttp = false;

  if (/^http:\/\//i.test(candidate)) {
    candidate = `https://${candidate.slice(7)}`;
    upgradedFromHttp = true;
  } else if (/^https:\/\//i.test(candidate)) {
    candidate = `https://${candidate.slice(8)}`;
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(candidate)) {
    return {
      ok: false,
      error: "Only https:// web domains are allowed.",
    };
  } else {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: "Enter a valid live domain (for example https://smile32dental.in).",
    };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "QR base URL must use https://." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "Domain cannot include login credentials." };
  }
  if (!isValidDomainHostname(parsed.hostname)) {
    return {
      ok: false,
      error: "Enter a valid domain name (for example https://smile32dental.in).",
    };
  }

  const normalizedPath = stripTrailingSlashes(parsed.pathname);
  const url = `${parsed.origin}${normalizedPath}`;
  return { ok: true, url, upgradedFromHttp };
}

/**
 * Derive a filesystem-safe lowercase clinic slug for QR download filenames.
 * Falls back to `"clinic"` when the clinic name contains no ASCII letters/digits.
 */
export function slugifyClinicName(clinicName: string): string {
  const slug = clinicName
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return slug || "clinic";
}

/**
 * Construct the standardized downloadable filename:
 * `<clinic-slug>-<type>-qr.<ext>`.
 */
export function buildQrFilename(
  clinicName: string,
  kind: QrAssetKind,
  extension: "png" | "svg",
): string {
  return `${slugifyClinicName(clinicName)}-${kind}-qr.${extension}`;
}

/**
 * Synchronously build compact run-length-encoded SVG path geometry for an
 * ISO/IEC 18004 QR code at Error Correction Level H.
 */
export function buildQrVectorGeometry(payload: string): QrVectorGeometry {
  const qr = QRCode.create(payload, {
    errorCorrectionLevel: QR_PRINT_DEFAULTS.errorCorrectionLevel,
  });
  const size = qr.modules.size;
  const parts: string[] = [];

  for (let row = 0; row < size; row += 1) {
    let runStart = -1;
    for (let col = 0; col <= size; col += 1) {
      const isDark = col < size && qr.modules.get(row, col) !== 0;
      if (isDark && runStart === -1) {
        runStart = col;
      } else if (!isDark && runStart !== -1) {
        const width = col - runStart;
        parts.push(`M${runStart} ${row}h${width}v1h-${width}z`);
        runStart = -1;
      }
    }
  }

  return { size, path: parts.join("") };
}

/** Trigger a browser file download for a generated Blob and clean up memory. */
function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1500);
}

/**
 * Render and download a crisp 1024x1024px white-background ECC-H PNG QR code.
 */
export async function downloadQrPng(
  payload: string,
  filename: string,
): Promise<void> {
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, payload, {
    errorCorrectionLevel: QR_PRINT_DEFAULTS.errorCorrectionLevel,
    margin: QR_PRINT_DEFAULTS.quietZoneModules,
    width: QR_PRINT_DEFAULTS.pngSize,
    color: {
      dark: QR_PRINT_DEFAULTS.darkColor,
      light: QR_PRINT_DEFAULTS.lightColor,
    },
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error("Could not encode QR PNG image."));
        }
      },
      "image/png",
      1,
    );
  });

  triggerBlobDownload(blob, filename);
}

/**
 * Render and download a print-ready vector SVG QR code at ECC-H with white
 * background and quiet zone margin for Canva, Illustrator, or print shops.
 */
export async function downloadQrSvg(
  payload: string,
  filename: string,
): Promise<void> {
  const rawSvg = await QRCode.toString(payload, {
    type: "svg",
    errorCorrectionLevel: QR_PRINT_DEFAULTS.errorCorrectionLevel,
    margin: QR_PRINT_DEFAULTS.quietZoneModules,
    width: QR_PRINT_DEFAULTS.pngSize,
    color: {
      dark: QR_PRINT_DEFAULTS.darkColor,
      light: QR_PRINT_DEFAULTS.lightColor,
    },
  });

  const crispSvg = rawSvg.includes("shape-rendering=")
    ? rawSvg
    : rawSvg.replace("<svg ", '<svg shape-rendering="crispEdges" ');

  const blob = new Blob([crispSvg], { type: "image/svg+xml;charset=utf-8" });
  triggerBlobDownload(blob, filename);
}
