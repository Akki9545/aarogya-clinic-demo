"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Contact, Download, Check } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { SPRING } from "@/lib/motion";
import { downloadClinicVCard } from "@/lib/vcard";

/** Props for the 1-tap "Save Clinic Contact" vCard download button. */
export interface SaveClinicContactButtonProps {
  /** Compact icon-only variant (no label) for tight action rows. */
  compact?: boolean;
  /** Optional extra class names applied to the button surface. */
  className?: string;
}

/**
 * Crisp glass "Save Clinic Contact" button that downloads a standards-
 * compliant `.vcf` vCard 3.0 file via a clean `blob:` URL, with a brief
 * confirmation tick after each successful save. Honors reduced motion and
 * works on both Android and iOS Safari/Chrome.
 */
export function SaveClinicContactButton({
  compact = false,
  className = "",
}: SaveClinicContactButtonProps) {
  const { profile } = useClinicStore();
  const reduced = useReducedMotion() === true;
  const [justSaved, setJustSaved] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  const handleSave = useCallback(() => {
    downloadClinicVCard(profile);
    setJustSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 2000);
  }, [profile]);

  return (
    <motion.button
      type="button"
      onClick={handleSave}
      whileTap={reduced ? undefined : { scale: 0.97 }}
      transition={SPRING.pop}
      className={`spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold ${className}`}
      style={{
        backgroundColor: "var(--surface-inset-bg)",
        borderTop: "1px solid var(--surface-hairline)",
        boxShadow: "var(--surface-inset-shadow)",
        color: justSaved ? "var(--accent-emerald)" : "var(--text-primary)",
      }}
      aria-label="Save clinic contact to your phone"
    >
      {justSaved ? (
        <Check size={15} strokeWidth={2.4} aria-hidden="true" />
      ) : compact ? (
        <Contact size={16} strokeWidth={2.1} aria-hidden="true" />
      ) : (
        <>
          <Contact
            size={17}
            strokeWidth={2.1}
            style={{ color: "var(--accent-emerald)" }}
            aria-hidden="true"
          />
          <span>Save Clinic Contact</span>
          <Download
            size={13}
            strokeWidth={2}
            style={{ color: "var(--text-tertiary)" }}
            aria-hidden="true"
          />
        </>
      )}
    </motion.button>
  );
}
