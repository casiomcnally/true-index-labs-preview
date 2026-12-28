import Link from "next/link";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { PierceLegalDisclaimer } from "@/components/PierceLegalDisclaimer";
import { CommandMultiPhoneDemo } from "@/components/CommandMultiPhoneDemo";
import { HeroSim } from "@/components/HeroSim";
import { PatentStrip } from "@/components/PatentStrip";
import { PierceBuild36Architecture } from "@/components/PierceBuild36Gallery";
import { PierceBuild36Validation } from "@/components/PierceBuild36Validation";
import { PierceOverlayStudio } from "@/components/PierceOverlayStudio";
import { PiercePassShowcase } from "@/components/PiercePassShowcase";
import { PricingEstimator, QrKit } from "@/components/StudioPanels";
import { VenueBuildsShowcase } from "@/components/VenueBuildsShowcase";
import type { StageBenchmarkData } from "@/components/VenueBenchmark";
import { ALERT_NOTICE, DISCLAIMERS, EMAIL } from "@/lib/copy";
import venue from "@/public/data/venue-cep-evac.json";

export default async function HomePage() {
  const multi = venue.benchmarks.multi_venue;
  const multiData = (key: "stadium" | "hospital_unseen_venue_with_additional_stress" | "six_venue_aggregate", note: string) => {
    const v = multi.venues[key];
    return {
      label: v.label,
      totalScenarios: multi.total_scenarios.value,
      configuration: multi.default_configuration,
      metrics: Object.entries(v.configurations.v5).map(([k, m]) => ({ key: k, label: m.label, value: m.value, unit: m.unit })),
      note,
    };
  };
  const benchmarks: StageBenchmarkData = {
    building: multiData("six_venue_aggregate", "No dedicated High-Rise benchmark is available. These general reference results aggregate all six venues in this separate simulation and are not High-Rise results."),
    arena: multiData("stadium", multi.metadata.limitations[0] + " CEP: " + multi.metadata.definitions.cep),
    hospital: multiData("hospital_unseen_venue_with_additional_stress", multi.metadata.limitations[0] + " " + multi.metadata.limitations[1] + " CEP: " + multi.metadata.definitions.cep),
  };

  return (
    <>
      {/* 1. HERO — tight opener: headline, signature tagline, CTAs, trust strip */}
      <section className="til-hero" id="top">
        <div className="shell til-hero-tight">
          <div>
            <div className="kicker">True Index Labs · Clermont, Florida · Pierce Overlay &amp; Platform</div>
            <h1>
              Safety that snaps onto <em>your</em> website or app.
            </h1>
            <p className="til-signature-line">
              <span className="til-signature-clause">Benefits compound during emergencies.</span>{" "}<span className="til-signature-clause">Good every day, excellent when you need it most.</span>
            </p>
            <div className="til-hero-actions">
              <a className="btn btn-warm" href="#venue-builds">Test the 3D Emergency Lab</a>
              <a className="btn btn-primary" href="#overlay-studio">Try the Live Overlay</a>
              <a className="btn" href="#licensing">Explore Licensing</a>
            </div>
            <div className="til-trust-strip">
              Zero Microphones · 100% Offline-Capable · Zero Facial Recognition · Local-First Mesh
            </div>
          </div>
        </div>
      </section>

      {/* 2. OPENING ATTENTION STEP — Live 3D Stage + Side-by-Side Comparison Walkthrough Cockpit */}
      <section className="til-stage-band" id="venue-builds" aria-labelledby="stage-heading">
        <div className="shell">
          <div className="til-stage-head">
            <div className="kicker">Interactive 3D Emergency Lab · 120,000,000 Simulations</div>
            <h2 id="stage-heading">Place a hazard. See the minutes saved.</h2>
          </div>
        </div>
        <div className="shell unified-home-stage">
          <VenueBuildsShowcase benchmarks={benchmarks} />
        </div>
        <div className="shell" style={{ marginTop: 14 }}>
          <CompactDisclaimer summary="Advisory simulation · 120M Monte Carlo trials · Not a replacement for 911" title="Safety and simulation disclaimer">
            <p>{DISCLAIMERS.join(" ")}</p>
          </CompactDisclaimer>
          <PierceLegalDisclaimer />
        </div>
      </section>

      {/* 3. PLATFORM HIGHLIGHTS — moved below the 3D cockpit so the stage sits at the top */}
      <section className="til-hero-proof-band" aria-label="Audited platform highlights">
        <div className="shell til-hero-proof-grid">
          <div>
                <p className="til-hero-sub">
                  In an emergency, even seconds count—we can help you save minutes. Companies license Pierce as a lightweight overlay right on top of their existing website or mobile app: offline-capable emergency rerouting when it matters most, paired with everyday wayfinding and Constellation meet-up that guests actually use on normal days.
                </p>
          </div>
            <aside className="til-proof-card" aria-label="Audited platform highlights">
              <div className="til-proof-stat">
                <div className="til-proof-num is-warm">120,000,000</div>
                <div className="til-proof-label">Audited 3D venue simulations</div>
              </div>
              <div className="til-proof-stat">
                <div className="til-proof-num is-cobalt">7</div>
                <div className="til-proof-label">Patents pending</div>
              </div>
              <div className="til-proof-stat">
                <div className="til-proof-num">6</div>
                <div className="til-proof-label">Interactive 3D venue models</div>
              </div>
              <div className="til-proof-stat">
                <div className="til-proof-num is-sage">100%</div>
                <div className="til-proof-label">Offline-capable, zero paid APIs</div>
              </div>
              <div className="til-proof-quote">
                &ldquo;In an emergency, even seconds count. We can help you save minutes.&rdquo;
              </div>
            </aside>
        </div>
      </section>

      {/* 4. Live Pierce Overlay Studio */}
      <section className="overlay-band" id="overlay-studio" aria-labelledby="overlay-studio-heading">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Licensable Overlay · Zero Stack Rebuild</div>
            <h2 id="overlay-studio-heading">Drop Pierce onto any website or app.</h2>
            <p className="lede">
              Keep your own brand, your own ticket flow, and your own app. Toggle Pierce ON below, switch between a normal day and an active emergency, and license only the modular features your guests and operators need.
            </p>
          </div>
          <PierceOverlayStudio />
        </div>
      </section>

      {/* 4. SAFETY FIRST. EVERYDAY VALUE ALWAYS. + MODULAR LICENSING */}
      <section className="til-pillars-band" id="licensing" aria-labelledby="pillars-heading">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Dual-Mode Architecture · Built for Companies &amp; Venues</div>
            <h2 id="pillars-heading">Safety is paramount. Everyday utility earns its place.</h2>
            <p className="lede">
              Emergency apps people never open get forgotten. By licensing Pierce as an overlay inside the website or app guests already use, everyday wayfinding and meet-up build familiarity on calm days—so guidance is already in their hand when seconds count.
            </p>
          </div>

          <div className="til-pillars-grid">
            <article className="til-pillar is-safety">
              <div className="kicker">When Seconds Count · Paramount Safety</div>
              <h3>Calm, offline-capable emergency guidance</h3>
              <p>
                Built to keep working when cellular networks congest or drop, helping guests exit safely and helping families and teams reunite faster.
              </p>
              <ul>
                <li>Offline-capable hazard rerouting away from blocked stairs, smoke compartments, or congested exits.</li>
                <li>Constellation family and team reunion with clear rally points and consent-based live status.</li>
                <li>Responder situational awareness synchronized with guest guidance in real time.</li>
                <li>Zero-lag precomputed scenario responses backed by 120,000,000 audited 3D venue simulations.</li>
                <li>{ALERT_NOTICE}</li>
              </ul>
            </article>

            <article className="til-pillar is-everyday">
              <div className="kicker">Every Normal Day · Licensed Functionality</div>
              <h3>Useful features guests welcome every visit</h3>
              <p>
                Turn your existing site or app into a smarter venue companion without paying per-map-load third-party API fees.
              </p>
              <ul>
                <li>Turn-by-turn indoor wayfinding across decks, concourses, wings, and parking garages.</li>
                <li>Constellation friend and family meet-up so groups find each other effortlessly.</li>
                <li>Live venue flow and crowd awareness to steer guests toward shorter lines and open gates.</li>
                <li>Guest check-in, verified family pickup coordination, and zero-friction branded engagement.</li>
                <li>Privacy-first by design: zero microphones, zero facial recognition, local-first architecture.</li>
              </ul>
            </article>
          </div>

          <aside className="til-insurance-note" aria-label="Safety and insurance costs">
            <div className="kicker">Safety That Can Pay for Itself</div>
            <p>
              <strong>Enhanced safety can lower insurance prices and save money.</strong> Stronger, documented life-safety readiness—clear evacuation guidance, practiced drills, and offline-capable coordination—can help venues and businesses lower insurance costs and save money over time. Any premium change depends on your insurer and policy.
            </p>
          </aside>

          <div className="til-licensing-wrap">
            <div className="section-head" style={{ marginBottom: 0 }}>
              <div className="kicker">Licensing &amp; Partner Paths</div>
              <h2>Three ways to bring Pierce to your organization.</h2>
            </div>

            <div className="til-license-grid">
              <article className="til-license-card is-featured">
                <div>
                  <div className="kicker">Path 01 · Most Flexible</div>
                  <h3>Pierce Overlay SDK License</h3>
                  <p>Enable Pierce directly on top of your existing website or iOS/Android app as a branded overlay.</p>
                  <ul>
                    <li>License only the modules you need</li>
                    <li>Zero rebuild of your existing product</li>
                    <li>Your brand stays front and center</li>
                  </ul>
                </div>
                <Link className="btn btn-warm" href="/contact">Request Overlay License</Link>
              </article>

              <article className="til-license-card">
                <div>
                  <div className="kicker">Path 02 · Multi-Site &amp; Maritime</div>
                  <h3>Venue &amp; Enterprise License</h3>
                  <p>Full campus, high-rise, stadium, hospital, or vessel deployment with custom 3D venue modeling.</p>
                  <ul>
                    <li>Custom 3D venue &amp; scenario modeling</li>
                    <li>Responder device sync &amp; offline mesh</li>
                    <li>Operator drills &amp; precomputed routing</li>
                  </ul>
                </div>
                <Link className="btn btn-primary" href="/contact">Discuss Venue Deployment</Link>
              </article>

              <article className="til-license-card">
                <div>
                  <div className="kicker">Path 03 · Turnkey Build</div>
                  <h3>Custom Client Web &amp; App Builds</h3>
                  <p>Need a fresh website or installable PWA? True Index Labs builds it with Pierce integrated from day one.</p>
                  <ul>
                    <li>Distinct custom design for your brand</li>
                    <li>Installable app + zero-cost QR kit</li>
                    <li>Pierce Overlay ready out of the box</li>
                  </ul>
                </div>
                <Link className="btn" href="/studio">Explore Client Studio</Link>
              </article>
            </div>

            <div className="til-license-cta">
              <p>
                <strong>Ready to license Pierce for your website, app, or venue?</strong> Write us directly at{ }
                <a href={`mailto:${EMAIL}`} style={{ textDecoration: "underline", fontWeight: 600 }}>{EMAIL}</a>{" "}
                or send a project brief online.
              </p>
              <Link className="btn btn-cobalt" href="/contact">Start a Licensing Conversation →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE PIERCE PASS APP + HORIZON SCIENCE MUSEUM BLUEPRINT */}
      <PiercePassShowcase variant="overview" />

      <section className="section" id="museum-blueprint" aria-label="Horizon Science Museum Architectural Blueprint">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Pierce Reference Venue · Live Architectural Blueprint</div>
            <h2>Horizon Science Museum Architectural Blueprint</h2>
            <p className="lede">Toggle building systems, inspect evacuation routes, and watch real-time flow across the cyanotype floor plan.</p>
          </div>
          <HeroSim />
        </div>
      </section>

      <CommandMultiPhoneDemo />

      {/* 6. AUDITED PROOF, FIELD TRIAL & PATENT PORTFOLIO */}
      <PierceBuild36Architecture />

      <PierceBuild36Validation />

      <PatentStrip />

      {/* 7. CLIENT WEB & APP STUDIO */}
      <section className="section">
        <div className="shell cards-2">
          <QrKit />
          <PricingEstimator />
        </div>
      </section>
    </>
  );
}
