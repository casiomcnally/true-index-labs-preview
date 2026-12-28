"use client";

import { useState } from "react";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import "@/app/overlay-studio.css";

type HostId = "harborline" | "crestview" | "oakridge" | "clermont";
type ModuleId = "rerouting" | "constellation" | "wayfinding" | "alerts";

interface HostSpec {
  id: HostId;
  name: string;
  kind: string;
  url: string;
  headerBg: string;
  badge: string;
  card1Kicker: string;
  card1Title: string;
  card1Body: string;
  card1Chips: string[];
  card2Kicker: string;
  card2Title: string;
  card2Body: string;
  normalHeadline: string;
  normalDetail: string;
  emergencyHeadline: string;
  emergencyDetail: string;
  moduleCopy: Record<ModuleId, { normal: string; emergency: string }>;
}

const HOSTS: HostSpec[] = [
  {
    id: "harborline",
    name: "Harborline Resort & Cruise",
    kind: "Hospitality & Maritime Guest App",
    url: "app.harborline-voyages.example/deck-guide",
    headerBg: "linear-gradient(135deg, #17344d 0%, #245072 100%)",
    badge: "Deck 6 · At Sea",
    card1Kicker: "Today's Itinerary",
    card1Title: "Sunset Promenade & Coral Dining",
    card1Body: "Dinner seating opens at 6:30 PM on Deck 4 Aft. Pool deck live music starts at 4:00 PM.",
    card1Chips: ["Deck 4 Aft", "Reservation Confirmed", "Family Party · 4"],
    card2Kicker: "Guest Services",
    card2Title: "Shore Shuttle & Cabin Key",
    card2Body: "Digital stateroom pass active. Gangway boarding opens 30 minutes prior to port arrival.",
    normalHeadline: "Deck 4 Aft is a 3 min walk via Midship Stairs",
    normalDetail: "Light foot traffic on Promenade · Constellation (4 of 4) aboard.",
    emergencyHeadline: "Aft Stairwell B Blocked — Reroute to Muster Station C",
    emergencyDetail: "Use Forward Stairwell A to Deck 3 Promenade · Est. 4:15 to clear, 1:12 to reunite.",
    moduleCopy: {
      rerouting: { normal: "All 4 stairwells & muster paths clear", emergency: "Forward Stair A → Deck 3 Muster C" },
      constellation: { normal: "4 of 4 family linked · Deck 6 & 9", emergency: "Rally at Midship Arch · 1:12 ETA" },
      wayfinding: { normal: "Step-free route to Coral Dining", emergency: "Offline deck-by-deck exit arrows" },
      alerts: { normal: "Shuttle Bay 2 boarding in 15 min", emergency: "Crew muster notice · Offline sync" },
    },
  },
  {
    id: "crestview",
    name: "Crestview Arena Tickets",
    kind: "Stadium & Live-Events Mobile Web",
    url: "tickets.crestview-arena.example/pass/214",
    headerBg: "linear-gradient(135deg, #272235 0%, #45385c 100%)",
    badge: "Section 214 · Row G",
    card1Kicker: "Mobile Ticket Pass",
    card1Title: "Evening Championship · Gate North",
    card1Body: "Doors open 6:00 PM. Express concessions and restrooms directly behind Vomitory 214.",
    card1Chips: ["Seats 8–11", "Gate North", "Mobile Entry"],
    card2Kicker: "Venue Info",
    card2Title: "Parking Deck West & Ride Pickup",
    card2Body: "Prepaid West Garage pass ready. Post-event ride zone opens on South Plaza.",
    normalHeadline: "Gate North queue is 2 min · Vomitory 214 ahead",
    normalDetail: "Shortest restroom line at Section 218 · 3 friends linked in Constellation.",
    emergencyHeadline: "South Concourse Congested — Exit via North Ramp 2",
    emergencyDetail: "Balanced exit routing active offline · Meet your group at North Plaza Oak.",
    moduleCopy: {
      rerouting: { normal: "Exit capacity balanced across 8 ramps", emergency: "North Ramp 2 → Exterior Plaza" },
      constellation: { normal: "3 friends at Concourse 212", emergency: "Reunite at North Plaza Oak · 1:19" },
      wayfinding: { normal: "2 min walk to Section 214 Row G", emergency: "High-contrast offline exit turns" },
      alerts: { normal: "Halftime concession express open", emergency: "Gate North priority egress active" },
    },
  },
  {
    id: "oakridge",
    name: "Oakridge Medical Portal",
    kind: "Hospital & Campus Visitor Portal",
    url: "visit.oakridge-health.example/east-wing",
    headerBg: "linear-gradient(135deg, #16484b 0%, #246a6e 100%)",
    badge: "East Tower · Floor 3",
    card1Kicker: "Visitor Check-In",
    card1Title: "Outpatient Imaging · Suite 340",
    card1Body: "Check-in confirmed. Family waiting lounge and pharmacy located on Floor 1 Atrium.",
    card1Chips: ["East Elevators", "Suite 340", "Visitor Badge"],
    card2Kicker: "Campus Services",
    card2Title: "Parking Deck B & Discharge Pickup",
    card2Body: "Covered skybridge connects Deck B Level 2 directly to the main lobby.",
    normalHeadline: "Suite 340 is 90 sec via East Elevators (Step-Free)",
    normalDetail: "Pharmacy wait under 5 min · Family pickup contact linked.",
    emergencyHeadline: "West Wing Smoke Compartment Closed — Shift East",
    emergencyDetail: "Horizontal refuge open on Floor 3 East · Staff & visitors routed away from ER bay.",
    moduleCopy: {
      rerouting: { normal: "All clinical corridors & lifts normal", emergency: "Horizontal Refuge → East Stair 1" },
      constellation: { normal: "Family contact in Floor 1 Atrium", emergency: "Reunite at North Lawn Muster" },
      wayfinding: { normal: "ADA step-free path to Suite 340", emergency: "Clear corridor turns · Zero signal needed" },
      alerts: { normal: "Discharge pickup ready at Curb A", emergency: "Facility safety alert · Offline mesh" },
    },
  },
  {
    id: "clermont",
    name: "Clermont Local Resort & Shop",
    kind: "Small-Business Website & PWA",
    url: "clermont-resort.example/visit",
    headerBg: "linear-gradient(135deg, #5c3a21 0%, #865532 100%)",
    badge: "Open Today · 7 AM–7 PM",
    card1Kicker: "Guest & Family Portal",
    card1Title: "Drop-Off, Check-In & Direct Concierge",
    card1Body: "Reserve your visit, text our front desk directly, or view today's member specials.",
    card1Chips: ["Direct-to-Text", "Pickup Ready", "Member Perks"],
    card2Kicker: "On-Site Services",
    card2Title: "Courtyard Access & Express Pickup",
    card2Body: "Tap when you arrive in the pickup lane so our team brings everything right out.",
    normalHeadline: "Express Pickup Lane is open · Front Desk ready",
    normalDetail: "Zero-friction arrival check-in & family pickup verification active.",
    emergencyHeadline: "Severe Weather Shelter — Move to Interior Hall B",
    emergencyDetail: "Verified family pickup & custody handoff active even if cellular drops.",
    moduleCopy: {
      rerouting: { normal: "Courtyard & main entrance clear", emergency: "Interior Shelter Hall B · 0:45" },
      constellation: { normal: "2 authorized pickup adults linked", emergency: "Verified offline custody handoff" },
      wayfinding: { normal: "Direct path to Check-In & Pickup", emergency: "Calm shelter & exit guidance" },
      alerts: { normal: "Arrival notice sent to front desk", emergency: "Weather & pickup alert · Offline" },
    },
  },
];

