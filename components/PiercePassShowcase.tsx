"use client";

import { PierceLiveExperience } from "@/components/PierceLiveSimulator";

export type PiercePassVariant = "overview" | "full";

const TRUST_STRIP =
  "Zero Microphones · 100% Offline-Capable · Zero Facial Recognition · Local-First Mesh";

const MENTAL_MODEL = [
  {
    term: "Universe",
    role: "Integrated venues",
    detail: "A complete mapped venue environment—vessel, museum, or family center—operating offline.",
  },
  {
    term: "Star",
    role: "Individual",
    detail: "A single guest or family member carrying Pierce Pass with local-first position confidence.",
  },
  {
    term: "Constellation",
    role: "Family / group",
    detail: "A consent-based circle of Stars sharing freshness heartbeats, check-ins, and Fair Meetup points.",
  },
  {
    term: "Sky",
    role: "Venue guests",
    detail: "All participating guests within an active Universe, visible only within authorized scope.",
  },
  {
    term: "Super Sky",
    role: "Responders",
    detail: "Authorized venue safety teams and emergency responders coordinating muster and custody.",
  },
] as const;

const DEMO_UNIVERSES = [
  {
    id: "ocean-voyager",
    name: "Ocean Voyager",
    category: "11-Deck Commercial Vessel Demo",
    summary:
      "Multi-deck maritime wayfinding, CEP accuracy ring, stacked 11-deck cutaway, and On board / Ashore group status across four original synthetic stops.",
    stops: ["Harbor Gate Terminal", "Coral Cay", "Palm Quay", "Sunset Isle"],
    badge: "11 Synthetic Decks",
  },
  {
    id: "horizon-museum",
    name: "Horizon Science Museum",
    category: "Multi-Floor Indoor Wayfinding & Exhibit Explorer",
    summary:
      "Offline multi-floor indoor navigation with fictional exhibits, dining, shops, operating hours, floor tags, and tappable detail cards.",
    stops: ["Atrium Level 1", "Orbital Hall Level 2", "Marine Lab Level 3"],
    badge: "Indoor Explorer",
  },
  {
    id: "starlight-fec",
    name: "Starlight Family Fun Center",
    category: "Youth Custody Pass & Door-Line Advisory Demo",
    summary:
      "Encrypted guardian-to-child custody verification and advisory-only door-line separation alerts built with Zero Facial Recognition.",
    stops: ["Check-In Lobby", "Arcade Concourse", "North & South Exit Lines"],
    badge: "Zero Facial Recognition",
  },
  {
    id: "harborview-district",
    name: "Harborview District",
    category: "Coastal District Wayfinding & Nearby Directory",
    summary: "Synthetic coastal district navigation connecting pedestrian routes, public spaces, and nearby destinations.",
    stops: [],
    badge: "Outdoor Explorer",
  },
] as const;

