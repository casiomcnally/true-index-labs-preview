"use client";

import { FormEvent, useState } from "react";
import { EMAIL } from "@/lib/copy";

export function ContactForm() {
  const [intent, setIntent] = useState("new");
  const [copied, setCopied] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = [
      `Intent: ${intent === "update" ? "Update existing website or social pages" : "Build something new"}`,
      `Name: ${fd.get("name")}`,
      `Business: ${fd.get("business")}`,
      `Email: ${fd.get("email")}`,
      `Project: ${fd.get("project")}`,
      "",
      String(fd.get("message") || ""),
    ].join("\n");
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("True Index Labs inquiry")}&body=${encodeURIComponent(body)}`;
  }

  return (
    <form className="form panel panel-pad" onSubmit={onSubmit}>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend>Would you like to update your existing website or social pages, or build something new?</legend>
        <label className="toggle"><input type="radio" name="intent" checked={intent === "update"} onChange={() => setIntent("update")} /> Update existing pages</label>
        <label className="toggle"><input type="radio" name="intent" checked={intent === "new"} onChange={() => setIntent("new")} /> Build something new</label>
      </fieldset>
      {intent === "update" ? (
        <p className="muted">Access to the existing account or site will be required later. This form never asks for passwords.</p>
      ) : null}
      <label>Name<input name="name" required autoComplete="name" /></label>
      <label>Business<input name="business" autoComplete="organization" /></label>
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>
        Project type
        <select name="project" defaultValue="website">
          <option value="website">Website</option>
          <option value="pwa">Installable PWA</option>
          <option value="simulation">Interactive simulation or dashboard</option>
          <option value="partnership">Pierce or product partnership</option>
        </select>
      </label>
      <label>Message<textarea name="message" required /></label>
      <div className="controls-row">
        <button className="btn btn-primary" type="submit">Compose email</button>
        <button
          className="btn"
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(EMAIL);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy email"}
        </button>
      </div>
      <p className="muted">Opens your own mail app to {EMAIL}. No public phone number is published.</p>
    </form>
  );
}
