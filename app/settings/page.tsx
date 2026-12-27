"use client";

import { useEffect, useState } from "react";

export default function SettingsPage() {
  const [motion, setMotion] = useState(true);
  const [quality, setQuality] = useState("auto");
  useEffect(() => {
    setMotion(localStorage.getItem("til-motion") !== "reduce");
    setQuality(localStorage.getItem("til-quality") || "auto");
  }, []);
  return (
    <section className="section">
      <div className="shell panel panel-pad">
        <div className="kicker">PWA preferences</div>
        <h1 style={{ fontSize: "clamp(2.2rem, 5vw, 3.6rem)" }}>Settings</h1>
        <label className="toggle">
          <input
            type="checkbox"
            checked={motion}
            onChange={(e) => {
              setMotion(e.target.checked);
              localStorage.setItem("til-motion", e.target.checked ? "full" : "reduce");
            }}
          />
          Allow interface motion
        </label>
        <label>
          Graphics quality
          <select
            value={quality}
            onChange={(e) => {
              setQuality(e.target.value);
              localStorage.setItem("til-quality", e.target.value);
            }}
            style={{ display: "block", minHeight: 44, marginTop: 8 }}
          >
            <option value="auto">Automatic</option>
            <option value="low">Reduced graphics</option>
          </select>
        </label>
        <p className="muted">Offline cache stores the app shell and previously opened simulation packages. Contact details are not cached as private records.</p>
      </div>
    </section>
  );
}
