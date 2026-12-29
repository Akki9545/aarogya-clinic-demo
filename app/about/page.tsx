import type { Metadata } from "next";
import { AboutClinicPage } from "@/components/AboutClinicPage";
import { STUDIO_LOCATION } from "@/lib/booking";
import { CLINIC_INFO } from "@/lib/clinic";
import { COMPLIANCE_META } from "@/lib/rates";
import { DOCTOR_CREDENTIALS } from "@/lib/treatments";
import { getSiteUrl, safeJsonLd } from "@/lib/treatmentsSeo";

const ABOUT_TITLE = `About ${DOCTOR_CREDENTIALS.name} & Sterilization Protocol | ${CLINIC_INFO.fullName}`;
const ABOUT_DESCRIPTION = `Meet ${DOCTOR_CREDENTIALS.name} (${DOCTOR_CREDENTIALS.qualification}, Reg. No. ${COMPLIANCE_META.registrationNumber}) at ${CLINIC_INFO.fullName}, ${CLINIC_INFO.location}. Explore our 4-stage Class-B autoclave sterilization protocol, OPD timings, and patient-first clinical philosophy.`;

export function generateMetadata(): Metadata {
  const canonicalUrl = `${getSiteUrl()}/about`;

  return {
    title: ABOUT_TITLE,
    description: ABOUT_DESCRIPTION,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: ABOUT_TITLE,
      description: ABOUT_DESCRIPTION,
      url: canonicalUrl,
      type: "website",
      siteName: CLINIC_INFO.fullName,
      locale: "en_IN",
    },
  };
}

/**
 * About Doctor & Sterilization route (`/about`).
 * Server component exporting SEO metadata and XSS-safe `Dentist` /
 * `MedicalClinic` JSON-LD while delegating live-synced UI to `AboutClinicPage`.
 */
export default function AboutPage() {
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/about`;

  const clinicJsonLd = {
    "@context": "https://schema.org",
    "@type": ["Dentist", "MedicalClinic"],
    name: CLINIC_INFO.fullName,
    description: ABOUT_DESCRIPTION,
    url: pageUrl,
    telephone: CLINIC_INFO.phoneDisplay,
    openingHours: "Mo-Sa 10:00-14:00, Mo-Sa 17:00-21:00",
    medicalSpecialty: ["Dentistry", "Endodontics", "Prosthodontics"],
    address: {
      "@type": "PostalAddress",
      streetAddress: STUDIO_LOCATION.address,
      addressLocality: "Nagpur",
      addressRegion: "Maharashtra",
      postalCode: "440010",
      addressCountry: "IN",
    },
    physician: {
      "@type": "Person",
      name: DOCTOR_CREDENTIALS.name,
      jobTitle: DOCTOR_CREDENTIALS.qualification,
      identifier: COMPLIANCE_META.registrationNumber,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(clinicJsonLd),
        }}
      />
      <AboutClinicPage />
    </>
  );
}
