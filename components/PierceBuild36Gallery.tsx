"use client";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import "@/app/pierce-build36.css";

type Shot = { file: string; mode: string; title: string; description: string };
type Group = { id: string; name: string; description: string; shots: Shot[] };

function venueShots(files: [string, string, string], name: string, level: "deck" | "floor"): Shot[] {
  return [
    { file: files[0], mode: "2D Blueprint", title: "2D cyanotype blueprint", description: `Explore ${name} as a two-dimensional blueprint, with venue systems and navigation points organized by ${level}.` },
    { file: files[1], mode: "3D Cutaway", title: "3D extruded cutaway", description: `See the layout of ${name} in an extruded three-dimensional cutaway.` },
    { file: files[2], mode: "Emergency", title: "Emergency fire simulation", description: `Follow a simulated fire at ${name} as Pierce Thru shows an alternate route and responder information.` },
  ];
}

const museum = venueShots(["04-museum-blueprint", "05-museum-3d", "06-museum-emergency"], "Horizon Science Museum", "floor");
museum.push({ file: "07-museum-3d-emergency", mode: "3D Emergency", title: "3D emergency fire simulation", description: "View the same simulated museum fire and alternate route in the 3D cutaway." });

const GROUPS: Group[] = [
  { id: "ocean-voyager", name: "Ocean Voyager", description: "An 11-deck synthetic vessel for maritime wayfinding and group awareness.", shots: venueShots(["01-vessel-blueprint", "02-vessel-3d", "03-vessel-emergency"], "Ocean Voyager", "deck") },
  { id: "horizon-science-museum", name: "Horizon Science Museum", description: "A synthetic multi-floor museum with indoor navigation and exhibit exploration.", shots: museum },
  { id: "starlight-fun-center", name: "Starlight Family Fun Center", description: "A synthetic family venue demonstrating guardian check-ins and door-line advisories.", shots: venueShots(["08-funcenter-blueprint", "09-funcenter-3d", "10-funcenter-emergency"], "Starlight Family Fun Center", "floor") },
  { id: "harborview-district", name: "Harborview District", description: "A synthetic coastal district connecting streets, public spaces, and nearby destinations.", shots: venueShots(["11-city-blueprint", "12-city-3d", "13-city-emergency"], "Harborview District", "floor") },
  {
    id: "constellation", name: "Constellation", description: "Consent-based group coordination for families, friends, and teams.",
    shots: [
      { file: "14-constellation-live", mode: "Live Constellation", title: "Live Constellation", description: "See participating group members, their reported locations, and check-in status." },
      { file: "15-constellation-meetup", mode: "Meet-Up", title: "Scheduled meet-up", description: "Coordinate a meeting place and time, with estimated arrival times for each participant." },
      { file: "16-constellation-drop", mode: "Pin Drop", title: "Spatial pin drop", description: "Leave a location pin for another participant and share the details with consent." },
      { file: "17-constellation-football", mode: "QR Football Handoff", title: "QR football handoff", description: "Transfer accountability between participants using a QR code and an accepted handoff." },
      { file: "18-constellation-nearby", mode: "Nearby Directory", title: "Nearby directory", description: "Browse nearby restrooms, dining, landmarks, and other destinations in the demonstration venue." },
    ],
  },
];

const ARCHITECTURE = [
  { file: "01-lifesigns-crosscheck", title: "Multi-Layer Life-Signs Cross-Check", caption: "Independent observations are compared to help identify discrepancies and flag areas for responder verification." },
  { file: "02-circulatory-find-anticipate", title: "Circulatory Find & Anticipate", caption: "One venue network helps locate people and anticipate congestion so movement can be redirected before bottlenecks form." },
  { file: "03-normal-to-emergency-lifecycle", title: "Normal-to-Emergency Lifecycle", caption: "The same venue map and consent-based group carry forward when Pierce Pass normal operations switch to Pierce Thru emergency mode." },
];

type Visual = { src: string; full: string; width: number; height: number; title: string; caption: string };

export function SimulatedDataNotice() {
  return (
    <CompactDisclaimer summary="Simulated data on simulated venues" title="Simulated data on simulated buildings and vessels" label="Simulated data disclaimer" testId="simulated-data-disclaimer">
      <p><strong>Simulated data on simulated buildings and vessels.</strong>{" "}
      The interactive 3D venues, architectural models, app screenshots, and Monte Carlo figures represent simulated data on simulated buildings and vessels for demonstration and engineering evaluation only. They are not live building feeds or guaranteed emergency outcomes. Always follow official instructions from venue staff, vessel crew, and emergency responders. No third-party affiliation or endorsement is implied.</p>
    </CompactDisclaimer>
  );
}

