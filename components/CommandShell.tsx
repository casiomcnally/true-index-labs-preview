"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LabToybox, LiveReadout } from "@/components/LabToybox";
import { DOCK_VENUES, openToybox, setCommandState, toggleTheme, useCommand } from "@/lib/commandUi";

const ICONS: Record<string, React.ReactNode> = {
  building: <><path d="M6 21V4h9v17M15 9h4v12M3 21h18" /><path d="M9 7h3M9 11h3M9 15h3" /></>,
  arena: <><ellipse cx="12" cy="9" rx="9" ry="4" /><path d="M3 9v7c0 2.2 4 4 9 4s9-1.8 9-4V9" /><ellipse cx="12" cy="9" rx="4" ry="1.5" /></>,
  hospital: <><path d="M4 21V7h16v14M2 21h20M10 21v-4h4v4" /><path d="M12 9v6M9 12h6" /></>,
  ship: <><path d="M3 15h18l-3 5H6l-3-5ZM6 15V9h12v6M9 9V5h6v4M12 5V3" /></>,
  museum: <><path d="M3 9l9-5 9 5H3ZM5 10v8M10 10v8M14 10v8M19 10v8M3 21h18M4 18h16" /></>,
  daycare: <><path d="M3 11l9-7 9 7M5 10v11h14V10" /><path d="M12 17.5s-3.5-2.2-3.5-4.3a1.8 1.8 0 0 1 3.5-.8 1.8 1.8 0 0 1 3.5.8c0 2.1-3.5 4.3-3.5 4.3Z" /></>,
};

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme } = useCommand();
  const night = theme === "night";
  return (
    <button
      type="button"
      className={"theme-toggle" + (compact ? " dock-action" : " header-pill")}
      onClick={toggleTheme}
      aria-label={night ? "Switch to Day mode" : "Switch to Night mode"}
      aria-pressed={night}
      title={night ? "Switch to Day mode" : "Switch to Night mode"}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {night ? (
          <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />
        )}
      </svg>
      <span>{night ? "Day" : "Night"}</span>
    </button>
  );
}

export function ToyboxIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="8" width="17" height="12" rx="3" />
      <path d="M3.5 12h17M12 8v12M12 8C9 8 7 6.8 7.5 5.2 8 3.5 11 4.5 12 8Zm0 0c3 0 5-1.2 4.5-2.8C16 3.5 13 4.5 12 8Z" />
    </svg>
  );
}

export function HeaderToybox() {
  const { toybox } = useCommand();
  return (
    <button type="button" className="header-pill header-toybox" onClick={() => openToybox()} aria-haspopup="dialog" aria-expanded={toybox} aria-label="Open Lab Toybox">
      <ToyboxIcon />
      <span>Lab Toybox</span>
    </button>
  );
}

function FloatingTelemetry() {
  return (
    <aside className="floating-telemetry" aria-label="Live Telemetry">
      <div className="floating-telemetry-head">
        <strong><i />Live Telemetry</strong>
        <button type="button" onClick={() => setCommandState({ telemetry: false })} aria-label="Close Live Telemetry">×</button>
      </div>
      <LiveReadout compact />
      <button type="button" className="floating-telemetry-more" onClick={() => openToybox("telemetry")}>Open Benchmark Lab →</button>
    </aside>
  );
}

export function CommandDock() {
  const cmd = useCommand();
  const path = usePathname();
  const router = useRouter();
  const [active, setActive] = useState<string>("");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (path !== "/") {
      setActive("");
      return;
    }
    const update = () => {
      let current = "";
      for (const v of DOCK_VENUES) {
        const el = document.getElementById("venue-" + v.id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.45) current = v.id;
      }
      const last = document.getElementById("venue-daycare");
      if (last && last.getBoundingClientRect().bottom < 0) current = "";
      setActive(current);
    };
    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        update();
      });
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [path]);

  const jump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const anchor = "venue-" + id;
    const el = document.getElementById(anchor);
    if (path === "/" && el) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || localStorage.getItem("til-motion") === "reduce";
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      window.history.replaceState(null, "", "#" + anchor);
    } else {
      router.push("/#" + anchor);
    }
  };

  return (
    <>
      {cmd.telemetry && <FloatingTelemetry />}
      {/* Homepage retired the floating venue dock (it collided with the track switcher);
          venue thumbnails live above the 3D canvas and lab tools sit inline in the Venues track. */}
      {!["/", "/families", "/venues", "/responders", "/partners", "/demo"].includes(path) ? (
      <nav className="command-dock" aria-label="Command dock" data-expanded={expanded}>
        <div className="dock-main">
        <div className="dock-venues">
          {DOCK_VENUES.map((v) => (
            <a
              key={v.id}
              href={"/#venue-" + v.id}
              className={"dock-venue" + (active === v.id ? " active" : "")}
              aria-current={active === v.id ? "location" : undefined}
              aria-label={v.label}
              title={v.label}
              onClick={(e) => jump(e, v.id)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[v.id]}</svg>
              <span>{v.short}</span>
            </a>
          ))}
        </div>
          <button type="button" className="dock-more" aria-expanded={expanded} aria-controls="command-dock-actions" onClick={() => setExpanded((v) => !v)}>
            {expanded ? "Close" : "Tools"}
          </button>
        </div>
        <div className="dock-divider" aria-hidden="true" />
        <div className="dock-actions" id="command-dock-actions" onClick={() => setExpanded(false)}>
          <button type="button" className="dock-action dock-toy" onClick={() => openToybox()} aria-haspopup="dialog" aria-expanded={cmd.toybox}>
            <ToyboxIcon /><span>Lab Toybox</span>
          </button>
          <button
            type="button"
            className={"dock-action" + (cmd.telemetry ? " active" : "")}
            onClick={() => setCommandState({ telemetry: !cmd.telemetry })}
            aria-pressed={cmd.telemetry}
            aria-label="Live Telemetry"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-7 4 14 3-7h4" /></svg>
            <span className="dock-long">Live Telemetry</span><span className="dock-short">Telemetry</span>
          </button>
          <ThemeToggle compact />
        </div>
      </nav>
      ) : null}
      <LabToybox />
    </>
  );
}
