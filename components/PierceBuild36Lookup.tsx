"use client";

import { useEffect, useId, useState } from "react";

type Entry = {
  pierce_route: string[];
  baseline_route: string[];
  diverted_valves: string[];
  recommended_exit: string;
  lifesigns_priority_zone: string;
  p50_pierce_sec: number;
  p50_baseline_sec: number;
  p95_pierce_sec: number;
  p95_baseline_sec: number;
  hazard_avoided_pct: number;
  trials_in_bucket: number;
};
type Lookup = Record<string, Record<string, Record<string, Entry>>>;
type Zones = Record<string, Record<string, string>>;

let cache: Promise<{ lookup: Lookup; zones: Zones }> | null = null;
function load() {
  if (!cache) {
    cache = Promise.all([
      fetch("/data/pierce-build36/precomputed_venue_responses.json"),
      fetch("/data/pierce-build36/venue-zones.json"),
    ]).then(async ([a, b]) => {
      if (!a.ok || !b.ok) throw new Error("Lookup data unavailable");
      return { lookup: (await a.json()) as Lookup, zones: (await b.json()) as Zones };
    }).catch((e) => { cache = null; throw e; });
  }
  return cache;
}

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 10 });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function PierceBuild36Lookup({ venues, total, initialOpen = false }: { venues: { id: string; name: string; count: number }[]; total: number; initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const [data, setData] = useState<{ lookup: Lookup; zones: Zones } | null>(null);
  const [error, setError] = useState(false);
  const [venue, setVenue] = useState(venues[0].id);
  const [hazard, setHazard] = useState("");
  const [tier, setTier] = useState("low");
  const id = useId();

  useEffect(() => {
    if (initialOpen) load().then(setData).catch(() => setError(true));
  }, [initialOpen]);

  function start() {
    setError(false);
    load().then(setData).catch(() => setError(true));
  }
  function toggle() {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (!data) start();
  }

  const venueData = data?.lookup[venue];
  const hazards = venueData ? Object.keys(venueData) : [];
  const selectedHazard = hazard && venueData?.[hazard] ? hazard : hazards[0];
  const entry = venueData && selectedHazard ? venueData[selectedHazard]?.[tier] : undefined;
  const name = (z: string) => data?.zones[venue]?.[z] ?? z;

  return (
    <div className="b36-panel b36-lookup" data-testid="build36-lookup">
      <div className="b36-lookup-head">
        <div>
          <div className="kicker">Precomputed local lookup</div>
          <h3>Explore {fmt(total)} precomputed response scenarios.</h3>
          <p className="b36-muted">Choose a simulated venue, hazard location, and crowd level. Once loaded, each selection reads the stored result directly in your browser.</p>
        </div>
{!initialOpen && (<button type="button" className="b36-button b36-button-primary" aria-expanded={open} aria-controls={id} onClick={toggle}>
          {open ? "Close route explorer" : "Explore precomputed routes"}
        </button>)}
      </div>
      <div id={id} hidden={!open}>
        {open && !data && (
          <div className="b36-lookup-loading" role="status">
            {error ? <>The route data could not be loaded. <button type="button" className="b36-button" onClick={start}>Try again</button></> : "Loading precomputed routes…"}
          </div>
        )}
        {open && data && venueData && entry && (
          <div className="b36-lookup-body">
            <div className="b36-selects">
              <label>Simulated venue
                <select value={venue} onChange={(e) => { setVenue(e.target.value); setHazard(""); }}>
                  {venues.map((v) => <option key={v.id} value={v.id}>{v.name} ({fmt(v.count)})</option>)}
                </select>
              </label>
              <label>Hazard location
                <select value={selectedHazard} onChange={(e) => setHazard(e.target.value)}>
                  {hazards.map((h) => <option key={h} value={h}>{name(h)}</option>)}
                </select>
              </label>
              <label>Crowd level
                <select value={tier} onChange={(e) => setTier(e.target.value)}>
                  {Object.keys(venueData[selectedHazard]).map((t) => <option key={t} value={t}>{cap(t)}</option>)}
                </select>
              </label>
            </div>
            <div aria-live="polite" data-testid="build36-lookup-result">
              <dl className="b36-lookup-stats">
                <div><dt>Median clearance · Baseline → Pierce Thru</dt><dd>{fmt(entry.p50_baseline_sec)} s → {fmt(entry.p50_pierce_sec)} s</dd></div>
                <div><dt>95th percentile · Baseline → Pierce Thru</dt><dd>{fmt(entry.p95_baseline_sec)} s → {fmt(entry.p95_pierce_sec)} s</dd></div>
                <div><dt>Modeled hazard exposure reduction</dt><dd>{fmt(entry.hazard_avoided_pct)}%</dd></div>
                <div><dt>Simulated trials in this bucket</dt><dd>{fmt(entry.trials_in_bucket)}</dd></div>
              </dl>
              <div className="b36-routes">
                <div><h4>Pierce Thru route</h4><ol>{entry.pierce_route.map((z, i) => <li key={i}>{name(z)}</li>)}</ol></div>
                <div><h4>Baseline route</h4><ol>{entry.baseline_route.map((z, i) => <li key={i}>{name(z)}</li>)}</ol></div>
              </div>
              <dl className="b36-lookup-stats b36-three">
                <div><dt>Recommended exit or muster station</dt><dd>{name(entry.recommended_exit)}</dd></div>
                <div><dt>Life-signs priority zone</dt><dd>{name(entry.lifesigns_priority_zone)}</dd></div>
                <div><dt>Diverted passages</dt><dd>{entry.diverted_valves.length ? entry.diverted_valves.map(name).join(", ") : "None"}</dd></div>
              </dl>
            </div>
            <p className="b36-small">Illustrative operational simulation. Each lookup entry shows a representative starting zone for the selected hazard and crowd tier; both routes share that start. Lookup statistics aggregate all sampled starts and spreads in that bucket.</p>
          </div>
        )}
      </div>
    </div>
  );
}