function Lightbox({ items, index, onIndex, onClose }: { items: Visual[]; index: number | null; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(false);
  const titleId = useId();
  const open = index !== null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      const previous = document.activeElement as HTMLElement | null;
      const root = document.documentElement;
      const oldOverflow = root.style.overflow;
      const oldGutter = root.style.scrollbarGutter;
      root.style.scrollbarGutter = "stable";
      root.style.overflow = "hidden";
      d.showModal();
      return () => {
        if (d.open) d.close();
        root.style.overflow = oldOverflow;
        root.style.scrollbarGutter = oldGutter;
        previous?.focus({ preventScroll: true });
      };
    }
  }, [open]);

  useEffect(() => { setZoom(false); }, [index]);

  const item = index !== null ? items[index] : null;
  const move = (delta: number) => {
    if (index !== null) onIndex((index + delta + items.length) % items.length);
  };

  return (
    <dialog
      ref={ref}
      className="b36-lightbox"
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
      }}
    >
      {item && index !== null && (
        <div className="b36-lightbox-inner">
          <div className="b36-lightbox-head">
            <div id={titleId} className="b36-lightbox-title">{item.title}</div>
            <button type="button" className="b36-dark-btn" onClick={() => setZoom((z) => !z)} aria-pressed={zoom}>{zoom ? "Fit to screen" : "Zoom in"}</button>
            <button type="button" className="b36-dark-btn" onClick={onClose} autoFocus aria-label="Close enlarged image">Close</button>
          </div>
          <div className={"b36-lightbox-stage" + (zoom ? " is-zoomed" : "") + (item.width > item.height ? " is-wide" : "")}>
            <img src={item.full} alt={item.title} width={item.width} height={item.height} />
          </div>
          <div className="b36-lightbox-foot">
            <button type="button" className="b36-dark-btn" onClick={() => move(-1)} aria-label="Previous image">← Previous</button>
            <p>{index + 1} / {items.length} · Illustrative operational simulation</p>
            <button type="button" className="b36-dark-btn" onClick={() => move(1)} aria-label="Next image">Next →</button>
          </div>
        </div>
      )}
    </dialog>
  );
}

function tabKeys(e: KeyboardEvent<HTMLButtonElement>, i: number, count: number, select: (i: number) => void) {
  let next = -1;
  if (e.key === "ArrowRight") next = (i + 1) % count;
  else if (e.key === "ArrowLeft") next = (i - 1 + count) % count;
  else if (e.key === "Home") next = 0;
  else if (e.key === "End") next = count - 1;
  if (next < 0) return;
  e.preventDefault();
  select(next);
  const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  tabs?.[next]?.focus({ preventScroll: true });
}

