"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    setup: 500,
    monthly: 149,
    zeroDown: 179,
    items: ["Mobile-first installable app and website refresh", "Hours, menu, or catalog", "Inquiries", "QR business card", "App banner", "Email and social kit"],
  },
  {
    id: "growth",
    name: "Growth",
    setup: 1000,
    monthly: 299,
    zeroDown: 349,
    items: ["Everything in Starter", "Back office", "Weekly Flyer Studio", "Channel Sync", "QR Tracker", "Smart Inquiry Reply", "Full touchpoint kit", "Monthly content updates"],
  },
  {
    id: "venue",
    name: "Destination / Venue Pro",
    setup: 1500,
    monthly: 449,
    zeroDown: 499,
    items: ["Everything in Growth", "Interactive venue map", "Multi-location support", "Priority updates", "Quarterly strategy review"],
  },
];

export function PricingEstimator() {
  const [planId, setPlanId] = useState("growth");
  const [zeroDown, setZeroDown] = useState(false);
  const plan = PLANS.find((p) => p.id === planId)!;
  const firstYear = zeroDown ? plan.zeroDown * 12 : plan.setup + plan.monthly * 12;
  return (
    <div className="panel panel-pad">
      <div className="kicker">Proposed subscription plans · pending owner confirmation</div>
      <h3>First-year cost calculator</h3>
      <p className="muted">These figures come from the saved December 20, 2026 plan and have not been quoted as public prices. The client owns their content and domain. Social media management is a custom quote.</p>
      <div className="pricing-toggle">
        {PLANS.map((p) => (
          <button key={p.id} className="btn" type="button" onClick={() => setPlanId(p.id)} aria-pressed={planId === p.id}>
            {p.name}
          </button>
        ))}
      </div>
      <div className="pricing-toggle" style={{ marginTop: 10 }}>
        <button className="btn" type="button" onClick={() => setZeroDown(false)} aria-pressed={!zeroDown}>Setup + monthly</button>
        <button className="btn" type="button" onClick={() => setZeroDown(true)} aria-pressed={zeroDown}>$0 down, 12-month commitment</button>
      </div>
      <div className="telemetry-strip" style={{ marginTop: 16 }}>
        <div className="stat"><div className="label">Setup</div><div className="value">{zeroDown ? "$0" : `$${plan.setup}`}</div></div>
        <div className="stat"><div className="label">Monthly</div><div className="value">${zeroDown ? plan.zeroDown : plan.monthly}</div></div>
        <div className="stat"><div className="label">First-year total</div><div className="value">${firstYear.toLocaleString("en-US")}</div></div>
        <div className="stat"><div className="label">Estimate basis</div><div className="value" style={{ fontSize: "1rem" }}>Visitor-selected plan</div></div>
      </div>
      <ul className="muted">{plan.items.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  );
}

export function QrKit() {
  const [kind, setKind] = useState("card");
  const [src, setSrc] = useState("");
  const url = useMemo(() => {
    if (typeof window === "undefined") return "/install?src=card";
    return `${window.location.origin}/install?src=${kind}`;
  }, [kind]);

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 4, width: 280, color: { dark: "#060911", light: "#ffffff" } }).then(setSrc).catch(() => undefined);
  }, [url]);

  return (
    <div className="panel panel-pad">
      <div className="kicker">Zero-additional-expense QR kit</div>
      <h3>Use the cards, receipts, and profiles you already have.</h3>
      <p className="muted">No additional ad spend. Optional printing replaces printing the business already does. Each preview uses its own source tag.</p>
      <div className="pricing-toggle">
        {[
          ["card", "Business card"],
          ["table-tent", "Table tent"],
          ["receipt", "Receipt"],
          ["email-sig", "Email signature"],
          ["flyer", "Flyer"],
        ].map(([id, label]) => (
          <button key={id} className="btn" type="button" onClick={() => setKind(id)}>{label}</button>
        ))}
      </div>
      <div style={{ display: "grid", gap: 16, marginTop: 16, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <div className="qr-card">
          <div>
            <strong>TRUE INDEX LABS</strong>
            <div>Clermont, Florida</div>
            <div className="mono">src={kind}</div>
          </div>
        </div>
        <div className="qr-card">
          {src ? <img src={src} alt={`QR code for install page, source ${kind}`} width={180} height={180} /> : <span>Preparing QR…</span>}
        </div>
      </div>
    </div>
  );
}
