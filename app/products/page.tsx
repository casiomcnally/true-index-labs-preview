import Link from "next/link";
import { loadServerSim } from "@/lib/serverSim";
import { BlueprintShowcase } from "@/components/BlueprintSimCanvas";
import { PiercePassShowcase } from "@/components/PiercePassShowcase";

export default async function ProductsPage() {
  const initial = await loadServerSim("venue-cep-evac.json");
  return (
    <>
      <section className="section" style={{ borderTop: 0, paddingBottom: 36 }}>
        <div className="shell">
          <div className="kicker">Products · True Index Labs</div>
          <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>Original True Index Labs work</h1>
          <p className="lede">
            Offline-first safety and positioning software, consumer companion apps, and original interactive titles built in Clermont, Florida.
          </p>
          <div className="cards-3" style={{ marginTop: 24 }}>
            <article className="panel panel-pad">
              <span className="badge badge-cyan">Companion App · Build 31</span>
              <h3 style={{ marginTop: 10 }}>Pierce Pass</h3>
              <p className="muted" style={{ fontSize: 14 }}>
                Consumer &amp; guest companion app for vessels, museums, and family entertainment centers.
              </p>
              <a className="btn btn-primary" href="#pierce-pass">Jump to showcase ↓</a>
            </article>
            <article className="panel panel-pad">
              <span className="badge badge-amber">Patent pending · private preview</span>
              <h3 style={{ marginTop: 10 }}>Pierce Platform</h3>
              <p className="muted" style={{ fontSize: 14 }}>
                Safety and positioning systems designed to assist responders and operators.
              </p>
              <Link className="btn" href="/pierce">Open Pierce</Link>
            </article>
            <article className="panel panel-pad vorlan-card" style={{ minHeight: "auto", padding: 20 }}>
              <span className="badge badge-amber">In Preview / TestFlight</span>
              <h3 style={{ marginTop: 10, color: "#ffffff" }}>Vorlan Rising</h3>
              <p className="muted" style={{ fontSize: 14, color: "#c4c9d4" }}>
                Internal testing preview. No public store listing.
              </p>
              <Link className="btn" href="/vorlan" style={{ marginTop: 12 }}>View preview</Link>
            </article>
          </div>
        </div>
      </section>

      <PiercePassShowcase variant="full" />
      <BlueprintShowcase initialScenario={initial.scenario} />
    </>
  );
}
