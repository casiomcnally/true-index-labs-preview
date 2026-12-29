"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { EMAIL } from "@/lib/copy";

export function PricingEstimator() {
  return (
    <div className="panel panel-pad" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 18 }}>
      <div>
        <div className="kicker">Custom Licensing &amp; Venue Deployment</div>
        <h3>Tailored for your venue, website, or app.</h3>
        <p className="muted" style={{ marginTop: 8, lineHeight: 1.55 }}>
          Every venue, fleet, and client build is scoped to your footprint, integration needs, and rollout timeline. Reach out directly for a custom licensing or studio quote.
        </p>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        <Link
          className="btn btn-cobalt"
          href="/contact"
          data-testid="contact-for-pricing-btn"
          style={{
            padding: "16px 28px",
            fontSize: "1.05rem",
            fontWeight: 700,
            borderRadius: "999px",
            minHeight: 54,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          Contact for Pricing →
        </Link>
        <a
          href={`mailto:${EMAIL}?subject=Pricing%20%26%20Licensing%20Inquiry`}
          className="muted"
          style={{ fontSize: 14, textDecoration: "underline", fontWeight: 600 }}
        >
          {EMAIL}
        </a>
      </div>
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
    QRCode.toDataURL(url, { margin: 4, width: 280, color: { dark: "#1c222c", light: "#f9f6f0" } }).then(setSrc).catch(() => undefined);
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