export function PierceBuild36Gallery({ variant = "overview" }: { variant?: "overview" | "full" }) {
  const [groupIdx, setGroupIdx] = useState(0);
  const [shotIdx, setShotIdx] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const uid = useId();
  const group = GROUPS[groupIdx];
  const shot = group.shots[shotIdx] ?? group.shots[0];
  const items: Visual[] = group.shots.map((s) => ({
    src: `/images/pierce-pass-build36/${s.file}-preview.webp`,
    full: `/images/pierce-pass-build36/${s.file}.webp`,
    width: 1206, height: 2622,
    title: `${group.name} — ${s.title}`,
    caption: s.description,
  }));
  const current = items[shotIdx] ?? items[0];

  function selectGroup(i: number) {
    const previousMode = group.shots[shotIdx]?.mode;
    const match = GROUPS[i].shots.findIndex((s) => s.mode === previousMode);
    setGroupIdx(i);
    setShotIdx(match >= 0 ? match : 0);
  }

  return (
    <div className="b36-gallery-wrap" data-testid="build36-gallery">
      <div className="b36-panel">
        <div className="b36-tabs b36-venue-tabs" role="tablist" aria-label="Pierce Pass screenshots by venue">
          {GROUPS.map((g, i) => (
            <button key={g.id} type="button" role="tab" id={`${uid}-tab-${g.id}`} aria-controls={`${uid}-panel`}
              aria-selected={groupIdx === i} tabIndex={groupIdx === i ? 0 : -1}
              onClick={() => selectGroup(i)} onKeyDown={(e) => tabKeys(e, i, GROUPS.length, selectGroup)}>
              {g.name}
            </button>
          ))}
        </div>
        <div className="b36-gallery" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${group.id}`}>
          <figure className="b36-phone-figure">
            <button type="button" className="b36-phone" onClick={() => setLightbox(shotIdx)} aria-label={`Enlarge ${current.title}`}>
              <img src={current.src} srcSet={`${current.src} 603w, ${current.full} 1206w`} sizes="(max-width: 720px) 280px, 340px"
                width={1206} height={2622} loading="lazy" decoding="async" alt={current.title} data-testid="build36-screenshot" />
            </button>
            <figcaption>Screenshot from an earlier demo build · Select the image to enlarge</figcaption>
          </figure>
          <div className="b36-gallery-copy">
            <div className="b36-meta">Illustrative operational simulation · Earlier Pierce Pass demo build</div>
            <h3>{group.name}</h3>
            <p className="b36-muted">{group.description}</p>
            <div className="b36-modes" role="group" aria-label={`${group.name} views`}>
              {group.shots.map((s, i) => (
                <button key={s.file} type="button" aria-pressed={i === shotIdx} onClick={() => setShotIdx(i)}>
                  <span className="b36-mode-num">{String(i + 1).padStart(2, "0")}</span>
                  <span>{s.mode}</span>
                  <span aria-hidden="true" className="b36-arrow">↗</span>
                </button>
              ))}
            </div>
            <div className="b36-shot-caption" aria-live="polite">
              <strong>{shot.title}</strong>
              <p>{shot.description}</p>
            </div>
            <div className="b36-actions">
              <button type="button" className="b36-button" onClick={() => setLightbox(shotIdx)}>Enlarge screenshot</button>
              {variant === "overview" ? (
                <Link className="b36-button" href="/products#pierce-pass">Explore full Pierce Pass showcase →</Link>
              ) : (
                <Link className="b36-button" href="/pierce">Pierce platform overview</Link>
              )}
            </div>
          </div>
        </div>
      </div>
      <SimulatedDataNotice />
      <Lightbox items={items} index={lightbox} onIndex={(i) => { setLightbox(i); setShotIdx(i); }} onClose={() => setLightbox(null)} />
    </div>
  );
}

export function PierceBuild36Architecture() {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const uid = useId();
  const items: Visual[] = ARCHITECTURE.map((a) => ({
    src: `/images/pierce-architecture/${a.file}-preview.webp`,
    full: `/images/pierce-architecture/${a.file}.webp`,
    width: 2400, height: 1350, title: a.title, caption: a.caption,
  }));
  const current = items[active];
  return (
    <section className="section b36-section" id="pierce-architecture" aria-labelledby={`${uid}-heading`}>
      <div className="shell">
        <div className="section-head">
          <div className="kicker">Pierce architecture · How it works</div>
          <h2 id={`${uid}-heading`}>One venue. From everyday movement to emergency response.</h2>
          <p className="lede">Three views of how Pierce is designed to assist responders and operators.</p>
        </div>
        <div className="b36-panel b36-architecture">
          <div className="b36-tabs b36-arch-tabs" role="tablist" aria-label="Pierce architecture diagrams">
            {ARCHITECTURE.map((a, i) => (
              <button key={a.file} type="button" role="tab" id={`${uid}-arch-${i}`} aria-controls={`${uid}-arch-panel`}
                aria-selected={active === i} tabIndex={active === i ? 0 : -1}
                onClick={() => setActive(i)} onKeyDown={(e) => tabKeys(e, i, ARCHITECTURE.length, setActive)}>
                <span className="b36-mode-num">0{i + 1}</span>{a.title}
              </button>
            ))}
          </div>
          <figure className="b36-arch-figure" role="tabpanel" id={`${uid}-arch-panel`} aria-labelledby={`${uid}-arch-${active}`}>
            <button type="button" className="b36-arch-image" onClick={() => setLightbox(active)} aria-label={`Enlarge ${current.title}`}>
              <img src={current.src} srcSet={`${current.src} 1600w, ${current.full} 2400w`} sizes="(max-width: 1320px) 100vw, 1320px"
                width={2400} height={1350} loading="lazy" decoding="async" alt={current.title} data-testid="build36-architecture" />
            </button>
            <figcaption>
              <div><strong>{current.title}</strong><p>{current.caption}</p></div>
              <button type="button" className="b36-button" onClick={() => setLightbox(active)}>Enlarge diagram</button>
            </figcaption>
          </figure>
        </div>
        <SimulatedDataNotice />
      </div>
      <Lightbox items={items} index={lightbox} onIndex={(i) => { setLightbox(i); setActive(i); }} onClose={() => setLightbox(null)} />
    </section>
  );
}
