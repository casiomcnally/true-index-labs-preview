"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { PierceLegalDisclaimer } from "@/components/PierceLegalDisclaimer";
import { HeroSim } from "@/components/HeroSim";
import { PierceOverlayStudio } from "@/components/PierceOverlayStudio";
import { PiercePassShowcase } from "@/components/PiercePassShowcase";
import { VenueBuildsShowcase } from "@/components/VenueBuildsShowcase";
import type { StageBenchmarkData } from "@/components/VenueBenchmark";
import {
  ConstellationCard,
  MeetupCard,
  ResponderCard,
  type Mode,
} from "@/components/PierceFeatureStrip";
import { ALERT_NOTICE, DISCLAIMERS, EMAIL } from "@/lib/copy";
import { TrackInquiry } from "@/components/TrackInquiry";
import { openToybox, setCommandState, useCommand } from "@/lib/commandUi";
import "@/app/feature-strip.css";
import "@/app/audience-switcher.css";

export type TrackId = "families" | "venues" | "responders";

export function parseTrack(raw?: string | null): TrackId {
  if (raw === "families" || raw === "venues" || raw === "responders") return raw;
  return "venues";
}

type ProblemSolution = {
  problem: string;
  solution: string;
};

const TRACK_META: Record<
  TrackId,
  {
    shortLabel: string;
    badge: string;
    title: string;
    cardDesc: string;
    kicker: string;
    headline: string;
    intro: string;
    problems: ProblemSolution[];
  }
> = {
  families: {
    shortLabel: "Families",
    badge: "Constellations & Pierce Pass",
    title: "Families & Groups",
    cardDesc: "Stay together across town, theme parks, cruises, and crowded venues.",
    kicker: "Families & Groups · Constellations",
    headline: "Stay together every day—and protected if an emergency hits.",
    intro:
      "One everyday app for traveling families, across-town meetups, theme parks, and cruises, with instant emergency mode when seconds count.",
    problems: [
      {
        problem: "A child wanders when park towers are overloaded, cell service drops on a cruise ship, or a storm knocks out power.",
        solution:
          "Rock-steady Constellation perimeter alert, guided indoor/outdoor intercept, and verified guardian reunification across iOS, Android, and web over local-first peer-to-peer mesh—even when single-platform trackers, cell towers, or Wi-Fi fail (zero facial recognition).",
      },
      {
        problem: "Losing each other at the building entrance during an across-town meetup.",
        solution:
          "Seamless outdoor-to-indoor handoff down to the exact floor and room, with an auto-expiring consent timer and zero covert tracking.",
      },
      {
        problem: "No time to download or learn a separate emergency app under stress.",
        solution:
          "Instant Pierce Pass → Pierce Thru mode flip inside the exact same app your family already uses every day.",
      },
    ],
  },
  venues: {
    shortLabel: "Venues",
    badge: "3D Lab & Blueprint Overlay",
    title: "Venues & Operators",
    cardDesc: "Turn your blueprint into offline indoor wayfinding, crowd flow, and faster evacuations.",
    kicker: "Venues & Operators · Blueprint-Powered",
    headline: "Send us your blueprint. Unlock offline guest flow and faster evacuations.",
    intro:
      "Send us your floor plan or blueprint—we turn it into an offline Pierce overlay for everyday guest flow and faster evacuations, helping reduce risk and support lower insurance costs.",
    problems: [
      {
        problem: "Guests bottleneck at familiar exits or walk straight into blocked doors and smoke.",
        solution:
          "Blueprint-powered dynamic hazard and circulatory routing reroutes guests in real time and prevents stairwell and exit crushes.",
      },
      {
        problem: "Overloaded stadium/park towers, basements, parking garages, stairwells, steel-hulled ships, and costly map APIs.",
        solution:
          "Zero paid third-party map APIs and zero cloud dependence—a 100% offline overlay across iOS, Android, and web with store-and-forward mesh that stays stable when cellular networks or other systems fail.",
      },
      {
        problem: "Safety technology that sits idle in a binder until a crisis occurs.",
        solution:
          "Dual-use everyday indoor wayfinding and live crowd flow paired with documented evacuation readiness supporting lower risk and potential insurance savings.",
      },
    ],
  },
  responders: {
    shortLabel: "Responders",
    badge: "Super Sky Command",
    title: "First Responders",
    cardDesc: "See every zone, headcount, hazard, and exit route—even when cell service is down.",
    kicker: "First Responders & Command · Super Sky",
    headline: "Live multi-floor and multi-deck command—even with zero cell service.",
    intro:
      "Real-time zone headcount, buddy-ferry evacuation pairing, dynamic hazard routing, and 100% offline peer-to-peer mesh coordination.",
    problems: [
      {
        problem: "Entering a blackout, hurricane zone, basement, stairwell, or steel-hulled ship with zero cell or cloud connectivity.",
        solution:
          "Super Sky live zone headcount (accounted for, in transit, unverified, stranded) links mixed-device responders, staff, and guests across iOS, Android, and web over 100% offline peer-to-peer store-and-forward mesh with battery-pooling survival mode.",
      },
      {
        problem: "Locating stranded non-ambulatory occupants or dispatching medical gear fast.",
        solution:
          "Automated buddy-ferry evacuation pairing for non-ambulatory guests and closest-AED responder dispatch.",
      },
      {
        problem: "Split families during maritime muster or dark, unresponsive rooms.",
        solution:
          "Family-together lifeboat load rebalancing, night-muster accountability, and optional off-the-shelf venue life-signs sensor cross-check (never auto-dials 911, zero phone microphones).",
      },
    ],
  },
};