const MODULES: { id: ModuleId; title: string; desc: string }[] = [
  { id: "rerouting", title: "Emergency Rerouting", desc: "Offline hazard-aware exit guidance" },
  { id: "constellation", title: "Constellation Meet-Up", desc: "Consent-based family & team reunion" },
  { id: "wayfinding", title: "Indoor Wayfinding", desc: "Multi-floor directions, zero map APIs" },
  { id: "alerts", title: "Normal-Day Alerts & Pickup", desc: "Flow, check-in & verified pickup" },
];

export function PierceOverlayStudio() {
  const [hostId, setHostId] = useState<HostId>("harborline");
  const [overlayOn, setOverlayOn] = useState(true);
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [modules, setModules] = useState<Record<ModuleId, boolean>>({
    rerouting: true,
    constellation: true,
    wayfinding: true,
    alerts: true,
  });

  const host = HOSTS.find((h) => h.id === hostId) ?? HOSTS[0];
  const activeModules = MODULES.filter((m) => modules[m.id]);
  const moduleCsv = activeModules.map((m) => m.id).join(",") || "rerouting";

  const embedCode = [
    '<script src="https://cdn.trueindexlabs.com/pierce-overlay.js"',
    '  data-partner="' + host.id + '"',
    '  data-modules="' + moduleCsv + '"',
    '  data-offline="true" defer></script>',
  ].join("\n");

  const toggleModule = (id: ModuleId) => {
    setModules((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(embedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="pos-grid" data-testid="pierce-overlay-studio">
      <div className="pos-controls">
        <div>
          <div className="pos-group-label">1 · Choose a host website or app</div>
          <div className="pos-host-tabs" role="group" aria-label="Host website or app">
            {HOSTS.map((h) => (
              <button
                key={h.id}
                type="button"
                className="pos-host-btn"
                aria-pressed={hostId === h.id}
                onClick={() => setHostId(h.id)}
              >
                <span className="pos-host-name">{h.name}</span>
                <span className="pos-host-kind">{h.kind}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="pos-group-label">2 · Toggle Pierce Overlay &amp; operating mode</div>
          <div className="pos-toggle-row">
            <div className="pos-switch-card">
              <div>
                <strong>Pierce Overlay</strong>
                <span>{overlayOn ? "Enabled on host app" : "Host app alone"}</span>
              </div>
              <button
                type="button"
                className={"pos-pill-toggle" + (overlayOn ? " is-on" : "")}
                aria-pressed={overlayOn}
                onClick={() => setOverlayOn((v) => !v)}
              >
                {overlayOn ? "ON" : "OFF"}
              </button>
            </div>
            <div className="pos-switch-card">
              <div>
                <strong>Scenario State</strong>
                <span>{emergencyMode ? "Active Emergency" : "Normal Day"}</span>
              </div>
              <button
                type="button"
                className={"pos-pill-toggle" + (emergencyMode ? " is-emergency" : " is-on")}
                aria-pressed={emergencyMode}
                onClick={() => {
                  setEmergencyMode((v) => !v);
                  setOverlayOn(true);
                  setSheetOpen(true);
                }}
              >
                {emergencyMode ? "Emergency" : "Normal Day"}
              </button>
            </div>
          </div>
        </div>

        <div>
          <div className="pos-group-label">3 · License only the modules you need</div>
          <div className="pos-modules-grid" role="group" aria-label="Licensed Pierce modules">
            {MODULES.map((m) => (
              <button
                key={m.id}
                type="button"
                className="pos-mod-btn"
                aria-pressed={modules[m.id]}
                onClick={() => toggleModule(m.id)}
              >
                <div>
                  <span className="pos-mod-title">{m.title}</span>
                  <span className="pos-mod-desc">{m.desc}</span>
                </div>
                <span className="pos-mod-dot" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <div className="pos-embed-box">
          <div className="pos-embed-head">
            <span>One lightweight overlay. Zero stack rebuild. Your brand stays front and center.</span>
            <button type="button" className="pos-copy-btn" onClick={copySnippet}>
              {copied ? "Copied" : "Copy snippet"}
            </button>
          </div>
          <pre className="pos-embed-code"><code>{embedCode}</code></pre>
        </div>
      </div>

      <div className="pos-stage-wrap">
        <div
          className="pos-device"
          data-host={host.id}
          data-overlay={overlayOn ? "on" : "off"}
          data-mode={emergencyMode ? "emergency" : "normal"}
        >
          <div className="pos-browser-bar">
            <div className="pos-dots" aria-hidden="true"><i /><i /><i /></div>
            <div className="pos-url">{host.url}</div>
            <span>Host Brand</span>
          </div>

          <div className="pos-host-header" style={{ background: host.headerBg }}>
            <div>
              <div className="pos-host-brand">{host.name}</div>
              <div className="pos-host-sub">{host.kind}</div>
            </div>
            <span className="pos-host-badge">{host.badge}</span>
          </div>

          <div className="pos-host-body">
            <div className="pos-host-card">
              <div className="pos-host-card-kicker">{host.card1Kicker}</div>
              <h4>{host.card1Title}</h4>
              <p>{host.card1Body}</p>
              <div className="pos-host-meta">
                {host.card1Chips.map((chip) => (
                  <span key={chip} className="pos-host-chip">{chip}</span>
                ))}
              </div>
            </div>

            <div className="pos-host-card">
              <div className="pos-host-card-kicker">{host.card2Kicker}</div>
              <h4>{host.card2Title}</h4>
              <p>{host.card2Body}</p>
            </div>
          </div>

          {overlayOn ? (
            <div className="pos-overlay-layer">
              {sheetOpen ? (
                <div
                  className={"pos-overlay-sheet" + (emergencyMode ? " is-emergency" : "")}
                  role="region"
                  aria-label="Active Pierce Overlay"
                >
                  <div className="pos-sheet-top">
                    <div className="pos-sheet-brand">
                      <span className="pos-status-dot" aria-hidden="true" />
                      <span>
                        {emergencyMode ? "Pierce Overlay · Emergency Active" : "Pierce Overlay · Ready"}
                      </span>
                    </div>
                    <span className="pos-sheet-offline">Offline · Zero Mic</span>
                  </div>

                  <div className="pos-sheet-banner">
                    <strong>{emergencyMode ? host.emergencyHeadline : host.normalHeadline}</strong>
                    <span>{emergencyMode ? host.emergencyDetail : host.normalDetail}</span>
                  </div>

                  <div className="pos-sheet-items">
                    {activeModules.map((m) => (
                      <div key={m.id} className="pos-sheet-item">
                        <div className="pos-sheet-item-label">{m.title}</div>
                        <div className="pos-sheet-item-val">
                          {emergencyMode ? host.moduleCopy[m.id].emergency : host.moduleCopy[m.id].normal}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <button
                type="button"
                className={"pos-floating-pill" + (emergencyMode ? " is-emergency" : "")}
                aria-expanded={sheetOpen}
                onClick={() => setSheetOpen((v) => !v)}
              >
                <span className="pos-status-dot" aria-hidden="true" />
                <span>
                  {sheetOpen
                    ? "Minimize Pierce Overlay"
                    : emergencyMode
                    ? "Pierce · Emergency Guidance"
                    : "Pierce · Wayfinding & Safety"}
                </span>
              </button>
            </div>
          ) : (
            <div className="pos-off-note">
              Pierce Overlay is OFF — toggle ON to see Pierce snap onto {host.name} without changing its UI.
            </div>
          )}
        </div>

        <CompactDisclaimer
          summary="Synthetic host app preview · Conceptual embed · Not a replacement for 911"
          title="Pierce Overlay Studio disclaimer"
        >
          <p>
            Harborline Resort &amp; Cruise, Crestview Arena, Oakridge Medical, and Clermont Local Resort &amp; Shop are 100% synthetic demonstration host apps. No third-party brand, company, vessel, or venue affiliation is implied.
          </p>
          <p>
            The embed snippet is an illustrative SDK integration preview for licensing discussions. Pending final Apple approval, the app will… deliver authorized emergency alerts through Silent Mode and Do Not Disturb. Pierce is designed to assist responders and operators and is not a replacement for 911 or certified emergency dispatch.
          </p>
        </CompactDisclaimer>
      </div>
    </div>
  );
}
