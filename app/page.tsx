import Link from "next/link";
import { PierceLegalDisclaimer } from "@/components/PierceLegalDisclaimer";
import { CommandMultiPhoneDemo } from "@/components/CommandMultiPhoneDemo";
import { HeroSim } from "@/components/HeroSim";
import { PatentStrip } from "@/components/PatentStrip";
import { PierceLab } from "@/components/PierceLab";
import { PierceBuild36Architecture, SimulatedDataNotice } from "@/components/PierceBuild36Gallery";
import { PierceBuild36Validation } from "@/components/PierceBuild36Validation";
import { PiercePassShowcase } from "@/components/PiercePassShowcase";
import { PricingEstimator, QrKit } from "@/components/StudioPanels";
import { VenueBuildsShowcase } from "@/components/VenueBuildsShowcase";
import { DISCLAIMERS } from "@/lib/copy";
import venue from "@/public/data/venue-cep-evac.json";
import { loadServerSim } from "@/lib/serverSim";

export default async function HomePage() {
  const initialVenue = await loadServerSim("venue-cep-evac.json");
  const overall = venue.benchmarks.flagship.scenarios.overall.metrics;
  const six = venue.benchmarks.multi_venue.venues.six_venue_aggregate.configurations.v5;
  return (
    <>
      <section className="shell hero">
        <div className="hero-copy">
          <div className="kicker">True Index Labs · Clermont, Florida</div>
          <h1>See it work.</h1>
          <p className="lede">
            True Index Labs builds mission-critical safety and positioning systems, distinctive websites, installable apps, and interactive data models. Explore a model, run a simulation, or check the data yourself.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/lab">Enter the lab →</Link>
            <Link className="btn" href="/studio">Build for your business</Link>
            <Link className="btn btn-ghost" href="/pierce">Pierce overview</Link>
          </div>
        </div>
      </section>

      <section className="shell unified-home-stage" id="venue-builds" aria-label="Interactive 3D venues">
        <VenueBuildsShowcase />
        <SimulatedDataNotice />
      </section>

      <div className="benchmark-band" style={{ borderTop: "1px solid var(--hairline)", borderBottom: "1px solid var(--hairline)", background: "var(--surface)" }}>
        <section className="shell telemetry-strip" style={{ borderTop: 0, borderBottom: 0 }} aria-label="Sourced benchmark strip">
          <div className="stat">
            <div className="label">Museum simulated incidents</div>
            <div className="value">{overall.n_runs.value.toLocaleString("en-US")}</div>
            <div className="src">Anonymized simulation benchmark data</div>
          </div>
          <div className="stat">
            <div className="label">Pierce mean clearance</div>
            <div className="value">{overall.pierce_clear_mean_min.value} min</div>
            <div className="src">Baseline {overall.baseline_clear_mean_min.value} min</div>
          </div>
          <div className="stat">
            <div className="label">Six-venue mean CEP</div>
            <div className="value">{six.cep_mean_m.value.toFixed(2)} m</div>
            <div className="src">60,000,000 scenarios · v5</div>
          </div>
          <div className="stat">
            <div className="label">Six-venue 95th-percentile CEP</div>
            <div className="value">{six.cep_p95_m.value} m</div>
            <div className="src">Anonymized simulation benchmark data</div>
          </div>
        </section>
      </div>

      <section className="section" style={{ borderTop: 0 }}>
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Pierce interactive simulation lab</div>
            <h2>Four operational models, sourced from the attached packages.</h2>
            <p className="lede">Commercial venues, maritime egress, youth custody, and strictly passive counter-drone awareness. Designed to assist responders and operators.</p>
          </div>
          <PierceLab compact initialVenue={initialVenue} />
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/lab">Open all four labs</Link>
          </div>
          <div className="disclaimer">{DISCLAIMERS.join(" ")}</div>
          <PierceLegalDisclaimer />
        </div>
      </section>

      <section className="section" id="museum-blueprint" aria-label="Horizon Science Museum Architectural Blueprint">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Pierce reference venue</div>
            <h2>Horizon Science Museum Architectural Blueprint</h2>
            <p className="lede">Explore the museum floor plan, building systems, and evacuation routes.</p>
          </div>
          <HeroSim />
        </div>
      </section>

      <CommandMultiPhoneDemo />

      <PiercePassShowcase variant="overview" />

      <PierceBuild36Architecture />

      <PierceBuild36Validation />

      <PatentStrip />

      <section className="section">
        <div className="shell">
          <div className="panel panel-pad">
            <div className="kicker">Client Web &amp; App Studio</div>
            <h2>Distinct sites. Installable apps.</h2>
            <p className="lede">
              Bespoke websites and PWAs for local and growth businesses, with zero-additional-expense QR kits that use materials you already print.
            </p>
            <div style={{ marginTop: 20 }}>
              <Link className="btn btn-primary" href="/studio">Open the studio</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell cards-2">
          <QrKit />
          <PricingEstimator />
        </div>
      </section>
    </>
  );
}
