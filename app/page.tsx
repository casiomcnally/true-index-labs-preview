import Link from "next/link";
import { redirect } from "next/navigation";
import { CumulativeFieldData } from "@/components/CumulativeFieldData";
import { CurrentPierceBuild } from "@/components/CurrentPierceBuild";
import { LatestFieldTest } from "@/components/LatestFieldTest";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { ALERT_NOTICE, DISCLAIMERS, EMAIL } from "@/lib/copy";
import { getVisibleAudiences, SHOW_PARTNERS } from "@/lib/siteConfig";

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ for?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const raw = sp?.for;

  if (raw === "families") redirect("/families");
  if (raw === "venues") redirect("/venues");
  if (raw === "responders") redirect("/responders");
  if (raw === "partners" && SHOW_PARTNERS) redirect("/partners");

  const audiences = getVisibleAudiences();

  return (
    <>
      {/* 01 HERO */}
      <section className="rd-hero" id="top">
        <div className="shell rd-hero-grid">
          <div>
            <div className="kicker">True Index Labs · Clermont, Florida · Pierce Platform</div>
            <h1>
              Find <em>your people</em>. Guide every exit.
            </h1>
            <p className="rd-tagline">Good every day, excellent when you need it most.</p>
            <div className="rd-outage-box" data-testid="offline-stability-callout" role="note" aria-label="Offline stability on iOS when cell networks go down">
              <div className="rd-outage-pills">
                <span className="rd-pill">Stable When Cell Networks Go Down</span>
                <span className="rd-pill rd-pill-ios">iOS</span>
              </div>
              <p>
                When the cell network goes out, Pierce keeps working on iOS—with zero reliance on cell towers, Wi-Fi, or cloud servers.
              </p>
            </div>
          </div>
          <figure className="rd-hero-art">
            <div className="rd-hero-art-frame">
              <img
                src="/media/scenes/museum-5-reunion.jpg"
                alt="Illustrated scene of a family reuniting calmly inside a sunlit fictional venue"
                width={1280}
                height={800}
              />
            </div>
            <figcaption>Fictional venue illustration · Everyday Constellation meet-up &amp; guided exit</figcaption>
          </figure>
        </div>
      </section>

      {/* 02 AUDIENCE DOORS ("What problem can we help you solve?") */}
      <section className="rd-doors-section" aria-labelledby="doors-heading" data-testid="audience-doors">
        <div className="shell">
          <div className="rd-section-head">
            <div className="kicker">Choose Your Track</div>
            <h2 id="doors-heading">What problem can we help you solve?</h2>
            <p>
              Pick your perspective to see concrete problems Pierce solves, try an interactive demo, and take the next step in one tap.
            </p>
          </div>
          <div className="rd-doors-grid" data-count={audiences.length}>
            {audiences.map((aud) => (
              <Link
                key={aud.id}
                href={aud.href}
                className="rd-door"
                data-testid={"door-" + aud.id}
                style={{ ["--door-accent" as string]: `var(--aud-${aud.id})` }}
              >
                <span className="rd-door-top">
                  <span className="rd-door-dot" aria-hidden="true" />
                  {aud.kicker}
                </span>
                <h3>{aud.title}</h3>
                <p className="rd-door-problem">{aud.doorProblem}</p>
                <p className="rd-door-solution">{aud.doorSolution}</p>
                <span className="rd-door-cta">Explore {aud.shortLabel} →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 03 ATTENTION STEP (Short clip linking to dedicated /demo page) */}
      <section className="rd-attention" aria-labelledby="attention-heading">
        <div className="shell">
          <div className="rd-attention-card">
            <div className="rd-attention-media">
              <video
                src="/media/waypoint-building.mp4"
                poster="/media/waypoint-building-poster.jpg"
                muted
                loop
                playsInline
                autoPlay
                preload="metadata"
                aria-label="Fictional venue walkthrough preview showing Pierce everyday and emergency guidance"
              />
            </div>
            <div className="rd-attention-copy">
              <div className="kicker">One App · Two Modes</div>
              <h2 id="attention-heading">Everyday guidance that flips to emergency routing in a second.</h2>
              <div className="rd-mode-badges">
                <span className="rd-mode-chip rd-mode-chip-everyday">Everyday · Pierce Pass</span>
                <span className="rd-mode-chip rd-mode-chip-emergency">Emergency · Pierce Thru</span>
              </div>
              <p>
                Explore all 6 fictional 3D venues—High-Rise, Stadium, Hospital, Cruise Ship, Museum, and Youth Center—with side-by-side walkthroughs, playback timelines, and synced phone and responder views.
              </p>
              <Link href="/demo" className="btn btn-primary" data-testid="home-see-demo-btn">
                See the live 3D demo →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 04 PROOF STRIP */}
      <section className="rd-proof" aria-label="Field testing, simulation scale, and patents">
        <div className="shell">
          <div className="rd-proof-grid">
            <div className="rd-stat">
              <div className="rd-stat-val">152+ hrs</div>
              <div className="rd-stat-label">Real-world multi-device field data on land and at sea (Dec 2026 – Jan 2027)*</div>
            </div>
            <div className="rd-stat">
              <div className="rd-stat-val">30M+</div>
              <div className="rd-stat-label">Anonymized field data points collected across indoor &amp; maritime runs</div>
            </div>
            <div className="rd-stat">
              <div className="rd-stat-val">120M</div>
              <div className="rd-stat-label">3D-venue Monte Carlo trials (simulation results, not field validation)*</div>
            </div>
            <div className="rd-stat">
              <div className="rd-stat-val">7</div>
              <div className="rd-stat-label">Patents pending across offline positioning, mesh, and evacuation*</div>
            </div>
          </div>
          <CumulativeFieldData />
          <LatestFieldTest />
        </div>
      </section>

      <CurrentPierceBuild section />

      {/* 05 TRUST LINE + 06 CLOSING CTA */}
      <section className="rd-trust-band" aria-label="Privacy rules and contact">
        <div className="shell">
          <div className="rd-trust-box">
            <div className="rd-trust-items">
              <span>Built for iOS</span>
              <span>·</span>
              <span>Zero microphones</span>
              <span>·</span>
              <span>Zero facial recognition</span>
              <span>·</span>
              <span>Consent-first sharing · you choose when it ends</span>
              <span>·</span>
              <span>Never auto-dials 911</span>
            </div>
            <div className="rd-trust-cta-row">
              <div>
                <strong>Ready to talk?</strong> Pricing is tailored per deployment—email{" "}
                <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
              </div>
              <div className="controls-row">
                <Link href="/pricing" className="btn btn-primary">
                  Contact for Pricing →
                </Link>
                <Link href="/contact" className="btn">
                  Start an Inquiry
                </Link>
              </div>
            </div>
            <CompactDisclaimer summary="* Simulation, patent & Apple alert notices" title="Important notices">
              <p>{ALERT_NOTICE}</p>
              <p>{DISCLAIMERS.join(" ")}</p>
            </CompactDisclaimer>
          </div>
        </div>
      </section>
    </>
  );
}
