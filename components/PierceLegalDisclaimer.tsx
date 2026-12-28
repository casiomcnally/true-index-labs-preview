import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import Link from "next/link";
import type { EmergencyFunction } from "@/lib/pierceEmergencyList";
import { EMERGENCY_ICONS, type EmergencyIconId } from "@/lib/emergencyCatalog";
import "@/app/pierce-suite.css";

export function PierceLegalDisclaimer({ site = false }: { site?: boolean }) {
  return (
    <CompactDisclaimer summary="Pending final Apple approval for critical alerts" title="Apple approval and advisory disclaimer" action="Full notice" className={site ? "compact-disclaimer-footer" : ""} label="Pierce Thru legal and advisory disclaimer" testId={site ? "site-pierce-disclaimer" : "emergency-pierce-disclaimer"}>
      <p><strong>Apple approval:</strong> Pierce Thru emergency functionality—including iOS Critical Alerts, Silent Mode / Do Not Disturb override, and App Store emergency-mode capabilities—is subject to and <strong>pending final Apple approval</strong>. Pending final Apple approval, the app will… deliver high-priority emergency alerts even when a device is in Silent Mode or Do Not Disturb.</p>
      <p><strong>Advisory aid:</strong> Illustrative simulated data on simulated, fictional venues. Advisory navigation and situational awareness aid only; always follow official venue staff, crew, and emergency responder instructions. Pierce never auto-dials emergency services.</p>
    </CompactDisclaimer>
  );
}

const EMERGENCY_WRITEUPS: Record<EmergencyFunction, string> = {
  fire: "Pierce Thru guides visitors and their Constellations toward available exits, updating directions as smoke spreads or corridors close. Responders and venue staff receive the affected floor, reported hazards, and the group's latest shared locations. Updates continue over the local-first mesh even when cellular and internet connections are unavailable.",
  medical: "Pierce Thru sends the patient's location and incident details to venue staff and the nearest available responder, while guiding nearby visitors away to keep the access route clear. The patient's Constellation can see where help is going and stay informed. This information is shared over the local-first mesh, including when the venue is offline.",
  missing: "Pierce Thru alerts venue staff to monitor perimeter doors and shares the child's last-known location with authorized parents and staff. Parents and responders are guided toward that location to coordinate a reunion and confirm custody. The group and staff remain connected through the local-first mesh without relying on cellular service.",
  blocked: "Pierce Thru marks the closed exit or structural hazard and gives each Constellation member directions to an alternate available stairway or exit. Responders and venue staff see which routes are closed and where the group is heading. The local-first mesh carries these updates and muster check-ins even when outside connections fail.",
  security: "Pierce Thru provides silent visual directions that help visitors and their Constellations avoid the reported threat and move toward shelter or another exit. Responders and authorized venue staff receive the reported threat location and the group's shared positions. The local-first mesh supports this coordination offline, without sounding an alert on visitors' phones.",
  shelter: "Pierce Thru guides visitors and their Constellations to designated interior shelter areas away from exterior windows and shows when to remain there. Venue staff and responders receive shelter locations and the group's check-in status. The local-first mesh keeps sharing these updates if severe weather disrupts cellular or internet service.",
};

export function EmergencyWriteup({ fn, variant }: { fn: EmergencyFunction; variant?: EmergencyIconId }) {
  return (
    <div className={"ps-writeup" + (variant ? " ps-writeup-active" : "")} data-testid="emergency-writeup" data-emergency={variant ?? fn} aria-live="polite">
      <h5>{variant ? "How Pierce Handles This · " + EMERGENCY_ICONS[variant].label : "How Pierce Handles This"}</h5>
      <p>{EMERGENCY_WRITEUPS[fn]}</p>
      <p className="ps-writeup-more">Not an exhaustive list — we're prepared for just about anything your venue faces. Tell us your specific concerns and we can prepare for those too. <Link href="/contact">Contact us →</Link></p>
    </div>
  );
}

