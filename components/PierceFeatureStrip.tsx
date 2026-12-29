"use client";

import { useEffect, useState } from "react";
import "@/app/feature-strip.css";

export type Mode = "everyday" | "emergency";

/* ------------------------------------------------------------------ */
/* Card 1 — Emergency Response Coordination (Super Sky Command)        */
/* ------------------------------------------------------------------ */

type Scenario = "headcount" | "evac" | "muster";
type Counts = { accounted: number; transit: number; unverified: number; stranded: number };
type Zone = { name: string; counts: Counts };

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: "headcount", label: "Command Headcount" },
  { id: "evac", label: "Evac & AED" },
  { id: "muster", label: "Maritime Muster" },
];

const INITIAL: Record<Scenario, Zone[]> = {
  headcount: [
    { name: "Atrium · L1", counts: { accounted: 142, transit: 18, unverified: 6, stranded: 0 } },
    { name: "Galleries · L2", counts: { accounted: 96, transit: 24, unverified: 9, stranded: 2 } },
    { name: "Offices · L3", counts: { accounted: 41, transit: 12, unverified: 5, stranded: 1 } },
  ],
  evac: [
    { name: "East Wing · L2", counts: { accounted: 38, transit: 21, unverified: 4, stranded: 3 } },
    { name: "Stairwell B", counts: { accounted: 12, transit: 30, unverified: 2, stranded: 1 } },
    { name: "West Wing · L3", counts: { accounted: 27, transit: 16, unverified: 6, stranded: 2 } },
  ],
  muster: [
    { name: "Deck 5 · Cabins", counts: { accounted: 210, transit: 64, unverified: 12, stranded: 3 } },
    { name: "Deck 8 · Dining", counts: { accounted: 188, transit: 52, unverified: 9, stranded: 1 } },
    { name: "Deck 11 · Pool", counts: { accounted: 74, transit: 38, unverified: 7, stranded: 2 } },
  ],
};

const MAX_STEP: Record<Scenario, number> = { headcount: 2, evac: 2, muster: 2 };

function advanceZone(z: Zone, step: number): Zone {
  const c = { ...z.counts };
  if (step === 1) {
    const moved = Math.ceil(c.transit * 0.6);
    const found = Math.ceil(c.unverified * 0.5);
    c.transit -= moved;
    c.accounted += moved + found;
    c.unverified -= found;
  } else if (step >= 2) {
    c.accounted += c.transit + c.unverified + c.stranded;
    c.transit = 0;
    c.unverified = 0;
    c.stranded = 0;
  }
  return { name: z.name, counts: c };
}

function statusFor(scenario: Scenario, step: number): string {
  if (scenario === "headcount") {
    return [
      "Live zone accountability across Horizon Science Museum.",
      "Zone sweep advanced · unverified occupants re-checked.",
      "All zones cleared · headcount reconciled.",
    ][step];
  }
  if (scenario === "evac") {
    return [
      "3 non-ambulatory guests flagged · nearest AED 40 m away.",
      "Buddy-ferry team paired · closest AED dispatched to East Wing.",
      "Buddy-ferry complete · AED on scene · stairwells flowing.",
    ][step];
  }
  return [
    "Night muster under way · lifeboat 4 at 92%, lifeboat 7 at 61%.",
    "Lifeboat loads rebalanced · family Constellations kept together.",
    "All stations mustered · every Constellation accounted for.",
  ][step];
}

function actionLabel(scenario: Scenario, step: number): string {
  if (step >= MAX_STEP[scenario]) return "Reset Scenario";
  if (scenario === "evac") return step === 0 ? "Dispatch Buddy-Ferry & AED" : "Advance Zone Clearance";
  if (scenario === "muster") return step === 0 ? "Rebalance Lifeboat Loads" : "Advance Zone Clearance";
  return "Advance Zone Clearance";
}

