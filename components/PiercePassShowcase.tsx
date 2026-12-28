"use client";

import Link from "next/link";
import { useState } from "react";

export type PiercePassVariant = "overview" | "full";

interface HeroScreenSpec {
  id: string;
  number: string;
  shortLabel: string;
  title: string;
  universe: string;
  screenshotPath: string;
  /** Flip to true once the corresponding Build 31 PNG is placed in /public/images/pierce-pass/ */
  hasScreenshot: boolean;
  summary: string;
  highlights: string[];
}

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
] as const;

const HERO_SCREENS: HeroScreenSpec[] = [
  {
    id: "today-dashboard",
    number: "01",
    shortLabel: "Today Dashboard",
    title: "Today Dashboard",
    universe: "All 3 Synthetic Universes",
    screenshotPath: "/images/pierce-pass/01-today-dashboard.png",
    hasScreenshot: true,
    summary:
      "Clean operational overview with offline-ready mesh status, upcoming group meetup card, and instant venue switcher across all three synthetic demo Universes.",
    highlights: [
      "Offline-ready status badge with zero cellular or paid API dependency",
      "Upcoming Constellation meetup card with walking ETA",
      "One-tap Universe switcher (Ocean Voyager, Horizon Science Museum, Starlight FEC)",
    ],
  },
  {
    id: "vessel-map-cep",
    number: "02",
    shortLabel: "Vessel Map + CEP",
    title: "Multi-Deck Vessel Map + CEP Ring",
    universe: "Ocean Voyager",
    screenshotPath: "/images/pierce-pass/02-vessel-map-cep.png",
    hasScreenshot: true,
    summary:
      "Full-bleed deck plan paired with a vertical Level Rail deck switcher, live CEP Accuracy Ring (2 m target / 3 m limit) with confidence pill, and non-flickering deck confidence badge.",
    highlights: [
      "Vertical Level Rail for rapid switching across Decks 1–11",
      "Live CEP Accuracy Ring (2 m target / 3 m limit) with confidence pill",
      "Non-flickering deck confidence badge for multi-deck stability",
    ],
  },
  {
    id: "vessel-cutaway",
    number: "03",
    shortLabel: "3D Vessel Cutaway",
    title: "3D Vessel Cutaway",
    universe: "Ocean Voyager",
    screenshotPath: "/images/pierce-pass/03-vessel-3d-cutaway.png",
    hasScreenshot: true,
    summary:
      "Interactive stacked-deck spatial view across all 11 synthetic decks of Ocean Voyager, giving guests and responders immediate vertical orientation.",
    highlights: [
      "All 11 synthetic decks stacked in a clean isometric spatial cutaway",
      "Tap any deck to inspect muster zones, stairs, and guest Star markers",
      "100% original vessel geometry — zero third-party vessel names or IP",
    ],
  },
  {
    id: "constellation-meetup",
    number: "04",
    shortLabel: "Constellation & Meetup",
    title: "Constellation & Fair Meetup",
    universe: "Ocean Voyager · All Venues",
    screenshotPath: "/images/pierce-pass/04-constellation-meetup.png",
    hasScreenshot: true,
    summary:
      "Family and group status rings with freshness heartbeat, one-tap check-in, Fair Meetup central-point picker, human-triggered “Leave Now” reminders, and On board / Ashore indicator.",
    highlights: [
      "Freshness heartbeat rings with On board / Ashore status per Star",
      "Fair Meetup central-point picker balancing walk time across the group",
      "Human-triggered “Leave Now” reminders and one-tap check-in",
    ],
  },
  {
    id: "museum-explorer",
    number: "05",
    shortLabel: "Venue Explorer",
    title: "Museum / Venue Explorer",
    universe: "Horizon Science Museum",
    screenshotPath: "/images/pierce-pass/05-museum-explorer.png",
    hasScreenshot: true,
    summary:
      "Rich fictional dining, exhibits, shops, hours, floor tags, and tappable detail cards clearly labeled as demonstration data.",
    highlights: [
      "Filterable dining, exhibits, and shops with floor tags and open hours",
      "Tappable detail cards with offline route preview",
      "Clearly labeled demonstration data — zero third-party venue IP",
    ],
  },
  {
    id: "fec-custody",
    number: "06",
    shortLabel: "Youth Custody Pass",
    title: "FEC Youth Custody & Door-Line Advisory",
    universe: "Starlight Family Fun Center",
    screenshotPath: "/images/pierce-pass/06-fec-custody-doorline.png",
    hasScreenshot: true,
    summary:
      "Encrypted guardian custody pass and advisory-only door-line separation alert clearly labeled Zero Facial Recognition.",
    highlights: [
      "Encrypted guardian custody pass for verified pickup and release",
      "Advisory-only door-line separation alert for staff & guardian awareness",
      "Explicit Zero Facial Recognition & Zero Microphones privacy guarantee",
    ],
  },
];

