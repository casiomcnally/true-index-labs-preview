"use client";

import { FormEvent, useState } from "react";
import { EMAIL } from "@/lib/copy";
import { SHOW_PARTNERS } from "@/lib/siteConfig";

const AUDIENCE_OPTIONS = [
  { value: "families", label: "Families & Groups (Waitlist)" },
  { value: "venues", label: "Venues & Operators (Blueprint / Pricing)" },
  { value: "responders", label: "First Responders (Super Sky Briefing)" },
  ...(SHOW_PARTNERS ? [{ value: "partners", label: "Safety Partners (Nonprofit / Community License)" }] : []),
  { value: "studio", label: "True Index Studio (Website or App Build)" },
];

export function ContactForm() {
  const [audience, setAudience] = useState("venues");
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const label = AUDIENCE_OPTIONS.find((o) => o.value === audience)?.label || audience;
    const body = [
      `Audience: ${label}`,
      `Name: ${fd.get("name")}`,
      `Organization: ${fd.get("business") || "—"}`,
      `Email: ${fd.get("email")}`,
      "",
      String(fd.get("message") || ""),
    ].join("\n");
    setSent(true);
    try {
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("True Index Labs — " + label)}&body=${encodeURIComponent(body)}`;
    } catch {
      /* fallback copy button below */
    }
  }

  return (
    <form className="form panel panel-pad" onSubmit={onSubmit} data-testid="contact-form">
      <label>
        Who are you reaching out for?
        <select name="audience" value={audience} onChange={(e) => setAudience(e.target.value)} data-testid="contact-audience-select">
          {AUDIENCE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label>Name<input name="name" required autoComplete="name" /></label>
      <label>Organization or Venue (optional)<input name="business" autoComplete="organization" /></label>
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Message<textarea name="message" required rows={4} placeholder="Tell us about your venue, team, or question." /></label>
      <div className="controls-row">
        <button className="btn btn-primary" type="submit">Compose email →</button>
        <button
          className="btn"
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(EMAIL);
            setCopied(true);
          }}
        >
          {copied ? "Copied ✓" : "Copy email"}
        </button>
      </div>
      {sent ? (
        <p className="muted" role="status">Your mail app should open addressed to {EMAIL}. If not, copy {EMAIL} above.</p>
      ) : (
        <p className="muted">Opens your own mail app to {EMAIL}. Pricing is shared directly on request.</p>
      )}
    </form>
  );
}
