"use client";

import { FormEvent, useState } from "react";
import { EMAIL } from "@/lib/copy";

export type InquiryTrack = "families" | "venues" | "responders" | "partners";

type Field = {
  name: string;
  label: string;
  type?: "text" | "email";
  required?: boolean;
  autoComplete?: string;
  placeholder?: string;
  textarea?: boolean;
};

const CONFIG: Record<
  InquiryTrack,
  { kicker: string; title: string; blurb: string; subject: string; submit: string; fields: Field[] }
> = {
  families: {
    kicker: "Families & Constellations",
    title: "Join the Waitlist",
    blurb: "Tell us where your family travels and we will follow up about early access to Pierce Pass on iOS.",
    subject: "Pierce Pass waitlist (Families)",
    submit: "Join the Waitlist",
    fields: [
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", placeholder: "you@example.com" },
      { name: "note", label: "Optional note", textarea: true, placeholder: "Trips, parks, cruises, or questions (optional)" },
    ],
  },
  venues: {
    kicker: "Venues & Operators",
    title: "Share Your Blueprint / Contact for Pricing",
    blurb: "Send your venue details and we will follow up about mapping your floor plan. Pricing is shared directly, on request.",
    subject: "Venue blueprint / pricing request",
    submit: "Send Blueprint Request",
    fields: [
      { name: "name", label: "Name", required: true, autoComplete: "name" },
      { name: "email", label: "Work Email", type: "email", required: true, autoComplete: "email", placeholder: "you@company.com" },
      { name: "note", label: "Venue Type / Note", textarea: true, placeholder: "e.g., museum, stadium, resort, cruise vessel, number of floors" },
    ],
  },
  responders: {
    kicker: "First Responders & Command",
    title: "Request a Responder Briefing",
    blurb: "Tell us about your department and we will schedule a Super Sky command briefing.",
    subject: "Responder briefing request",
    submit: "Request Briefing",
    fields: [
      { name: "name", label: "Name", required: true, autoComplete: "name" },
      { name: "email", label: "Agency Email", type: "email", required: true, autoComplete: "email", placeholder: "you@agency.gov" },
      { name: "note", label: "Department / Note", textarea: true, placeholder: "e.g., fire department, EMS, campus safety, port authority" },
    ],
  },
  partners: {
    kicker: "Safety Partners · Community Programs",
    title: "Request a Partner Conversation",
    blurb: "Tell us about the families or community events you support and we will follow up about a sponsored or gifted Pierce license.",
    subject: "Safety Partner license conversation",
    submit: "Request Partner Conversation",
    fields: [
      { name: "name", label: "Name", required: true, autoComplete: "name" },
      { name: "email", label: "Organization Email", type: "email", required: true, autoComplete: "email", placeholder: "you@organization.org" },
      { name: "note", label: "Program / Event Note", textarea: true, placeholder: "e.g., youth events, community festivals, family reunification programs" },
    ],
  },
};

export function TrackInquiry({ track }: { track: InquiryTrack }) {
  const cfg = CONFIG[track];
  const [values, setValues] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const buildBody = () =>
    [
      cfg.title,
      ...cfg.fields.map((f) => f.label.replace("Optional ", "") + ": " + (values[f.name]?.trim() || "—")),
      "",
      "Sent from the True Index Labs website.",
    ].join("\n");

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = buildBody();
    setSent(body);
    setCopied(false);
    const href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(cfg.subject) + "&body=" + encodeURIComponent(body);
    try {
      window.location.href = href;
    } catch {
      /* mail app unavailable; copy fallback below keeps the details */
    }
  };

  const copy = async () => {
    const text = "To: " + EMAIL + "\nSubject: " + cfg.subject + "\n\n" + (sent ?? buildBody());
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="as-inquiry-band" aria-labelledby={"inquiry-" + track} data-testid={"inquiry-" + track}>
      <div className="shell">
        <div className="as-inquiry-card">
          <div className="as-inquiry-copy">
            <div className="kicker">{cfg.kicker}</div>
            <h3 id={"inquiry-" + track}>{cfg.title}</h3>
            <p>{cfg.blurb}</p>
            <p className="as-inquiry-mail">
              Or email <a href={"mailto:" + EMAIL}>{EMAIL}</a>
            </p>
          </div>
          <form className="as-inquiry-form" onSubmit={onSubmit} noValidate={false}>
            {cfg.fields.map((f) => (
              <label key={f.name} className={f.textarea ? "as-inquiry-wide" : undefined}>
                <span>{f.label}</span>
                {f.textarea ? (
                  <textarea
                    name={f.name}
                    rows={3}
                    placeholder={f.placeholder}
                    value={values[f.name] ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                  />
                ) : (
                  <input
                    name={f.name}
                    type={f.type ?? "text"}
                    required={f.required}
                    autoComplete={f.autoComplete}
                    placeholder={f.placeholder}
                    value={values[f.name] ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                  />
                )}
              </label>
            ))}
            <div className="as-inquiry-actions as-inquiry-wide">
              <button type="submit" className="btn btn-primary" data-testid={"inquiry-submit-" + track}>
                {cfg.submit} →
              </button>
            </div>
            {sent ? (
              <div className="as-inquiry-confirm as-inquiry-wide" role="status" aria-live="polite" data-testid={"inquiry-confirm-" + track}>
                <strong>Your email draft is ready.</strong> Your mail app should open with your details addressed to {EMAIL}. If it did not open, copy your inquiry and send it to {EMAIL}. Nothing you typed has been lost.
                <div className="as-inquiry-actions">
                  <button type="button" className="btn" onClick={copy} data-testid={"inquiry-copy-" + track}>
                    {copied ? "Copied ✓" : "Copy Inquiry Details"}
                  </button>
                </div>
              </div>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  );
}
