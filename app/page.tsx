import { BookingLocationDock } from "@/components/BookingLocationDock";
import { ComplianceRateCard } from "@/components/ComplianceRateCard";
import { CostEmiSimulator } from "@/components/CostEmiSimulator";
import { SmileGallerySlider } from "@/components/SmileGallerySlider";
import { SpatialHero } from "@/components/SpatialHero";
import { SpatialShell } from "@/components/SpatialShell";
import { TrustCareBento } from "@/components/TrustCareBento";
import { NAV_ITEMS } from "@/lib/clinic";

/**
 * Primary spatial canvas composing all clinic sections:
 * SpatialHero (#overview), SmileGallerySlider (#smile-gallery, conditional),
 * CostEmiSimulator (#emi), ComplianceRateCard (#rates), TrustCareBento (#care),
 * and BookingLocationDock (#book and #location).
 */
export default function Home() {
  return (
    <SpatialShell>
      <div className="flex flex-col gap-5 sm:gap-6">
        {NAV_ITEMS.map((item) => {
          if (item.id === "overview") {
            return (
              <div key={item.id} className="flex flex-col gap-5 sm:gap-6">
                <SpatialHero />
                <SmileGallerySlider />
              </div>
            );
          }

          if (item.id === "emi") {
            return <CostEmiSimulator key={item.id} />;
          }

          if (item.id === "rates") {
            return <ComplianceRateCard key={item.id} />;
          }

          if (item.id === "care") {
            return <TrustCareBento key={item.id} />;
          }

          if (item.id === "book") {
            return <BookingLocationDock key="book-location" />;
          }

          if (item.id === "location") {
            return null;
          }

          return null;
        })}
      </div>
    </SpatialShell>
  );
}
