import { CurrentPierceBuild } from "@/components/CurrentPierceBuild";
import { LatestFieldTestSection } from "@/components/LatestFieldTest";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import Link from "next/link";
import { PatentStrip } from "@/components/PatentStrip";
import { ALERT_NOTICE, DISCLAIMERS, PRODUCT_RULES } from "@/lib/copy";

export default function PiercePage() {
  return (
    <>
      <section className="section">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Pierce · Patent pending</div>
            <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>Accountability that stays usable when the network does not.</h1>
            <p className="lede">Pierce is designed to assist responders and operators by showing where people may be, how certain those locations are, and which routes remain open. Positioning is described only by outcomes, patent-pending offline multi-source positioning, and live location uncertainty.</p>
          </div>
          <div className="cards-3">
            <article className="panel panel-pad">
              <h3>Pierce Pass</h3>
              <p className="muted">A privacy-first digital pass for venue integration and verified accountability. Location sharing is visible, consent-based, and limited to authorized participants and sessions.</p>
            </article>
            <article className="panel panel-pad">
              <h3>Constellation</h3>
              <p className="muted">Family and group reunification concept: authorized participants remain visible to one another during an incident without covert tracking.</p>
            </article>
            <article className="panel panel-pad">
              <h3>Super Sky</h3>
              <p className="muted">Responder command view concept: operators review open routes, group status, and remaining uncertainty from one surface.</p>
            </article>
          </div>
          <div className="panel panel-pad" style={{ marginTop: 16 }}>
            <h3>Product rules</h3>
            <ul>{PRODUCT_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
            <p>{ALERT_NOTICE}</p>
            <CompactDisclaimer summary="Advisory simulation · Not a replacement for 911" title="Safety and simulation disclaimer"><p>{DISCLAIMERS.join(" ")}</p></CompactDisclaimer>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/lab">Open the simulation lab</Link>
            </div>
          </div>
        </div>
      </section>
      <CurrentPierceBuild section />
      <LatestFieldTestSection />
      <PatentStrip />
    </>
  );
}