export function ResponderCard({ mode }: { mode: Mode }) {
  const [scenario, setScenario] = useState<Scenario>("headcount");
  const [step, setStep] = useState(0);
  const zones = INITIAL[scenario].map((z) => advanceZone(z, step));
  const totals = zones.reduce<Counts>(
    (a, z) => ({
      accounted: a.accounted + z.counts.accounted,
      transit: a.transit + z.counts.transit,
      unverified: a.unverified + z.counts.unverified,
      stranded: a.stranded + z.counts.stranded,
    }),
    { accounted: 0, transit: 0, unverified: 0, stranded: 0 },
  );
  const all = totals.accounted + totals.transit + totals.unverified + totals.stranded;
  const pick = (s: Scenario) => {
    setScenario(s);
    setStep(0);
  };
  return (
    <article className={"fs-card fs-card-responder" + (mode === "emergency" ? " is-emphasis" : "")} data-testid="fs-card-responder">
      <header className="fs-card-head">
        <span className="fs-card-kicker">Super Sky · Responder Command</span>
        <h3>Emergency Response Coordination</h3>
      </header>
      <div className="fs-pills" role="group" aria-label="Responder scenario">
        {SCENARIOS.map((s) => (
          <button key={s.id} type="button" aria-pressed={scenario === s.id} onClick={() => pick(s.id)} data-testid={"fs-scn-" + s.id}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="fs-zones" aria-live="polite">
        <div className="fs-zone-row fs-zone-head" aria-hidden="true">
          <span>Zone</span>
          <span className="is-ok" title="Accounted for">Acct</span>
          <span className="is-move" title="In transit">Trns</span>
          <span className="is-unk" title="Unverified">Unv</span>
          <span className="is-bad" title="Stranded">Str</span>
        </div>
        {zones.map((z) => (
          <div className="fs-zone-row" key={z.name}>
            <span className="fs-zone-name">{z.name}</span>
            <span className="is-ok">{z.counts.accounted}</span>
            <span className="is-move">{z.counts.transit}</span>
            <span className="is-unk">{z.counts.unverified}</span>
            <span className="is-bad">{z.counts.stranded}</span>
          </div>
        ))}
        <div className="fs-bar" aria-hidden="true">
          <i className="is-ok" style={{ width: (totals.accounted / all) * 100 + "%" }} />
          <i className="is-move" style={{ width: (totals.transit / all) * 100 + "%" }} />
          <i className="is-unk" style={{ width: (totals.unverified / all) * 100 + "%" }} />
          <i className="is-bad" style={{ width: (totals.stranded / all) * 100 + "%" }} />
        </div>
        <div className="fs-legend">
          <span><i className="is-ok" />Accounted For {totals.accounted}</span>
          <span><i className="is-move" />In Transit {totals.transit}</span>
          <span><i className="is-unk" />Unverified {totals.unverified}</span>
          <span><i className="is-bad" />Stranded {totals.stranded}</span>
        </div>
      </div>

      <p className="fs-status" data-testid="fs-responder-status">{statusFor(scenario, step)}</p>

      <button
        type="button"
        className="fs-action"
        data-testid="fs-responder-action"
        onClick={() => setStep((s) => (s >= MAX_STEP[scenario] ? 0 : s + 1))}
      >
        {actionLabel(scenario, step)}
      </button>

      <ul className="fs-points">
        {scenario === "muster" ? (
          <>
            <li>Night-muster accountability, deck by deck</li>
            <li>Lifeboat loads rebalanced, families kept together</li>
            <li>Watertight-barrier aware routing</li>
          </>
        ) : (
          <>
            <li>Circulatory exit flow prevents stairwell crushes</li>
            <li>Dynamic rerouting around fire, smoke, blocked doors</li>
            <li>100% offline peer-to-peer mesh · battery-pooling survival mode</li>
          </>
        )}
      </ul>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Card 2 — Meet Up Across Town (Outdoor → Indoor Handoff)             */
/* ------------------------------------------------------------------ */

const MEET_STEPS = [
  { label: "1. Across Town", dist: "1.2 km", bearing: "NE", cue: "Street-level guidance · Harborview District", a: [62, 214], b: [338, 196], mid: [200, 205] },
  { label: "2. Building Entry", dist: "180 m", bearing: "N", cue: "Outdoor → indoor handoff at the atrium doors", a: [150, 150], b: [262, 142], mid: [206, 146] },
  { label: "3. Exact Floor & Room", dist: "6 m", bearing: "→", cue: "Floor change cue: take lift to Floor 3 · Room 312", a: [192, 57], b: [214, 57], mid: [252, 55] },
] as const;

export function MeetupCard({ mode }: { mode: Mode }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [secs, setSecs] = useState(29 * 60 + 45);

  useEffect(() => {
    const id = window.setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 30 * 60)), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (step >= MEET_STEPS.length - 1) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStep((s) => Math.min(MEET_STEPS.length - 1, s + 1)), 1800);
    return () => window.clearTimeout(id);
  }, [playing, step]);

  const cur = MEET_STEPS[step];
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");

  return (
    <article className={"fs-card fs-card-meetup" + (mode === "everyday" ? " is-emphasis" : "")} data-testid="fs-card-meetup">
      <header className="fs-card-head">
        <span className="fs-card-kicker">Pierce Pass · Consent-First Meetups</span>
        <h3>Meet Up Across Town</h3>
      </header>

      <div className="fs-timer" data-testid="fs-timer">
        <span className="fs-timer-dot" aria-hidden="true" />
        <span className="fs-timer-val">{mm}:{ss} remaining</span>
        <span>· Auto-expires · Zero covert tracking</span>
      </div>

      <svg className="fs-map" viewBox="0 0 400 250" role="img" aria-label={"Harborview District meetup map, step " + (step + 1) + ": " + cur.cue}>
        <defs>
          <pattern id="fs-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="var(--ink)" strokeOpacity="0.05" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="400" height="250" rx="12" fill="var(--bg)" />
        <rect x="0" y="0" width="400" height="250" rx="12" fill="url(#fs-grid)" />
        {/* streets */}
        <g stroke="var(--fs-map-road)" strokeWidth="12" strokeLinecap="round">
          <path d="M0 190 H400" />
          <path d="M0 120 H120" />
          <path d="M280 120 H400" />
          <path d="M110 250 V120" />
          <path d="M300 250 V120" />
        </g>
        <g stroke="var(--fs-map-line)" strokeWidth="1" fill="none">
          <path d="M0 190 H400" strokeDasharray="6 6" />
        </g>
        {/* blocks */}
        <g fill="var(--surface-subtle)" stroke="var(--fs-map-line)">
          <rect x="14" y="132" width="80" height="44" rx="4" />
          <rect x="126" y="200" width="60" height="38" rx="4" />
          <rect x="214" y="200" width="70" height="38" rx="4" />
          <rect x="316" y="132" width="70" height="44" rx="4" />
          <rect x="14" y="14" width="90" height="40" rx="4" />
          <rect x="300" y="14" width="86" height="40" rx="4" />
        </g>
        {/* multi-story atrium building with floors */}
        <g>
          <rect x="124" y="40" width="152" height="86" rx="6" fill="var(--fs-map-road)" stroke="var(--ink)" strokeOpacity="0.35" />
          <line x1="124" y1="68" x2="276" y2="68" stroke="var(--ink)" strokeOpacity="0.15" />
          <line x1="124" y1="97" x2="276" y2="97" stroke="var(--ink)" strokeOpacity="0.15" />
          <text x="130" y="52" className="fs-svg-floor">Floor 3</text>
          <text x="130" y="81" className="fs-svg-floor">Floor 2</text>
          <text x="130" y="110" className="fs-svg-floor">Floor 1</text>
          <text x="200" y="34" textAnchor="middle" className="fs-svg-label">Harborview Atrium</text>
          {step === 2 ? (
            <g>
              <rect x="236" y="46" width="32" height="18" rx="3" fill="var(--accent)" fillOpacity="0.14" stroke="var(--accent)" />
              <text x="252" y="58.5" textAnchor="middle" className="fs-svg-room">312</text>
            </g>
          ) : null}
        </g>
        <text x="200" y="244" textAnchor="middle" className="fs-svg-label">Harborview District</text>

        {/* routes */}
        <path d="M62 214 C 90 180, 120 160, 150 150 S 176 100, 192 57" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="5 5" opacity={step === 0 ? 0.35 : 0.9} />
        <path d="M338 196 C 320 170, 290 156, 262 142 S 228 100, 214 57" fill="none" stroke="var(--warm)" strokeWidth="2.5" strokeDasharray="5 5" opacity={step === 0 ? 0.35 : 0.9} />

        {/* midpoint pin */}
        <g transform={"translate(" + cur.mid[0] + " " + cur.mid[1] + ")"} className="fs-move">
          <circle r="7" fill="var(--sage)" fillOpacity="0.18" />
          <circle r="3.5" fill="var(--sage)" />
          {step < 2 ? <text x="0" y="-11" textAnchor="middle" className="fs-svg-mid">Meet</text> : null}
        </g>

        {/* stars */}
        <g transform={"translate(" + cur.a[0] + " " + cur.a[1] + ")"} className="fs-move">
          <circle r="11" fill="var(--accent)" fillOpacity="0.16" />
          <path d="M0-7 L2-2 L7-2 L3 1.5 L4.5 7 L0 3.8 L-4.5 7 L-3 1.5 L-7-2 L-2-2 Z" fill="var(--accent)" />
          {step < 2 ? <text x="0" y="22" textAnchor="middle" className="fs-svg-star">Star A</text> : null}
        </g>
        <g transform={"translate(" + cur.b[0] + " " + cur.b[1] + ")"} className="fs-move">
          <circle r="11" fill="var(--warm)" fillOpacity="0.18" />
          <path d="M0-7 L2-2 L7-2 L3 1.5 L4.5 7 L0 3.8 L-4.5 7 L-3 1.5 L-7-2 L-2-2 Z" fill="var(--warm)" />
          {step < 2 ? <text x="0" y="22" textAnchor="middle" className="fs-svg-star">Star B</text> : null}
        </g>
      </svg>

      <div className="fs-readout" aria-live="polite">
        <span><b>{cur.dist}</b> apart</span>
        <span className="fs-bearing" aria-label={"Bearing " + cur.bearing}>{cur.bearing}</span>
        <span className="fs-cue" data-testid="fs-meetup-cue">{cur.cue}</span>
      </div>

      <div className="fs-steps" role="group" aria-label="Meetup steps">
        {MEET_STEPS.map((s, i) => (
          <button key={s.label} type="button" aria-pressed={step === i} onClick={() => { setPlaying(false); setStep(i); }} data-testid={"fs-meet-step-" + i}>
            {s.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="fs-action is-secondary"
        data-testid="fs-meetup-play"
        onClick={() => {
          if (playing) { setPlaying(false); return; }
          if (step >= MEET_STEPS.length - 1) setStep(0);
          setPlaying(true);
        }}
      >
        {playing ? "Pause" : step >= MEET_STEPS.length - 1 ? "Replay Meetup" : "Play Meetup"}
      </button>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Card 3 — Constellation at Theme Parks & Big Venues                   */
/* ------------------------------------------------------------------ */

type ParkPhase = "together" | "alert" | "intercept" | "reunified";

const WAITS = [
  { name: "Comet Coaster", min: 15, level: 0.45 },
  { name: "Nebula Rapids", min: 30, level: 0.8 },
  { name: "Orbit Carousel", min: 5, level: 0.2 },
];

export function ConstellationCard({ mode }: { mode: Mode }) {
  const [phase, setPhase] = useState<ParkPhase>("together");
  const [meetPin, setMeetPin] = useState(false);

  useEffect(() => {
    if (phase !== "alert") return;
    const id = window.setTimeout(() => setPhase("intercept"), 1400);
    return () => window.clearTimeout(id);
  }, [phase]);

  const wandering = phase !== "together";
  const kid: [number, number] = phase === "together" ? [200, 140] : phase === "reunified" ? [200, 140] : [330, 62];
  const status: Record<ParkPhase, string> = {
    together: "Constellation together inside the family perimeter.",
    alert: "Separation alert · Kid Star left the Constellation perimeter.",
    intercept: "Guided intercept · indoor/outdoor path to the Kid Star.",
    reunified: "Verified guardian reunification · zero facial recognition.",
  };

  return (
    <article className="fs-card fs-card-park" data-testid="fs-card-park">
      <header className="fs-card-head">
        <span className="fs-card-kicker">Family Park Mode · Starlight Family Fun Center</span>
        <h3>Constellation at Theme Parks &amp; Big Venues</h3>
      </header>

      <svg className="fs-map" viewBox="0 0 400 220" role="img" aria-label={"Starlight Family Fun Center. " + status[phase]}>
        <rect x="0" y="0" width="400" height="220" rx="12" fill="var(--bg)" />
        {/* paths */}
        <path d="M20 180 C 120 150, 200 190, 380 150" stroke="var(--fs-map-road)" strokeWidth="14" fill="none" strokeLinecap="round" />
        <path d="M200 210 V 40" stroke="var(--fs-map-road)" strokeWidth="10" fill="none" />
        {/* attractions */}
        <g stroke="var(--fs-map-line)">
          <circle cx="80" cy="70" r="34" fill="var(--surface-subtle)" />
          <rect x="300" y="150" width="80" height="50" rx="8" fill="var(--surface-subtle)" />
          <rect x="20" y="140" width="70" height="34" rx="8" fill="var(--surface-subtle)" />
          <circle cx="336" cy="60" r="26" fill="var(--surface-subtle)" />
        </g>
        <text x="80" y="73" textAnchor="middle" className="fs-svg-label">Carousel</text>
        <text x="340" y="178" textAnchor="middle" className="fs-svg-label">Rapids</text>
        <text x="336" y="63" textAnchor="middle" className="fs-svg-label">Arcade</text>
        {/* crowd flow (Sky) */}
        <g stroke="var(--accent)" strokeOpacity="0.35" strokeWidth="2" fill="none">
          <path d="M40 184 C 120 160, 210 190, 360 156" strokeDasharray="3 7" />
        </g>

        {/* constellation perimeter */}
        <ellipse cx="200" cy="122" rx="78" ry="54" fill="var(--sage)" fillOpacity="0.07" stroke={wandering && phase !== "reunified" ? "var(--warm)" : "var(--sage)"} strokeWidth="2" strokeDasharray="6 5" />
        <text x="200" y="184" textAnchor="middle" className="fs-svg-mid">Constellation perimeter</text>

        {/* intercept path */}
        {phase === "intercept" || phase === "reunified" ? (
          <path d="M196 128 C 236 112, 284 76, 322 64" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="5 5" />
        ) : null}

        {/* meet here pin */}
        {meetPin ? (
          <g transform="translate(262 150)">
            <path d="M0 0 C -9 -12, -9 -24, 0 -24 C 9 -24, 9 -12, 0 0 Z" fill="var(--warm)" />
            <circle cy="-16" r="3.5" fill="var(--fs-map-road)" />
            <text x="0" y="12" textAnchor="middle" className="fs-svg-star">Meet Here</text>
          </g>
        ) : null}

        {/* parents */}
        {([[184, 112, "Parent"], [214, 106, "Parent"]] as const).map(([x, y], i) => (
          <g key={i} transform={"translate(" + x + " " + y + ")"}>
            <circle r="9" fill="var(--accent)" fillOpacity="0.16" />
            <path d="M0-6 L1.8-1.8 L6-1.8 L2.6 1.2 L3.8 6 L0 3.2 L-3.8 6 L-2.6 1.2 L-6-1.8 L-1.8-1.8 Z" fill="var(--accent)" />
          </g>
        ))}
        {/* kid */}
        <g transform={"translate(" + kid[0] + " " + kid[1] + ")"} className="fs-move">
          <circle r="10" fill={phase === "alert" || phase === "intercept" ? "var(--warm)" : "var(--sage)"} fillOpacity="0.2" />
          <path d="M0-6 L1.8-1.8 L6-1.8 L2.6 1.2 L3.8 6 L0 3.2 L-3.8 6 L-2.6 1.2 L-6-1.8 L-1.8-1.8 Z" fill={phase === "alert" || phase === "intercept" ? "var(--warm)" : "var(--sage)"} />
          <text x="0" y="21" textAnchor="middle" className="fs-svg-star">Kid</text>
        </g>
        {phase === "alert" ? (
          <g transform="translate(330 30)">
            <rect x="-52" y="-11" width="104" height="20" rx="10" fill="var(--warm)" />
            <text x="0" y="3.5" textAnchor="middle" className="fs-svg-alert">Separation alert</text>
          </g>
        ) : null}
        {phase === "reunified" ? (
          <g transform="translate(262 104)">
            <rect x="-34" y="-10" width="68" height="20" rx="10" fill="var(--sage)" />
            <text x="0" y="3.5" textAnchor="middle" className="fs-svg-alert">Reunified ✓</text>
          </g>
        ) : null}
      </svg>

      <p className={"fs-status" + (phase === "alert" || phase === "intercept" ? " is-alert" : phase === "reunified" ? " is-ok" : "")} aria-live="polite" data-testid="fs-park-status">
        {status[phase]}
      </p>

      <div className="fs-park-actions">
        <button
          type="button"
          className="fs-action"
          data-testid="fs-park-action"
          onClick={() => {
            if (phase === "together") setPhase("alert");
            else if (phase === "reunified") setPhase("together");
            else setPhase("reunified");
          }}
        >
          {phase === "together" ? "Simulate Kid Wandering" : phase === "reunified" ? "Reset Family Park Mode" : "Reunify Constellation"}
        </button>
        <button type="button" className="fs-action is-secondary" aria-pressed={meetPin} data-testid="fs-meet-here" onClick={() => setMeetPin((v) => !v)}>
          {meetPin ? "Clear Meet Here Pin" : "Meet Here"}
        </button>
      </div>

      <div className="fs-waits" aria-label="Sky live attraction wait times">
        <span className="fs-waits-kicker">Sky · Live waits</span>
        {WAITS.map((w) => (
          <span className="fs-wait" key={w.name}>
            <span>{w.name}</span>
            <i aria-hidden="true"><b style={{ width: w.level * 100 + "%" }} /></i>
            <em>{w.min}m</em>
          </span>
        ))}
      </div>
      <p className="fs-micro">One app across every venue in the Universe · No facial recognition</p>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Strip                                                               */
/* ------------------------------------------------------------------ */

export function PierceFeatureStrip() {
  const [mode, setMode] = useState<Mode>("everyday");
  return (
    <section className="fs-strip" id="pierce-features" data-mode={mode} aria-labelledby="fs-heading" data-testid="feature-strip">
      <div className="fs-head">
        <div className="fs-head-copy">
          <span className="fs-kicker">Pierce Feature Strip · Same App, Two Modes</span>
          <h2 id="fs-heading">Good every day, excellent when you need it most.</h2>
          <p>One app for normal days and emergencies. Nothing new to download or learn under stress.</p>
        </div>
        <div className="fs-switch" role="group" aria-label="Pierce mode">
          <button type="button" aria-pressed={mode === "everyday"} onClick={() => setMode("everyday")} data-testid="fs-mode-everyday">
            Everyday <small>(Pierce Pass)</small>
          </button>
          <button type="button" aria-pressed={mode === "emergency"} onClick={() => setMode("emergency")} data-testid="fs-mode-emergency">
            Emergency <small>(Pierce Thru)</small>
          </button>
        </div>
      </div>
      <p className="fs-mode-note" aria-live="polite" data-testid="fs-mode-note">
        {mode === "everyday"
          ? "Everyday mode · Pierce Pass: meetups, Constellation, wayfinding and live crowd flow."
          : "Emergency mode · Pierce Thru: the same app flips instantly to responder coordination and guided evacuation."}
      </p>
      <div className="fs-grid">
        <ResponderCard mode={mode} />
        <MeetupCard mode={mode} />
        <ConstellationCard mode={mode} />
      </div>
      <p className="fs-micro fs-foot">
        Simulated demos on fictional venues · Illustrative data · Advisory tool, not a replacement for 911 or venue emergency procedures.
      </p>
    </section>
  );
}
