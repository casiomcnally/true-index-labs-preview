import type { Metadata } from "next";
import Link from "next/link";
import { AudienceSwitchBar } from "@/components/AudienceSwitchBar";
import { FamiliesInteractiveDemo } from "@/components/AudienceInteractiveBlocks";
import { LatestFieldTest } from "@/components/LatestFieldTest";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { TrackInquiry } from "@/components/TrackInquiry";
import { ALERT_NOTICE, DISCLAIMERS } from "@/lib/copy";
import { AUDIENCES } from "@/lib/siteConfig";

const aud = AUDIENCES.families;

export const metadata: Metadata = {
  title: "Families & Groups — Pierce by True Index Labs",
  description: aud.doorSolution,
  openGraph: {
    title: "Families & Groups — Pierce",
    description: aud.doorSolution,
  },
};

export default function FamiliesPage() {
  return (
    <>
      <section className="rd-aud-hero">
        <div className="shell">
          <div className="rd-aud-header-card" style={{ ["--aud-accent" as string]: "var(--aud-families)" }}>
            <div className="kicker">{aud.kicker}</div>
            <h1>{aud.headline}</h1>
            <p>{aud.intro}</p>
            <div className="rd-aud-meta-row">
              <span className="rd-pill">Works Without Cell Service</span>
              <span className="rd-pill rd-pill-ios">iOS</span>
              <span className="rd-pill rd-pill-ios">Zero Facial Recognition</span>
            </div>
          </div>
        </div>
      </section>

      <section className="as-ps-band" aria-label="Problems Pierce solves for families">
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

      <FamiliesInteractiveDemo />

      <LatestFieldTest variant="full" />

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="shell">
          <div className="panel panel-pad" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
            <div>
              <div className="kicker">See It In Action</div>
              <h3 style={{ margin: "4px 0 0" }}>Explore the 6 fictional 3D venues and emergency walkthroughs.</h3>
            </div>
            <Link href="/demo" className="btn btn-primary">
              See the live 3D demo →
            </Link>
          </div>
        </div>
      </section>

      <TrackInquiry track="families" />

      <div className="shell" style={{ paddingBottom: 12 }}>
        <CompactDisclaimer summary="* Apple Critical Alerts & safety disclaimer" title="Safety & alert notices">
          <p>{ALERT_NOTICE}</p>
          <p>{DISCLAIMERS.join(" ")}</p>
        </CompactDisclaimer>
      </div>

      <AudienceSwitchBar current="families" />
    </>
  );
}
