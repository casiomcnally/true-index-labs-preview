import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AudienceSwitchBar } from "@/components/AudienceSwitchBar";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { TrackInquiry } from "@/components/TrackInquiry";
import { ALERT_NOTICE, DISCLAIMERS } from "@/lib/copy";
import { AUDIENCES, SHOW_PARTNERS } from "@/lib/siteConfig";

const aud = AUDIENCES.partners;

export const metadata: Metadata = {
  title: "Safety Partners — Pierce by True Index Labs",
  description: aud.doorSolution,
};

export default function PartnersPage() {
  if (!SHOW_PARTNERS) {
    redirect("/");
  }

  return (
    <>
      <section className="rd-aud-hero">
        <div className="shell">
          <div className="rd-aud-header-card" style={{ ["--aud-accent" as string]: "var(--aud-partners)" }}>
            <div className="kicker">{aud.kicker}</div>
            <h1>{aud.headline}</h1>
            <p>{aud.intro}</p>
            <div className="rd-aud-meta-row">
              <span className="rd-pill">Consent-First · Auto-Expiring</span>
              <span className="rd-pill rd-pill-ios">iOS</span>
              <span className="rd-pill rd-pill-ios">Zero Facial Recognition</span>
            </div>
          </div>
        </div>
      </section>

      <section className="as-ps-band" aria-label="Problems Pierce solves for community safety partners">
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

      {/* Privacy-by-design strip */}
      <section className="section" aria-labelledby="partners-privacy-heading">
        <div className="shell">
          <div className="kicker">Privacy By Design</div>
          <h2 id="partners-privacy-heading" style={{ margin: "6px 0 14px" }}>Built for family trust, never surveillance</h2>
          <div className="rd-privacy-grid">
            <div className="rd-privacy-item">
              <strong>Zero Microphones</strong>
              <span>Commercial Pierce apps use zero audio capture or voice monitoring.</span>
            </div>
            <div className="rd-privacy-item">
              <strong>Zero Facial Recognition</strong>
              <span>Guardian reunification is verified through opt-in Constellation tokens, never biometrics.</span>
            </div>
            <div className="rd-privacy-item">
              <strong>Consent-First Sharing</strong>
              <span>Every session is visible, opt-in, and automatically expires when the event or trip ends.</span>
            </div>
            <div className="rd-privacy-item">
              <strong>Never Auto-Dials 911</strong>
              <span>Assists families, volunteers, and responders without replacing official emergency dispatch.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Generic gifted / sponsored license note */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="shell">
          <div className="panel panel-pad">
            <div className="kicker">Sponsored &amp; Gifted Partner Licenses</div>
            <h3 style={{ margin: "6px 0 8px" }}>Supporting qualified nonprofit and community safety programs</h3>
            <p className="muted" style={{ margin: 0, maxWidth: "68ch" }}>
              True Index Labs sets aside sponsored and gifted Pierce licenses for qualified nonprofit organizations and community family-safety programs. Reach out below to discuss whether a partner license fits your events or member families.
            </p>
          </div>
        </div>
      </section>

      <TrackInquiry track="partners" />

      <div className="shell" style={{ paddingBottom: 12 }}>
        <CompactDisclaimer summary="* Non-endorsement & emergency-tool disclaimers" title="Required partner disclaimers">
          <p>No third-party affiliation, sponsorship, or endorsement is implied by True Index Labs.</p>
          <p>{ALERT_NOTICE}</p>
          <p>{DISCLAIMERS.join(" ")}</p>
        </CompactDisclaimer>
      </div>

      <AudienceSwitchBar current="partners" />
    </>
  );
}
