import type { Metadata } from "next";
import Link from "next/link";
import { AudienceSwitchBar } from "@/components/AudienceSwitchBar";
import { VenuesDrawers } from "@/components/AudienceInteractiveBlocks";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { TrackInquiry } from "@/components/TrackInquiry";
import { ALERT_NOTICE, DISCLAIMERS } from "@/lib/copy";
import { AUDIENCES } from "@/lib/siteConfig";

const aud = AUDIENCES.venues;

export const metadata: Metadata = {
  title: "Venues & Operators — Pierce by True Index Labs",
  description: aud.doorSolution,
  openGraph: {
    title: "Venues & Operators — Pierce",
    description: aud.doorSolution,
  },
};

export default function VenuesPage() {
  return (
    <>
      <section className="rd-aud-hero">
        <div className="shell">
          <div className="rd-aud-header-card" style={{ ["--aud-accent" as string]: "var(--aud-venues)" }}>
            <div className="kicker">{aud.kicker}</div>
            <h1>{aud.headline}</h1>
            <p>{aud.intro}</p>
            <div className="rd-aud-meta-row">
              <span className="rd-pill">100% Offline Overlay</span>
              <span className="rd-pill rd-pill-ios">iOS</span>
              <span className="rd-pill rd-pill-ios">Zero Paid Map APIs</span>
            </div>
          </div>
        </div>
      </section>

      <section className="as-ps-band" aria-label="Problems Pierce solves for venues">
        <div className="shell">
          <div className="as-ps-grid">
            {aud.problems.map((item, idx) => (
              <article className="as-ps-card" key={idx}>
                <div className="as-ps-problem">
                  <span className="as-ps-tag">Problem 0{idx + 1}</span>
                  <strong>{item.problem}</strong>
                </div>
                <div className="as-ps-solution">
                  <span className="as-ps-tag as-ps-tag-sol">Pierce Solution</span>
                  <p>{item.solution}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Poster link into the dedicated 3D Demo */}
      <section className="rd-attention" aria-label="Live 3D venue simulation preview">
        <div className="shell">
          <div className="rd-attention-card">
            <div className="rd-attention-media">
              <img
                src="/media/waypoint-building-poster.jpg"
                alt="3D architectural venue simulation preview"
                width={1280}
                height={720}
              />
            </div>
            <div className="rd-attention-copy">
              <div className="kicker">Interactive 3D Cockpit</div>
              <h2>Test all 6 fictional venues in the live 3D simulation.</h2>
              <p>
                Rotate 3D multi-floor models, trigger blocked exits or stairwell bottlenecks, watch side-by-side walkthroughs, and compare synced guest and responder devices.
              </p>
              <Link href="/demo" className="btn btn-primary" data-testid="venues-to-demo">
                Open the live 3D demo →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Blueprint Onboarding */}
      <section className="section" aria-labelledby="bp-steps-heading" style={{ paddingTop: 12 }}>
        <div className="shell">
          <div className="kicker">How Blueprint Onboarding Works</div>
          <h2 id="bp-steps-heading" style={{ margin: "6px 0 4px" }}>From your floor plan to offline iOS routing</h2>
          <div className="rd-steps-grid">
            <div className="rd-step-card">
              <div className="rd-step-num">STEP 01</div>
              <h3>Share your floor plans</h3>
              <p>Send standard PDF, CAD, or deck plans for your building, campus, stadium, or vessel.</p>
            </div>
            <div className="rd-step-card">
              <div className="rd-step-num">STEP 02</div>
              <h3>We map corridors, stairs &amp; exits</h3>
              <p>We convert your layout into an offline routing graph with primary, secondary, and circulatory exit flows.</p>
            </div>
            <div className="rd-step-card">
              <div className="rd-step-num">STEP 03</div>
              <h3>Deploy offline on iOS</h3>
              <p>Guests get everyday wayfinding and Meet Here pins; operators gain emergency rerouting that works without cell or Wi-Fi.</p>
            </div>
          </div>
        </div>
      </section>

      <VenuesDrawers />

      <TrackInquiry track="venues" />

      <div className="shell" style={{ paddingBottom: 12 }}>
        <CompactDisclaimer summary="* Safety, simulation & Apple alert notices" title="Important notices">
          <p>{ALERT_NOTICE}</p>
          <p>{DISCLAIMERS.join(" ")}</p>
        </CompactDisclaimer>
      </div>

      <AudienceSwitchBar current="venues" />
    </>
  );
}