const OCEAN_DECKS = [
  { num: 11, name: "Observation Deck", zone: "Fwd Lounge" },
  { num: 10, name: "Sun & Pool Deck", zone: "Midship Lido" },
  { num: 9, name: "Panorama Cabins", zone: "Staterooms 9A" },
  { num: 8, name: "Upper Promenade", zone: "Atrium Balcony" },
  { num: 7, name: "Muster & Lifeboat", zone: "Station B4" },
  { num: 6, name: "Dining & Theater", zone: "Grand Galley" },
  { num: 5, name: "Central Atrium", zone: "Guest Services" },
  { num: 4, name: "Harbor Cabins", zone: "Staterooms 4C" },
  { num: 3, name: "Coral Cabins", zone: "Staterooms 3B" },
  { num: 2, name: "Gangway Deck", zone: "Port Embark" },
  { num: 1, name: "Lower Utility", zone: "Crew Access" },
];

const MUSEUM_ITEMS = [
  {
    id: "orbital",
    cat: "Exhibit",
    name: "Orbital Mechanics Hall",
    floor: "L2 · North",
    hours: "09:30–17:30",
    note: "Interactive gravity well & planetary scale models. Demonstration data.",
  },
  {
    id: "cafe",
    cat: "Dining",
    name: "Meridian Terrace Café",
    floor: "L1 · Atrium",
    hours: "10:00–16:30",
    note: "Family seating, allergen cards, and stroller parking. Demonstration data.",
  },
  {
    id: "marine",
    cat: "Exhibit",
    name: "Deep Current Lab",
    floor: "L3 · East",
    hours: "09:30–17:00",
    note: "Bathymetry tank and coastal tide simulator. Demonstration data.",
  },
  {
    id: "shop",
    cat: "Shop",
    name: "Field Notes Bookshop",
    floor: "L1 · South",
    hours: "10:00–17:45",
    note: "Science kits, charts, and youth activity guides. Demonstration data.",
  },
];

