/**
 * 1-Tap "Save Clinic Contact" generator for Aarogya Dental & Implant Studio.
 * Builds a standards-compliant vCard 3.0 (RFC 2426) document from the live
 * clinic profile and triggers a clean `blob:` download compatible with
 * Android and iOS Safari/Chrome.
 *
 * Kept dependency-free so both main-site CTAs and the Review Shield can
 * import it without circular dependencies on the UI tree.
 */

import type { ClinicProfile } from "@/lib/clinicStore";
import {
  buildSafeTelHref,
  sanitizeStoredText,
} from "@/lib/security";

/** Escape a single vCard 3.0 text value per RFC 2426 3.2.3. */
function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/** Build the vCard 3.0 ADR property (PO box, ext, street, city, state, zip). */
function buildAdrValue(profile: ClinicProfile): string {
  const street = sanitizeStoredText(profile.address, 200);
  const cityPart = profile.locationShort.trim();
  // Nagpur addresses keep the PIN code embedded in the city label.
  const zipMatch = cityPart.match(/\b(\d{6})\b/);
  const state = "Maharashtra";
  const zip = zipMatch ? zipMatch[1] : "440010";
  const city =
    zipMatch && cityPart.toLowerCase().includes(zipMatch[1])
      ? cityPart.replace(zipMatch[1], "").replace(/,\s*$/g, "").trim() ||
        "Nagpur"
      : cityPart.toLowerCase().includes("nagpur")
        ? "Nagpur"
        : "Nagpur";

  return escapeVCardValue(
    ["", "", street, city, state, zip, "IN"].join(","),
  );
}

/**
 * Generate a fully-escaped, CRLF-terminated vCard 3.0 string for a clinic
 * profile. Fields are sanitized before embedding so live admin edits can
 * never break the card structure.
 *
 * @param origin Optional explicit origin for the `URL:` line. Defaults to
 * the caller's browser origin; server-side callers may pass one explicitly.
 */
export function buildClinicVCard(
  profile: ClinicProfile,
  origin?: string,
): string {
  const clinicName =
    sanitizeStoredText(profile.clinicName, 60) || "Clinic";
  const clinicFullName =
    sanitizeStoredText(profile.clinicFullName, 100) || clinicName;
  const doctorName =
    sanitizeStoredText(profile.doctorName, 80) || clinicName;
  const telHref = buildSafeTelHref(profile.phoneDisplay) ?? "tel:";
  const rawTel = telHref.replace(/^tel:/, "");

  // Pull the OPD windows out of the timings string for a compact NOTE.
  const timings = sanitizeStoredText(profile.timings, 120);
  const mapsUrl = profile.googleMapsUrl || "";

  const note = [
    timings,
    profile.sundayNote ? `Sunday: ${sanitizeStoredText(profile.sundayNote, 120)}` : "",
    mapsUrl ? `Map: ${mapsUrl}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  // RFC 2426 vCard 3.0, escaped and CRLF-joined.
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCardValue(clinicName)}`,
    `N:${doctorName.split(" ").slice(0, 2).map(escapeVCardValue).join(";")}`,
    `ORG:${escapeVCardValue(clinicFullName)}`,
    `TEL;TYPE=WORK,VOICE:${rawTel}`,
    `ADR;TYPE=WORK:${buildAdrValue(profile)}`,
    `URL:${escapeVCardValue(
      origin ??
        (typeof window !== "undefined"
          ? window.location.origin
          : "https://aarogyadental.example"),
    )}`,
    note ? `NOTE:${escapeVCardValue(note)}` : "",
    `TITLE:${escapeVCardValue(sanitizeStoredText(profile.doctorQualification, 100))}`,
    "END:VCARD",
  ].filter(Boolean);

  return lines.join("\r\n") + "\r\n";
}

/** Derive a filesystem-safe slug from a clinic name. */
function slugifyClinicName(name: string): string {
  const cleaned = sanitizeStoredText(name, 60);
  const slug = cleaned
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "clinic-contact";
}

/**
 * Trigger a clean `blob:` download of the clinic contact `.vcf` file.
 * Uses an off-DOM `<a download>` so no DOM node is left behind, and
 * `revokeObjectURL` is scheduled to avoid retaining the blob handle.
 */
export function downloadClinicVCard(profile: ClinicProfile): void {
  if (typeof window === "undefined") return;

  const vcf = buildClinicVCard(profile);
  const blob = new Blob([vcf], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const filename = `${slugifyClinicName(profile.clinicName)}.vcf`;

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();

  // Detach and release the object URL on the next tick so the download
  // handoff to the OS file manager has already captured the blob.
  window.setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 0);
}
