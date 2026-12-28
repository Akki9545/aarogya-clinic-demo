import { useId } from "react";

/** Props for the geometric Aarogya Dental monogram artwork. */
export interface BrandMarkProps {
  /** Optional Tailwind sizing and layout classes. Defaults to 32px square. */
  className?: string;
}

/**
 * Custom geometric dental crown and medical cross monogram for Aarogya Dental.
 * Rendered as brand artwork (not UI chrome) using vibrant cyan-teal gradients.
 */
export function BrandMark({ className = "h-8 w-8" }: BrandMarkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`bm-bg-${uid}`} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id={`bm-sheen-${uid}`} x1="0" y1="0" x2="0" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="34" height="34" rx="10" fill={`url(#bm-bg-${uid})`} />
      <rect x="1" y="1" width="34" height="17" rx="10" fill={`url(#bm-sheen-${uid})`} />
      {/* Stylized tooth-crown outer contour */}
      <path
        d="M11.2 14.2C11.2 10.6 13.7 8.4 16.4 8.4C17.2 8.4 17.6 8.8 18 8.8C18.4 8.8 18.8 8.4 19.6 8.4C22.3 8.4 24.8 10.6 24.8 14.2C24.8 17.8 23.1 20.6 22.1 25.1C21.8 26.6 20.8 27.6 19.6 27.6C18.6 27.6 18.4 25.4 18 23.6C17.6 25.4 17.4 27.6 16.4 27.6C15.2 27.6 14.2 26.6 13.9 25.1C12.9 20.6 11.2 17.8 11.2 14.2Z"
        fill="#FFFFFF"
        fillOpacity="0.16"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Centered geometric medical cross */}
      <path
        d="M18 12.2V19.4M14.4 15.8H21.6"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Live clinical emerald indicator node */}
      <circle cx="27.2" cy="8.8" r="3" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.4" />
    </svg>
  );
}