function MiniPhoneFrame({
  screen,
  interactive = true,
}: {
  screen: HeroScreenSpec;
  interactive?: boolean;
}) {
  const [todayVenueIdx, setTodayVenueIdx] = useState(0);
  const [activeDeck, setActiveDeck] = useState(7);
  const [cutawayDeck, setCutawayDeck] = useState(7);
  const [checkedIn, setCheckedIn] = useState(false);
  const [leaveReminderSent, setLeaveReminderSent] = useState(false);
  const [selectedMuseumId, setSelectedMuseumId] = useState("orbital");
  const [doorAdvisory, setDoorAdvisory] = useState(true);

  const todayVenues = [
    { name: "Ocean Voyager", sub: "Coral Cay · Deck 7 · On board", meetup: "Atrium Cafe · 14:30", eta: "3 min walk" },
    { name: "Horizon Science Museum", sub: "Level 2 · Offline Mesh", meetup: "Orbital Hall · 11:15", eta: "2 min walk" },
    { name: "Starlight Family Fun Center", sub: "Custody Pass Active", meetup: "North Lobby · 16:00", eta: "1 min walk" },
  ];
  const currentToday = todayVenues[todayVenueIdx];
  const activeDeckObj = OCEAN_DECKS.find((d) => d.num === activeDeck) ?? OCEAN_DECKS[4];
  const cutawayDeckObj = OCEAN_DECKS.find((d) => d.num === cutawayDeck) ?? OCEAN_DECKS[4];
  const activeMuseum = MUSEUM_ITEMS.find((m) => m.id === selectedMuseumId) ?? MUSEUM_ITEMS[0];

  return (
    <div className="pp-phone" aria-label={screen.title + " preview"}>
      <div className="pp-phone-status">
        <span className="mono">09:41</span>
        <span className="pp-phone-pill">OFFLINE MESH</span>
        <span className="mono">100%</span>
      </div>

      {screen.hasScreenshot ? (
        <div className="pp-phone-shot">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={screen.screenshotPath}
            alt={"Pierce Pass Build 31 — " + screen.title}
            className="pp-shot-img"
          />
        </div>
      ) : (
        <div className="pp-phone-body">
          {screen.id === "today-dashboard" && (
            <div className="pp-ui">
              <div className="pp-ui-row">
                <div>
                  <div className="pp-ui-kicker">PIERCE PASS · TODAY</div>
                  <div className="pp-ui-title">{currentToday.name}</div>
                </div>
                <span className="pp-pill pp-pill-green">Offline Ready</span>
              </div>

              <div className="pp-ui-card">
                <div className="pp-ui-label">UPCOMING MEETUP</div>
                <div className="pp-ui-strong">{currentToday.meetup}</div>
                <div className="pp-ui-meta">
                  <span>{currentToday.sub}</span>
                  <span className="mono">{currentToday.eta}</span>
                </div>
              </div>

              <div className="pp-ui-card">
                <div className="pp-ui-label">SWITCH SYNTHETIC UNIVERSE</div>
                <div className="pp-ui-switcher">
                  {["Vessel", "Museum", "FEC"].map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      disabled={!interactive}
                      className={"pp-mini-btn" + (todayVenueIdx === idx ? " active" : "")}
                      onClick={() => setTodayVenueIdx(idx)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pp-ui-foot mono">Demo Mode · Build 31 Preview</div>
            </div>
          )}

          {screen.id === "vessel-map-cep" && (
            <div className="pp-ui">
              <div className="pp-ui-row">
                <div>
                  <div className="pp-ui-kicker">OCEAN VOYAGER</div>
                  <div className="pp-ui-title">
                    Deck {activeDeckObj.num} · {activeDeckObj.name}
                  </div>
                </div>
                <span className="pp-pill pp-pill-blue">Deck Lock · High</span>
              </div>

              <div className="pp-map-stage">
                <svg viewBox="0 0 200 132" className="pp-map-svg" aria-hidden="true">
                  <path
                    d="M16 66 C28 24, 62 16, 152 16 L184 30 L184 102 L152 116 C62 116, 28 108, 16 66 Z"
                    fill="#ffffff"
                    stroke="#bfc3cc"
                    strokeWidth="1.5"
                  />
                  <line x1="60" y1="20" x2="60" y2="112" stroke="#e5e7eb" strokeWidth="1" />
                  <line x1="110" y1="18" x2="110" y2="114" stroke="#e5e7eb" strokeWidth="1" />
                  <line x1="152" y1="18" x2="152" y2="114" stroke="#e5e7eb" strokeWidth="1" />
                  <rect x="44" y="54" width="126" height="24" rx="2" fill="#f0f1f3" stroke="#dcdde2" strokeWidth="1" />
                  <circle cx={96 + (activeDeck % 3) * 14} cy="66" r="21" fill="rgba(29,78,216,0.08)" stroke="#1d4ed8" strokeDasharray="3 2" strokeWidth="1" />
                  <circle cx={96 + (activeDeck % 3) * 14} cy="66" r="12" fill="rgba(29,78,216,0.14)" stroke="#1d4ed8" strokeWidth="1.5" />
                  <circle cx={96 + (activeDeck % 3) * 14} cy="66" r="3.5" fill="#1d4ed8" />
                </svg>

                <div className="pp-level-rail" role="group" aria-label="Level Rail deck switcher">
                  {[11, 9, 7, 5, 2].map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={!interactive}
                      className={"pp-rail-btn" + (activeDeck === d ? " active" : "")}
                      onClick={() => setActiveDeck(d)}
                    >
                      D{d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pp-ui-meta">
                <span className="pp-pill pp-pill-blue">CEP 1.9 m (2 m / 3 m)</span>
                <span className="mono">{activeDeckObj.zone}</span>
              </div>
            </div>
          )}

          {screen.id === "vessel-cutaway" && (
            <div className="pp-ui">
              <div className="pp-ui-row">
                <div>
                  <div className="pp-ui-kicker">3D VESSEL CUTAWAY</div>
                  <div className="pp-ui-title">11 Synthetic Decks</div>
                </div>
                <span className="pp-pill pp-pill-dark">Deck {cutawayDeckObj.num}</span>
              </div>

              <div className="pp-cutaway-stack" role="group" aria-label="11 synthetic decks">
                {OCEAN_DECKS.map((d) => {
                  const isSel = d.num === cutawayDeck;
                  return (
                    <button
                      key={d.num}
                      type="button"
                      disabled={!interactive}
                      className={"pp-deck-slice" + (isSel ? " active" : "")}
                      onClick={() => setCutawayDeck(d.num)}
                      title={"Deck " + d.num + ": " + d.name}
                    >
                      <span className="mono">D{String(d.num).padStart(2, "0")}</span>
                      <span className="pp-deck-bar" />
                      <span className="pp-deck-zone">{d.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pp-ui-foot mono">
                Active: D{cutawayDeckObj.num} · {cutawayDeckObj.zone}
              </div>
            </div>
          )}

          {screen.id === "constellation-meetup" && (
            <div className="pp-ui">
              <div className="pp-ui-row">
                <div>
                  <div className="pp-ui-kicker">CONSTELLATION · 4 STARS</div>
                  <div className="pp-ui-title">Fair Meetup</div>
                </div>
                <span className="pp-pill pp-pill-green">3 On board · 1 Ashore</span>
              </div>

              <div className="pp-star-list">
                <div className="pp-star-row">
                  <span className="pp-ring pp-ring-green" />
                  <span className="pp-star-name">Alex (You)</span>
                  <span className="mono">On board · 4s</span>
                </div>
                <div className="pp-star-row">
                  <span className="pp-ring pp-ring-green" />
                  <span className="pp-star-name">Jordan</span>
                  <span className="mono">On board · 9s</span>
                </div>
                <div className="pp-star-row">
                  <span className="pp-ring pp-ring-blue" />
                  <span className="pp-star-name">Sam</span>
                  <span className="mono">Ashore · Coral Cay</span>
                </div>
              </div>

              <div className="pp-ui-card">
                <div className="pp-ui-label">FAIR MEETUP CENTRAL POINT</div>
                <div className="pp-ui-strong">Deck 5 · Central Atrium</div>
                <div className="pp-ui-switcher" style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    disabled={!interactive}
                    className={"pp-mini-btn" + (checkedIn ? " active" : "")}
                    onClick={() => setCheckedIn((v) => !v)}
                  >
                    {checkedIn ? "Checked In ✓" : "One-Tap Check-In"}
                  </button>
                  <button
                    type="button"
                    disabled={!interactive}
                    className={"pp-mini-btn" + (leaveReminderSent ? " active" : "")}
                    onClick={() => setLeaveReminderSent((v) => !v)}
                  >
                    {leaveReminderSent ? "Sent “Leave Now”" : "Send “Leave Now”"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {screen.id === "museum-explorer" && (
            <div className="pp-ui">
              <div className="pp-ui-row">
                <div>
                  <div className="pp-ui-kicker">HORIZON SCIENCE MUSEUM</div>
                  <div className="pp-ui-title">Venue Explorer</div>
                </div>
                <span className="pp-pill">Demo Data</span>
              </div>

              <div className="pp-explorer-list">
                {MUSEUM_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!interactive}
                    className={"pp-explorer-item" + (selectedMuseumId === item.id ? " active" : "")}
                    onClick={() => setSelectedMuseumId(item.id)}
                  >
                    <div>
                      <div className="pp-star-name">{item.name}</div>
                      <div className="pp-ui-sub">
                        {item.cat} · {item.floor}
                      </div>
                    </div>
                    <span className="mono pp-ui-sub">{item.hours}</span>
                  </button>
                ))}
              </div>

              <div className="pp-ui-card">
                <div className="pp-ui-label">
                  {activeMuseum.cat.toUpperCase()} · {activeMuseum.floor}
                </div>
                <div className="pp-ui-sub" style={{ color: "var(--ink-secondary)" }}>
                  {activeMuseum.note}
                </div>
              </div>
            </div>
          )}

          {screen.id === "fec-custody" && (
            <div className="pp-ui">
              <div className="pp-ui-row">
                <div>
                  <div className="pp-ui-kicker">STARLIGHT FAMILY FUN CENTER</div>
                  <div className="pp-ui-title">Guardian Custody Pass</div>
                </div>
                <span className="pp-pill pp-pill-green">Zero Facial Rec</span>
              </div>

              <div className="pp-ui-card">
                <div className="pp-ui-label">ENCRYPTED CUSTODY TOKEN</div>
                <div className="pp-custody-row">
                  <div className="pp-qr-stub" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                  <div>
                    <div className="pp-ui-strong">Pass #SF-4092 · Verified</div>
                    <div className="pp-ui-sub">Guardian ↔ Child #1 · Local Mesh</div>
                  </div>
                </div>
              </div>

              <div className={"pp-advisory-box" + (doorAdvisory ? " is-alert" : "")}>
                <div className="pp-ui-row">
                  <span className="pp-ui-label" style={{ color: doorAdvisory ? "#b91c1c" : "var(--emerald)" }}>
                    {doorAdvisory ? "ADVISORY-ONLY DOOR-LINE ALERT" : "ALL STARS INSIDE CONCOURSE"}
                  </span>
                </div>
                <div className="pp-ui-sub" style={{ color: "var(--ink)" }}>
                  {doorAdvisory
                    ? "Child Star near North Exit threshold without Guardian Star. Staff & guardian notified."
                    : "Guardian and Child Stars within 4 m inside Arcade Concourse."}
                </div>
                <button
                  type="button"
                  disabled={!interactive}
                  className="pp-mini-btn"
                  style={{ marginTop: 6 }}
                  onClick={() => setDoorAdvisory((v) => !v)}
                >
                  {doorAdvisory ? "Acknowledge Advisory" : "Simulate Door-Line Advisory"}
                </button>
              </div>

              <div className="pp-ui-foot mono">Advisory Only · Zero Facial Recognition</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PiercePassShowcase({ variant = "full" }: { variant?: PiercePassVariant }) {
  const [activeScreenIdx, setActiveScreenIdx] = useState(0);
  const activeScreen = HERO_SCREENS[activeScreenIdx] ?? HERO_SCREENS[0];

  if (variant === "overview") {
    return (
      <section className="section" id="pierce-pass">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Pierce Pass · Companion App · Build 31 Showcase</div>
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

          <div className="panel" style={{ marginTop: 20 }}>
            <div className="panel-pad" style={{ borderBottom: "1px solid var(--hairline)" }}>
              <div className="tabs" role="tablist" aria-label="Pierce Pass 6 hero screens">
                {HERO_SCREENS.map((screen, idx) => (
                  <button
                    key={screen.id}
                    type="button"
                    role="tab"
                    className="tab"
                    aria-selected={activeScreenIdx === idx}
                    onClick={() => setActiveScreenIdx(idx)}
                  >
                    <span className="mono" style={{ opacity: 0.7, marginRight: 6 }}>
                      {screen.number}
                    </span>
                    {screen.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="pp-overview-stage panel-pad">
              <div className="pp-overview-phone-col">
                <MiniPhoneFrame screen={activeScreen} interactive />
              </div>

              <div className="pp-overview-copy">
                <div className="controls-row">
                  <span className="badge badge-cyan">Screen {activeScreen.number} of 06</span>
                  <span className="badge">{activeScreen.universe}</span>
                  <span className="badge badge-amber">Patent pending · Build 31 Demo</span>
                </div>
                <h3 style={{ fontSize: "clamp(1.35rem, 2.5vw, 1.8rem)", marginTop: 12 }}>
                  {activeScreen.title}
                </h3>
                <p className="lede" style={{ marginTop: 10 }}>
                  {activeScreen.summary}
                </p>

                <ul className="pp-bullets">
                  {activeScreen.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>

                <div className="pp-mini-universes">
                  <div className="pp-ui-label" style={{ marginBottom: 8 }}>
                    3 ORIGINAL SYNTHETIC DEMO UNIVERSES (ZERO THIRD-PARTY IP)
                  </div>
                  <div className="controls-row">
                    <span className="badge">Ocean Voyager (11 Decks)</span>
                    <span className="badge">Horizon Science Museum</span>
                    <span className="badge">Starlight Family Fun Center</span>
                  </div>
                </div>

                <div className="hero-actions" style={{ marginTop: 22 }}>
                  <Link className="btn btn-primary" href="/products#pierce-pass">
                    Explore full Pierce Pass showcase →
                  </Link>
                  <Link className="btn" href="/pierce">
                    Pierce platform overview
                  </Link>
                </div>
              </div>
            </div>
          </div>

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
          <div className="kicker">3 Synthetic Demo Universes · 100% original, zero third-party IP</div>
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
              </article>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 48 }}>
          <div className="section-head" style={{ marginBottom: 20 }}>
            <div className="kicker">Build 31 Demo Mode · 6 Hero Screens</div>
            <h2 style={{ fontSize: "clamp(1.5rem, 2.8vw, 2.2rem)" }}>
              Interactive UI previews across all six companion app surfaces.
            </h2>
            <p className="lede">
              Interact directly with each light-mode device frame below—switch Universes, step through Ocean Voyager&apos;s Level Rail and 11-deck cutaway, test Fair Meetup check-ins, inspect Horizon Museum cards, or toggle the Starlight FEC door-line advisory.
            </p>
          </div>

          <div className="pp-screens-grid">
            {HERO_SCREENS.map((screen) => (
              <article key={screen.id} className="panel pp-screen-card">
                <div className="pp-screen-head">
                  <div className="controls-row" style={{ justifyContent: "space-between", width: "100%" }}>
                    <span className="mono pp-screen-num">SCREEN {screen.number}</span>
                    <span className="badge">{screen.universe}</span>
                  </div>
                  <h3 style={{ marginTop: 8 }}>{screen.title}</h3>
                </div>

                <div className="pp-screen-frame-wrap">
                  <MiniPhoneFrame screen={screen} interactive />
                </div>

                <div className="pp-screen-foot">
                  <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>
                    {screen.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>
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
                Ocean Voyager (Harbor Gate Terminal, Coral Cay, Palm Quay, Sunset Isle), Horizon Science Museum, and Starlight Family Fun Center are 100% synthetic demonstration Universes. No third-party company, vessel, or venue affiliation or endorsement is implied. Pierce Pass is a situational-awareness and coordination tool—not a guarantee of safety and not a replacement for 911, SOLAS-mandated maritime equipment, or certified emergency dispatch.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
