import Link from "next/link";
import { loadServerSim } from "@/lib/serverSim";
import { BlueprintShowcase } from "@/components/BlueprintSimCanvas";
import { PiercePassShowcase } from "@/components/PiercePassShowcase";

export default async function ProductsPage() {
  const initial = await loadServerSim("venue-cep-evac.json");
  return (
    <>
      <section className="til-hero" style={{ paddingBottom: 44 }}>
        <div className="shell">
          <div className="kicker">Products &amp; Licensing · True Index Labs</div>
          <h1 style={{ fontSize: "clamp(2.3rem, 5vw, 3.9rem)", maxWidth: "18ch" }}>
            Built to protect people and elevate <em>your</em> app.
          </h1>
          <p className="til-signature-line">
            <span className="til-signature-clause">Benefits compound during emergencies.</span>{" "}<span className="til-signature-clause">Good every day, excellent when you need it most.</span>
          </p>
          <p className="til-hero-sub">
            Licensable safety and wayfinding overlays, consumer companion apps, multi-venue operator tools, and original interactive software built in Clermont, Florida.
          </p>
          <p className="til-hero-sub" style={{ marginTop: 10 }}>
            <strong>Enhanced safety can lower insurance prices and save money.</strong> Documented life-safety readiness can help venues and businesses lower insurance costs over time, depending on the insurer and policy.
          </p>
          <div className="cards-3" style={{ marginTop: 28 }}>
            <article className="panel panel-pad">
              <span className="badge badge-amber">Licensable SDK · Web &amp; Mobile</span>
              <h3 style={{ marginTop: 10 }}>Pierce Overlay</h3>
              <p className="muted" style={{ fontSize: 14 }}>
                Drop offline-capable emergency rerouting, Constellation meet-up, and indoor wayfinding onto your existing website or app.
              </p>
              <Link className="btn btn-warm" href="/#overlay-studio">Try Live Overlay →</Link>
            </article>
            <article className="panel panel-pad">
              <span className="badge badge-cyan">Companion App · Build 36</span>
              <h3 style={{ marginTop: 10 }}>Pierce Pass</h3>
              <p className="muted" style={{ fontSize: 14 }}>
                Consumer &amp; guest companion app for vessels, museums, hospitals, stadiums, and family venues.
              </p>
              <a className="btn btn-primary" href="#pierce-pass">Jump to showcase ↓</a>
            </article>
            <article className="panel panel-pad vorlan-card" style={{ minHeight: "auto", padding: 20 }}>
              <span className="badge badge-amber">In Preview / TestFlight</span>
              <h3 style={{ marginTop: 10, color: "var(--ink)" }}>Vorlan Rising</h3>
              <p className="muted" style={{ fontSize: 14, color: "var(--ink-secondary)" }}>
                Internal testing preview. No public store listing.
              </p>
              <Link className="btn" href="/vorlan" style={{ marginTop: 12 }}>View preview</Link>
            </article>
          </div>
        </div>
      </section>

      <PiercePassShowcase variant="full" />
      <BlueprintShowcase initialScenario={initial.scenario} />
      <section className="section">
        <div className="shell">
          <div className="panel panel-pad" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div>
              <div className="kicker">Custom Licensing &amp; Venue Deployment</div>
              <h3 style={{ margin: "4px 0 0" }}>Ready to license Pierce or scope a build?</h3>
            </div>
            <Link
              className="btn btn-cobalt"
              href="/contact"
              data-testid="products-contact-for-pricing-btn"
              style={{ padding: "16px 28px", fontSize: "1.05rem", fontWeight: 700, borderRadius: "999px", minHeight: 54, display: "inline-flex", alignItems: "center" }}
            >
              Contact for Pricing →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
