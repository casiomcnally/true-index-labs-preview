import type { Metadata } from "next";
import { AudienceSwitchBar } from "@/components/AudienceSwitchBar";
import { RespondersInteractiveDemo } from "@/components/AudienceInteractiveBlocks";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { TrackInquiry } from "@/components/TrackInquiry";
import { ALERT_NOTICE, DISCLAIMERS } from "@/lib/copy";
import { AUDIENCES } from "@/lib/siteConfig";

const aud = AUDIENCES.responders;

export const metadata: Metadata = {
  title: "First Responders & Command — Pierce by True Index Labs",
  description: aud.doorSolution,
  openGraph: {
    title: "First Responders & Command — Pierce",
    description: aud.doorSolution,
  },
};

export default function RespondersPage() {
  return (
    <>
      <section className="rd-aud-hero">
        <div className="shell">
          <div className="rd-aud-header-card" style={{ ["--aud-accent" as string]: "var(--aud-responders)" }}>
            <div className="kicker">{aud.kicker}</div>
            <h1>{aud.headline}</h1>
            <p>{aud.intro}</p>
            <div className="rd-aud-meta-row">
              <span className="rd-pill">100% Offline Peer-to-Peer Mesh</span>
              <span className="rd-pill rd-pill-ios">iOS</span>
              <span className="rd-pill rd-pill-ios">Never Auto-Dials 911</span>
            </div>
          </div>
        </div>
      </section>

      <section className="as-ps-band" aria-label="Problems Pierce solves for responders">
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

      <RespondersInteractiveDemo />

      <TrackInquiry track="responders" />

      <div className="shell" style={{ paddingBottom: 12 }}>
        <CompactDisclaimer summary="* Responder tool & Apple alert notices" title="Important notices">
          <p>{ALERT_NOTICE}</p>
          <p>{DISCLAIMERS.join(" ")}</p>
        </CompactDisclaimer>
      </div>

      <AudienceSwitchBar current="responders" />
    </>
  );
}
