import Link from "next/link";
import { HeroSim } from "@/components/HeroSim";
import { InstrumentGate } from "@/components/InstrumentGate";
import { PatentStrip } from "@/components/PatentStrip";
import { PierceLab } from "@/components/PierceLab";
import { PiercePassShowcase } from "@/components/PiercePassShowcase";
import { PricingEstimator, QrKit } from "@/components/StudioPanels";
import { DISCLAIMERS } from "@/lib/copy";
import venue from "@/public/data/venue-cep-evac.json";

export default function HomePage() {
  const overall = venue.benchmarks.flagship.scenarios.overall.metrics;
  const six = venue.benchmarks.multi_venue.venues.six_venue_aggregate.configurations.v5;
  return (
    <>
      <section className="shell hero">
        <div>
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
        <HeroSim />
      </section>

      <div style={{ borderTop: "1px solid var(--hairline)", borderBottom: "1px solid var(--hairline)", background: "var(--surface)" }}>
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
          <PierceLab compact />
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/lab">Open all four labs</Link>
          </div>
          <div className="disclaimer">{DISCLAIMERS.join(" ")}</div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Interactive 3D emergency routing & virtual phone</div>
            <h2>Place an emergency. Compare current conditions against Pierce.</h2>
            <p className="lede">Switch between a 4-floor building with attached parking garage, a commercial ship, and a daycare center. Test Emergency Guidance, Meet Up, and Pierce Pass with live Red vs. Blue routing and synced phone guidance.</p>
          </div>
          <InstrumentGate />
        </div>
      </section>

      <PiercePassShowcase variant="overview" />

      <PatentStrip />

      <section className="section">
        <div className="shell cards-2">
          <div className="panel panel-pad">
            <div className="kicker">Client Web & App Studio</div>
            <h2>Distinct sites. Installable apps.</h2>
            <p className="lede">Bespoke websites and PWAs for local and growth businesses, with QR kits that use materials you already print.</p>
            <div style={{ marginTop: 20 }}>
              <Link className="btn btn-primary" href="/studio">Open the studio</Link>
            </div>
          </div>
          <div className="panel panel-pad vorlan-card">
            <span className="badge badge-amber">In Preview / TestFlight</span>
            <h2 style={{ marginTop: 14 }}>Vorlan Rising</h2>
            <p className="lede">An original game in internal testing. Public store listing is not available. This card is a labeled preview only.</p>
            <Link className="btn" href="/vorlan">View preview</Link>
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
