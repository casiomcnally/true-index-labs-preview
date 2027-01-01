import { SHOW_PARTNERS } from "@/lib/siteConfig";

export const OWNER = "True Index Labs";
export const EMAIL = "hello@trueindexlabs.com";
export const FOOTER = "© 2026 True Index Labs · Clermont, FL";

export const ALERT_NOTICE =
  "Pending final Apple approval, the app will deliver authorized emergency alerts through Silent Mode and Do Not Disturb.";

export const DISCLAIMERS = [
  "Not a replacement for 911, SOLAS-mandated maritime safety equipment, or certified emergency dispatch. No third-party affiliation or endorsement is implied.",
  "Pierce is designed to assist responders and operators. Simulation and field-test results do not predict or assure the outcome of any real incident.",
];

export const PRODUCT_RULES = [
  "Built for iOS.",
  "Commercial Pierce phones use zero microphones.",
  "Pierce uses zero paid third-party APIs.",
  "Pierce is 100% offline-capable.",
  "No covert tracking. Location sharing is visible, consent-based, and limited to authorized participants and sessions, and you choose when sharing ends.",
  "Pierce never runs facial recognition itself.",
  "Pierce never auto-dials 911.",
  "The counter-drone system is strictly passive and receive-only, with zero RF transmission.",
];

export const NAV = [
  { href: "/families", label: "Families" },
  { href: "/venues", label: "Venues" },
  { href: "/responders", label: "Responders" },
  ...(SHOW_PARTNERS ? [{ href: "/partners", label: "Safety Partners" }] : []),
  { href: "/demo", label: "3D Demo" },
  { href: "/contact", label: "Contact" },
];
