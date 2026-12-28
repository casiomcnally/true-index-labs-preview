import { HomeAudienceSwitcher, type TrackId } from "@/components/HomeAudienceSwitcher";
import { PatentStrip } from "@/components/PatentStrip";
import { FieldTestingCompact } from "@/components/PierceBuild36Validation";
import type { StageBenchmarkData } from "@/components/VenueBenchmark";
import venue from "@/public/data/venue-cep-evac.json";

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ for?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const raw = sp?.for;
  const initialTrack: TrackId = raw === "families" || raw === "venues" || raw === "responders" ? raw : "venues";

  const multi = venue.benchmarks.multi_venue;
  const multiData = (
    key: "stadium" | "hospital_unseen_venue_with_additional_stress" | "six_venue_aggregate",
    note: string,
  ) => {
    const v = multi.venues[key];
    return {
      label: v.label,
      totalScenarios: multi.total_scenarios.value,
      configuration: multi.default_configuration,
      metrics: Object.entries(v.configurations.v5).map(([k, m]) => ({
        key: k,
        label: m.label,
        value: m.value,
        unit: m.unit,
      })),
      note,
    };
  };

  const benchmarks: StageBenchmarkData = {
    building: multiData(
      "six_venue_aggregate",
      "No dedicated High-Rise benchmark is available. These general reference results aggregate all six venues in this separate simulation and are not High-Rise results.",
    ),
    arena: multiData(
      "stadium",
      multi.metadata.limitations[0] + " CEP: " + multi.metadata.definitions.cep,
    ),
    hospital: multiData(
      "hospital_unseen_venue_with_additional_stress",
      multi.metadata.limitations[0] +
        " " +
        multi.metadata.limitations[1] +
        " CEP: " +
        multi.metadata.definitions.cep,
    ),
  };

  return (
    <>
      {/* 1. TIGHT OPENING HERO */}
      <section className="til-hero" id="top">
        <div className="shell til-hero-tight">
          <div>
            <div className="kicker">True Index Labs · Clermont, Florida · Pierce Overlay &amp; Platform</div>
            <h1>
              Safety that snaps onto <em>your</em> website or app.
            </h1>
            <p className="til-signature-line">
              <span className="til-signature-clause">Benefits compound during emergencies.</span>{" "}
              <span className="til-signature-clause">Good every day, excellent when you need it most.</span>
            </p>
            <div className="til-trust-strip">
              Zero Microphones · 100% Offline-Capable · Zero Facial Recognition · Local-First Mesh
            </div>
            <div className="as-offline-callout" data-testid="offline-stability-callout" role="note" aria-label="Offline and cross-platform stability when other systems fail">
              <div className="as-offline-pills">
                <span className="as-offline-pill">Stable When Cell Networks Go Down</span>
                <span className="as-offline-pill as-offline-pill-xplat">iOS · Android · Web</span>
              </div>
              <p>
                Works across iOS, Android, and web with zero dependence on cell towers, Wi-Fi, or cloud servers—keeping mixed-device families, guests, and responders connected when single-platform trackers or other systems fail through blackouts, storms, overloaded stadium and park towers, basements, parking garages, stairwells, and steel-hulled ships via local-first peer-to-peer mesh and store-and-forward relaying.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3-TRACK AUDIENCE SWITCHER + DEDICATED TRACK VIEWS */}
      <HomeAudienceSwitcher initialTrack={initialTrack} benchmarks={benchmarks} />

      {/* 3. COMPACT SHARED PROOF (7 PATENTS PENDING* + LAND & SEA FIELD TESTING*) */}
      <PatentStrip />
      <FieldTestingCompact />
    </>
  );
}
