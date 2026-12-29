import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TreatmentDetailPage } from "@/components/TreatmentDetailPage";
import { STUDIO_LOCATION } from "@/lib/booking";
import { CLINIC_INFO } from "@/lib/clinic";
import {
  TREATMENTS_SEO,
  getSiteUrl,
  getTreatmentBySlug,
  safeJsonLd,
} from "@/lib/treatmentsSeo";

/** Statically prerender all four flagship treatment SEO routes at build time. */
export function generateStaticParams(): Array<{ slug: string }> {
  return TREATMENTS_SEO.map((item) => ({ slug: item.slug }));
}

/** Generate per-treatment SEO title, description, canonical, and OpenGraph metadata. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const treatment = getTreatmentBySlug(slug);

  if (!treatment) {
    return {
      title: `Treatment Not Found | ${CLINIC_INFO.fullName}`,
    };
  }

  const canonicalUrl = `${getSiteUrl()}/treatments/${treatment.slug}`;

  return {
    title: treatment.seoTitle,
    description: treatment.seoDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: treatment.seoTitle,
      description: treatment.seoDescription,
      url: canonicalUrl,
      type: "article",
      siteName: CLINIC_INFO.fullName,
      locale: "en_IN",
    },
  };
}

/**
 * Dynamic treatment SEO detail route (`/treatments/[slug]`).
 * Server component rendering XSS-safe `MedicalProcedure` and `FAQPage` JSON-LD
 * alongside the live-synced `TreatmentDetailPage` client view.
 */
export default async function TreatmentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const treatment = getTreatmentBySlug(slug);

  if (!treatment) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/treatments/${treatment.slug}`;

  const medicalProcedureJsonLd = {
    "@context": "https://schema.org",
    "@type": "MedicalProcedure",
    name: treatment.title,
    description: treatment.seoDescription,
    url: pageUrl,
    procedureType: `https://schema.org/${treatment.schemaProcedureType}`,
    preparation: treatment.schemaPreparation,
    howPerformed: treatment.procedureSteps
      .map((item, idx) => `${idx + 1}. ${item.step}: ${item.detail}`)
      .join(" "),
    followup: treatment.schemaFollowup,
    provider: {
      "@type": "Dentist",
      name: CLINIC_INFO.fullName,
      telephone: CLINIC_INFO.phoneDisplay,
      url: siteUrl,
      address: {
        "@type": "PostalAddress",
        streetAddress: STUDIO_LOCATION.address,
        addressLocality: "Nagpur",
        addressRegion: "Maharashtra",
        postalCode: "440010",
        addressCountry: "IN",
      },
    },
  };

  const faqPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: treatment.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(medicalProcedureJsonLd),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(faqPageJsonLd),
        }}
      />
      <TreatmentDetailPage slug={treatment.slug} />
    </>
  );
}