const TRACK_ORDER: TrackId[] = ["families", "venues", "responders"];

function ProblemSolutionStrip({ track }: { track: TrackId }) {
  const items = TRACK_META[track].problems;
  return (
    <section className="as-ps-band" aria-label="Problems Pierce solves" data-testid={"ps-grid-" + track}>
      <div className="shell">
        <div className="as-ps-grid">
          {items.map((item, idx) => (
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
  );
}


function VenueDrawer({
  id,
  kicker,
  title,
  summary,
  openLabel,
  closeLabel,
  children,
}: {
  id: string;
  kicker: string;
  title: string;
  summary: string;
  openLabel: string;
  closeLabel: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="as-drawer" id={id} data-open={open} data-testid={"drawer-" + id} aria-labelledby={id + "-title"}>
      <div className="shell">
        <div className="as-drawer-card">
          <div className="as-drawer-head">
            <div className="as-drawer-copy">
              <div className="kicker">{kicker}</div>
              <h2 id={id + "-title"}>{title}</h2>
              <p>{summary}</p>
            </div>
            <button
              type="button"
              className={"btn " + (open ? "" : "btn-primary")}
              aria-expanded={open}
              aria-controls={id + "-panel"}
              data-testid={"drawer-toggle-" + id}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? closeLabel : openLabel}
              <span aria-hidden="true" className="as-drawer-chevron">{open ? " ▴" : " ▾"}</span>
            </button>
          </div>
          <div id={id + "-panel"} className="as-drawer-panel" hidden={!open}>
            {open ? children : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function VenueToolsRow() {
  const cmd = useCommand();
  return (
    <div className="shell">
      <div className="as-venue-tools" data-testid="venue-tools-inline" role="group" aria-label="Venue lab tools">
        <span className="as-venue-tools-label">Lab tools</span>
        <button type="button" className="btn" onClick={() => openToybox()} aria-haspopup="dialog" aria-expanded={cmd.toybox}>
          Lab Toybox
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => setCommandState({ telemetry: !cmd.telemetry })}
          aria-pressed={cmd.telemetry}
        >
          {cmd.telemetry ? "Hide Live Telemetry" : "Live Telemetry"}
        </button>
      </div>
    </div>
  );
}

export function HomeAudienceSwitcher({
  initialTrack,
  benchmarks,
}: {
  initialTrack: TrackId;
  benchmarks: StageBenchmarkData;
}) {
  const [track, setTrack] = useState<TrackId>(initialTrack);
  const [familyMode, setFamilyMode] = useState<Mode>("everyday");
  const [responderMode, setResponderMode] = useState<Mode>("emergency");
  const panelRef = useRef<HTMLDivElement>(null);
  const selectorRef = useRef<HTMLElement>(null);
  const [miniVisible, setMiniVisible] = useState(false);

  // Reveal the compact sticky mini-switcher only after the visitor scrolls past
  // the main 3-card selector. The bar is position:fixed, so showing it never shifts layout.
  useEffect(() => {
    const band = selectorRef.current;
    if (!band) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const chrome = document.querySelector<HTMLElement>(".chrome");
      const chromeBottom = chrome ? chrome.getBoundingClientRect().bottom : 78;
      setMiniVisible(band.getBoundingClientRect().bottom <= chromeBottom + 1);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(schedule, { threshold: [0, 0.01, 1] }) : null;
    io?.observe(band);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      io?.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useEffect(() => {
    const syncChromeHeight = () => {
      const chrome = document.querySelector<HTMLElement>(".chrome");
      const h = chrome ? Math.round(chrome.getBoundingClientRect().height) : 78;
      document.documentElement.style.setProperty("--chrome-h", String(h) + "px");
    };
    syncChromeHeight();
    const chrome = document.querySelector<HTMLElement>(".chrome");
    const ro = chrome ? new ResizeObserver(syncChromeHeight) : null;
    if (chrome && ro) ro.observe(chrome);
    window.addEventListener("resize", syncChromeHeight, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", syncChromeHeight);
    };
  }, []);

  const selectTrack = useCallback((next: TrackId, shouldScroll: boolean) => {
    setTrack(next);
    const url = new URL(window.location.href);
    url.searchParams.set("for", next);
    url.hash = "";
    window.history.pushState({ track: next }, "", url.toString());

    if (shouldScroll && panelRef.current) {
      requestAnimationFrame(() => {
        const el = panelRef.current;
        if (!el) return;
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
      });
    }
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("for");
      if (q === "families" || q === "venues" || q === "responders") {
        setTrack(q);
      } else if (window.location.hash.startsWith("#venue-")) {
        setTrack("venues");
      }
    };
    syncFromUrl();
    const onPop = () => syncFromUrl();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (href.startsWith("/?for=")) {
        const next = parseTrack(new URLSearchParams(href.split("?")[1]).get("for"));
        e.preventDefault();
        selectTrack(next, true);
      } else if (href.includes("#venue-")) {
        setTrack("venues");
      }
    };
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick);
    };
  }, [selectTrack]);

  const jumpToVenues3D = useCallback(() => {
    setTrack("venues");
    const url = new URL(window.location.href);
    url.searchParams.set("for", "venues");
    url.hash = "";
    window.history.pushState({ track: "venues" }, "", url.toString());
    requestAnimationFrame(() => {
      const stage = document.getElementById("venue-builds") ?? panelRef.current;
      if (!stage) return;
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      stage.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
    });
  }, []);

  const meta = TRACK_META[track];

  return (
    <>
      <section ref={selectorRef} className="as-selector-band" aria-labelledby="as-selector-heading" data-testid="audience-selector">
        <div className="shell">
          <div className="as-selector-head">
            <div className="kicker">Choose Your Track · Flip Anytime</div>
            <h2 id="as-selector-heading">What problem can we help you solve?</h2>
          </div>
          <div className="as-selector-grid" role="tablist" aria-label="Target audience tracks">
            {TRACK_ORDER.map((id) => {
              const item = TRACK_META[id];
              const selected = track === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="track-panel"
                  data-track={id}
                  data-testid={"track-card-" + id}
                  className="as-track-card"
                  onClick={() => selectTrack(id, false)}
                >
                  <span className="as-track-badge">
                    <span className="as-track-dot" aria-hidden="true" />
                    {item.badge}
                  </span>
                  <span className="as-track-title">{item.title}</span>
                  <p className="as-track-desc">{item.cardDesc}</p>
                  <span className="as-track-cue">{selected ? "Viewing now" : "Switch track →"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div
        className={"as-sticky-bar" + (miniVisible ? " is-visible" : "")}
        data-visible={miniVisible}
        data-testid="sticky-track-bar"
        role="region"
        aria-label="Quick track switcher"
        aria-hidden={!miniVisible}
        inert={!miniVisible}
      >
        <div className="shell as-sticky-inner">
          <span className="as-sticky-label">Switch track</span>
          <div className="as-sticky-tabs" role="tablist" aria-label="Quick audience track switcher">
            {TRACK_ORDER.map((id) => {
              const selected = track === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="track-panel"
                  data-testid={"sticky-tab-" + id}
                  className="as-sticky-tab"
                  onClick={() => selectTrack(id, true)}
                >
                  {TRACK_META[id].shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div
        id="track-panel"
        ref={panelRef}
        role="tabpanel"
        className="as-track-panel"
        data-track={track}
        data-testid={"track-panel-" + track}
      >
        <section className="as-track-intro">
          <div className="shell">
            <div className="as-track-intro-box">
              <div className="as-track-intro-copy">
                <div className="kicker">{meta.kicker}</div>
                <h2>{meta.headline}</h2>
                <p>{meta.intro}</p>
              </div>
              {track === "responders" ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={jumpToVenues3D}
                  data-testid="jump-to-venues-3d"
                >
                  Switch to Venues 3D Simulation →
                </button>
              ) : null}
            </div>
          </div>
        </section>

        <ProblemSolutionStrip track={track} />

        {track === "families" ? (
          <>
            <section className="section" style={{ paddingTop: 6, paddingBottom: 18 }}>
              <div className="shell">
                <div
                  className="fs-strip"
                  data-mode={familyMode}
                  data-testid="families-feature-strip"
                  aria-label="Interactive Families and Groups demos"
                >
                  <div className="fs-head">
                    <div className="fs-head-copy">
                      <span className="fs-kicker">Same App, Two Modes · Try It Live</span>
                      <h2>Everyday Constellations + Instant Emergency Flip</h2>
                      <p>Toggle between Pierce Pass (normal day) and Pierce Thru (emergency) to see how one app protects your group.</p>
                    </div>
                    <div className="fs-switch" role="group" aria-label="Pierce mode">
                      <button
                        type="button"
                        aria-pressed={familyMode === "everyday"}
                        onClick={() => setFamilyMode("everyday")}
                        data-testid="families-mode-everyday"
                      >
                        Everyday <small>(Pierce Pass)</small>
                      </button>
                      <button
                        type="button"
                        aria-pressed={familyMode === "emergency"}
                        onClick={() => setFamilyMode("emergency")}
                        data-testid="families-mode-emergency"
                      >
                        Emergency <small>(Pierce Thru)</small>
                      </button>
                    </div>
                  </div>
                  <p className="fs-mode-note" aria-live="polite">
                    {familyMode === "everyday"
                      ? "Everyday mode · Pierce Pass: across-town meetups, Constellation perimeter alerts, indoor wayfinding, and live Sky wait times."
                      : "Emergency mode · Pierce Thru: the same app flips instantly to dynamic hazard rerouting and family-together reunification."}
                  </p>
                  <div className="fs-grid-2">
                    <MeetupCard mode={familyMode} />
                    <ConstellationCard mode={familyMode} />
                  </div>
                  <p className="fs-micro fs-foot">
                    Simulated demos on fictional venues · {ALERT_NOTICE}
                  </p>
                </div>
              </div>
            </section>

            <PiercePassShowcase variant="overview" />

            <div className="shell as-track-links">
              <button type="button" className="btn" onClick={() => selectTrack("venues", true)}>
                See 3D Venue Lab →
              </button>
            </div>
            <TrackInquiry track="families" />
          </>
        ) : null}

        {track === "venues" ? (
          <>
            <section className="til-stage-band" id="venue-builds" aria-labelledby="stage-heading">
              <div className="shell">
                <div className="til-stage-head">
                  <div className="kicker">Interactive 3D Emergency Lab · 120,000,000 Simulations</div>
                  <h2 id="stage-heading">Place a hazard. See the minutes saved.</h2>
                </div>
              </div>
              <div className="shell unified-home-stage">
                <VenueBuildsShowcase benchmarks={benchmarks} />
              </div>
              <div className="shell" style={{ marginTop: 14 }}>
                <CompactDisclaimer
                  summary="Advisory simulation · 120M Monte Carlo trials · Not a replacement for 911"
                  title="Safety and simulation disclaimer"
                >
                  <p>{DISCLAIMERS.join(" ")}</p>
                </CompactDisclaimer>
                <PierceLegalDisclaimer />
              </div>
            </section>

            <VenueToolsRow />

            <VenueDrawer
              id="museum-blueprint"
              kicker="Blueprint Onboarding · Offline Indoor Graph"
              title="How We Map Your Venue Blueprint"
              summary="Send us your floor plans or CAD drawings—we convert corridors, exits, stairs, and zones into a 100% offline Pierce map."
              openLabel="Open Blueprint Demo"
              closeLabel="Close Blueprint Demo"
            >
              <p className="lede as-drawer-lede">
                Illustrated here on our fictional Horizon Science Museum reference venue.
              </p>
              <HeroSim />
            </VenueDrawer>

            <VenueDrawer
              id="overlay-studio"
              kicker="Licensable Overlay · Zero Stack Rebuild"
              title="Live Pierce Overlay Studio"
              summary="Keep your own brand, ticket flow, and app—toggle Pierce ON and switch between a normal day and an active emergency."
              openLabel="Open Overlay Studio"
              closeLabel="Close Overlay Studio"
            >
              <PierceOverlayStudio />
            </VenueDrawer>

            <TrackInquiry track="venues" />
          </>
        ) : null}

        {track === "responders" ? (
          <>
            <section className="section" style={{ paddingTop: 6, paddingBottom: 18 }}>
              <div className="shell">
                <div
                  className="fs-strip"
                  data-mode={responderMode}
                  data-testid="responders-feature-strip"
                  aria-label="Super Sky Responder Command demo"
                >
                  <div className="fs-head">
                    <div className="fs-head-copy">
                      <span className="fs-kicker">Super Sky Command · Interactive Responder View</span>
                      <h2>Live Headcount, Buddy-Ferry Evac &amp; Maritime Muster</h2>
                      <p>Switch scenarios below to test zone clearance, non-ambulatory buddy-ferry + closest-AED dispatch, and family-together lifeboat rebalancing.</p>
                    </div>
                    <div className="fs-switch" role="group" aria-label="Responder mode">
                      <button
                        type="button"
                        aria-pressed={responderMode === "everyday"}
                        onClick={() => setResponderMode("everyday")}
                        data-testid="responders-mode-everyday"
                      >
                        Everyday <small>(Sky Flow)</small>
                      </button>
                      <button
                        type="button"
                        aria-pressed={responderMode === "emergency"}
                        onClick={() => setResponderMode("emergency")}
                        data-testid="responders-mode-emergency"
                      >
                        Emergency <small>(Super Sky)</small>
                      </button>
                    </div>
                  </div>
                  <p className="fs-mode-note" aria-live="polite">
                    {responderMode === "emergency"
                      ? "Super Sky Command active · Live zone accountability, circulatory exit balancing, and 100% offline peer-to-peer mesh."
                      : "Everyday Sky monitoring · Normal crowd density and flow visibility ready for instant one-tap emergency escalation."}
                  </p>
                  <div className="fs-grid-1">
                    <ResponderCard mode={responderMode} />
                  </div>
                  <p className="fs-micro fs-foot">
                    Human-triggered alerting · Never auto-dials 911 · {ALERT_NOTICE}
                  </p>
                </div>
              </div>
            </section>

            <div className="shell as-track-links">
              <button type="button" className="btn btn-primary" onClick={jumpToVenues3D}>
                Switch to Venues 3D Simulation →
              </button>
              <span className="as-note-line">{DISCLAIMERS[0]}</span>
            </div>
            <TrackInquiry track="responders" />
          </>
        ) : null}
      </div>
    </>
  );
}
