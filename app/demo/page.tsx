import type { Metadata } from "next";
import Link from "next/link";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { DemoToolsRow } from "@/components/AudienceInteractiveBlocks";
import { VenueBuildsShowcase } from "@/components/VenueBuildsShowcase";
import { ALERT_NOTICE, DISCLAIMERS } from "@/lib/copy";
import { getStageBenchmarks } from "@/lib/venueBenchmarks";

export const metadata: Metadata = {
  title: "Live 3D Venue Demo — Pierce by True Index Labs",
  description:
    "Interactive 3D venue simulations, side-by-side walkthroughs, playback timelines, and synced phone and responder views across 6 fictional venues.",
};

export default function DemoPage() {
  const benchmarks = getStageBenchmarks();
  return (
    <>
      <section className="rd-aud-hero" style={{ paddingBottom: 16 }}>
        <div className="shell">
          <div className="rd-aud-header-card" style={{ ["--aud-accent" as string]: "var(--accent)" }}>
            <div className="kicker">Interactive 3D Simulation · 6 Fictional Venues</div>
            <h1>Pierce live 3D cockpit &amp; walkthroughs.</h1>
            <p>
              Select any fictional venue, drag to rotate the 3D model, trigger emergency scenarios, and play the synchronized walkthrough, timelines, and iOS guest and responder views together.
            </p>
            <div className="rd-aud-meta-row">
              <span className="rd-pill">Simulation Results · Fictional Venues</span>
              <span className="rd-pill rd-pill-ios">iOS</span>
              <Link href="/venues" className="btn" style={{ marginLeft: "auto" }}>
                Share Your Blueprint →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 12, paddingBottom: 16 }}>
        <div className="shell">
          <VenueBuildsShowcase benchmarks={benchmarks} />
        </div>
      </section>

      <DemoToolsRow />

      <div className="shell" style={{ padding: "18px 0 36px" }}>
        <CompactDisclaimer summary="* Simulation, patent & Apple alert notices" title="Simulation & safety disclaimer">
          <p>{ALERT_NOTICE}</p>
          <p>{DISCLAIMERS.join(" ")}</p>
        </CompactDisclaimer>
      </div>
    </>
  );
}