export function PiercePassShowcase({ variant = "full" }: { variant?: PiercePassVariant }) {
  if (variant === "overview") {
    return (
      <section className="section" id="pierce-pass">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Pierce Pass · Companion App · Build 36 Showcase</div>
            <h2>Offline-first positioning and group safety for guests and families.</h2>
            <p className="lede">
              <strong>Pierce Pass</strong> is the consumer &amp; guest companion app powered by True Index Labs&apos; offline-first positioning and group-safety platform, designed for commercial vessels, museums/theme parks, and family entertainment centers (FECs).
            </p>
          </div>

          <div className="pp-trust-bar" role="region" aria-label="Pierce Pass privacy and architecture guarantees">
            <span className="mono">{TRUST_STRIP}</span>
          </div>

          <div className="pp-model-grid" aria-label="Canonical user mental model">
            {MENTAL_MODEL.map((item) => (
              <div key={item.term} className="pp-model-card">
                <div className="pp-model-term">{item.term}</div>
                <div className="pp-model-role">{item.role}</div>
              </div>
            ))}
          </div>

          <PierceLiveExperience variant="overview" />

          <div className="disclaimer">
            <strong>Critical Alerts &amp; Safety Notice:</strong> Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb. All venues, itineraries, and screens shown are original demonstration data with no third-party affiliation or endorsement. Pierce Pass is a situational-awareness and group-coordination aid—not a guarantee of safety, never auto-dials 911, and uses human-triggered alerts by default.
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section" id="pierce-pass">
      <div className="shell">
        <div className="section-head">
          <div className="kicker">Pierce Pass · Consumer &amp; Guest Companion App</div>
          <h2>Offline-first positioning and group safety across vessels, museums, and family venues.</h2>
          <p className="lede">
            <strong>Pierce Pass</strong> is the consumer &amp; guest companion app powered by True Index Labs&apos; offline-first positioning and group-safety platform, designed for commercial vessels, museums/theme parks, and family entertainment centers (FECs). Every feature below is patent-pending under our 7 filed USPTO provisionals.
          </p>
        </div>

        <div className="pp-trust-bar" role="region" aria-label="Pierce Pass privacy and architecture guarantees">
          <span className="mono">{TRUST_STRIP}</span>
        </div>

        <div style={{ marginTop: 32 }}>
          <div className="kicker">Canonical user mental model</div>
          <div className="pp-model-grid pp-model-grid-full">
            {MENTAL_MODEL.map((item) => (
              <article key={item.term} className="pp-model-card">
                <div className="pp-model-term">{item.term}</div>
                <div className="pp-model-role">{item.role}</div>
                <p className="pp-model-detail">{item.detail}</p>
              </article>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 40 }}>
          <div className="kicker">4 Synthetic Demo Universes · 100% original, zero third-party IP</div>
          <div className="cards-3" style={{ marginTop: 12 }}>
            {DEMO_UNIVERSES.map((u) => (
              <article key={u.id} className="panel panel-pad pp-universe-card">
                <div className="controls-row" style={{ justifyContent: "space-between" }}>
                  <span className="badge badge-cyan">{u.badge}</span>
                  <span className="badge">Demo Data</span>
                </div>
                <h3 style={{ marginTop: 12 }}>{u.name}</h3>
                <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                  {u.category}
                </div>
                <p className="muted" style={{ fontSize: 14, marginTop: 10, marginBottom: 14 }}>
                  {u.summary}
                </p>
                {u.stops.length > 0 && (
                <div className="pp-stops">
                  <div className="pp-ui-label" style={{ marginBottom: 6 }}>
                    {u.id === "ocean-voyager" ? "SYNTHETIC STOPS" : "MAPPED ZONES"}
                  </div>
                  <div className="controls-row">
                    {u.stops.map((stop) => (
                      <span key={stop} className="pp-stop-chip">
                        {stop}
                      </span>
                    ))}
                  </div>
                </div>
                )}
              </article>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 48 }}>
          <div className="section-head" style={{ marginBottom: 20 }}>
            <div className="kicker">Build 36 Demo Mode · Interactive App</div>
            <h2 style={{ fontSize: "clamp(1.5rem, 2.8vw, 2.2rem)" }}>
              Explore Pierce Pass across four venues and Constellation.
            </h2>
            <p className="lede">
              Try blueprints, 3D cutaways, emergency simulations, and group coordination in the live app.
            </p>
          </div>
          <PierceLiveExperience variant="full" />
        </div>

        <div className="panel panel-pad pp-compliance" style={{ marginTop: 36 }}>
          <div className="kicker">Compliance, Privacy &amp; Disclaimers</div>
          <div className="cards-2" style={{ marginTop: 12 }}>
            <div>
              <h3 style={{ fontSize: "1rem" }}>Critical Alerts Status</h3>
              <p className="muted" style={{ fontSize: 14, marginTop: 6 }}>
                Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb. All emergency reminders and check-in prompts are human-triggered by default, and Pierce Pass never auto-dials 911.
              </p>
            </div>
            <div>
              <h3 style={{ fontSize: "1rem" }}>Demonstration Data &amp; Non-Endorsement</h3>
              <p className="muted" style={{ fontSize: 14, marginTop: 6 }}>
                Ocean Voyager (Harbor Gate Terminal, Coral Cay, Palm Quay, Sunset Isle), Horizon Science Museum, Starlight Family Fun Center, and Harborview District are 100% synthetic demonstration Universes. No third-party company, vessel, or venue affiliation or endorsement is implied. Pierce Pass is a situational-awareness and coordination tool—not a guarantee of safety and not a replacement for 911, SOLAS-mandated maritime equipment, or certified emergency dispatch.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
