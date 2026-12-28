"use client";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { EmergencyWriteup, PierceLegalDisclaimer } from "@/components/PierceLegalDisclaimer";
import { EMERGENCY_FUNCTIONS, type EmergencyFunction } from "@/lib/pierceEmergencyList";
import type { EmergencyIconId } from "@/lib/emergencyCatalog";

export { GroupSelector, GroupTimeline } from "@/components/GroupPanel";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { StableText } from "@/components/StableText";
import { SimCanvas } from "@/components/SimCanvas";
import { useSimClock } from "@/components/useSimClock";
import { ALERT_NOTICE, DISCLAIMERS, PRODUCT_RULES } from "@/lib/copy";
import { loadSim } from "@/lib/load";
import { formatMetric, sampleScenario } from "@/lib/playback";
import type { Metric, SimFile } from "@/lib/types";

type Tab = "venues" | "maritime" | "fec" | "cuas";

const TABS: { id: Tab; label: string }[] = [
  { id: "venues", label: "Commercial Venues" },
  { id: "maritime", label: "Maritime & Cruise" },
  { id: "fec", label: "FECs & Youth Custody" },
  { id: "cuas", label: "Passive C-UAS" },
];

function MetricCard({ metric }: { metric: Metric }) {
  return (
    <div className="stat">
      <div className="label">{metric.label}</div>
      <div className="value">{formatMetric(metric.value, metric.unit)}</div>
    </div>
  );
}

export function PierceLab({ compact = false, initialTab = "venues", initialVenue = null }: { compact?: boolean; initialTab?: Tab; initialVenue?: SimFile | null }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [venue, setVenue] = useState<SimFile | null>(initialVenue);
  const [maritime, setMaritime] = useState<SimFile | null>(null);
  const [fec, setFec] = useState<SimFile | null>(null);
  const [cuas, setCuas] = useState<SimFile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (compact && initialVenue) return;
    Promise.all([
      loadSim("venue-cep-evac.json"),
      loadSim("maritime-cruise-trial.json"),
      loadSim("fec-custody.json"),
      loadSim("cuas-passive-cep.json"),
    ])
      .then(([v, m, f, c]) => {
        setVenue(v);
        setMaritime(m);
        setFec(f);
        setCuas(c);
      })
      .catch(() => setError("Simulation data is unavailable. Retry after reconnecting."));
  }, [compact, initialVenue]);

  if (error) return <div className="panel panel-pad">{error}</div>;
  if (!venue || (!(compact && initialVenue) && (!maritime || !fec || !cuas))) {
    return <div className="panel panel-pad muted">Loading sourced simulation packages…</div>;
  }

  return (
    <div>
      {!compact ? (
        <div className="tabs" role="tablist" aria-label="Pierce simulation labs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className="tab"
              role="tab"
              aria-selected={tab === t.id}
              type="button"
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      ) : null}
      <div style={{ height: 14 }} />
      <LabEmergencyGuide />
      {tab === "venues" ? <VenueLab data={venue} compact={compact} /> : null}
      {tab === "maritime" && maritime ? <MaritimeLab data={maritime} /> : null}
      {tab === "fec" && fec ? <FecLab data={fec} /> : null}
      {tab === "cuas" && cuas ? <CuasLab data={cuas} /> : null}
    </div>
  );
}

function PlaybackBar({
  duration,
  time,
  setTime,
  playing,
  setPlaying,
}: {
  duration: number;
  time: number;
  setTime: (n: number) => void;
  playing: boolean;
  setPlaying: (v: boolean) => void;
}) {
  return (
    <div className="sim-hud">
      <button className="btn" type="button" onClick={() => setPlaying(!playing)}>
        {playing ? "Pause" : "Play"}
      </button>
      <button className="btn" type="button" onClick={() => setTime(0)}>
        Reset
      </button>
      <label className="muted" style={{ flex: 1, minWidth: 180 }}>
        Timeline
        <input
          className="range"
          type="range"
          min={0}
          max={duration}
          step={0.05}
          value={time}
          onChange={(e) => {
            setPlaying(false);
            setTime(Number(e.target.value));
          }}
        />
      </label>
      <span className="mono">{time.toFixed(1)}s</span>
    </div>
  );
}

function LabEmergencyGuide() {
  const [selected, setSelected] = useState<EmergencyFunction>("fire");
  const [variant, setVariant] = useState<EmergencyIconId | undefined>(undefined);
  const id = useId();
  useEffect(() => {
    const sync = (e: Event) => {
      const detail = (e as CustomEvent<{ fn: EmergencyFunction; kind: EmergencyIconId }>).detail;
      if (!detail) return;
      setSelected(detail.fn);
      setVariant(detail.kind);
    };
    window.addEventListener("true-index-emergency-sync", sync);
    return () => window.removeEventListener("true-index-emergency-sync", sync);
  }, []);
  return (
    <section className="ps-controls ps-lab-emergency" aria-label="Pierce Thru emergency guide">
      <div className="ps-fields">
        <label className="ps-field" htmlFor={id}>
          <span><strong>Pierce Thru · Emergency</strong></span>
          <select id={id} value={selected} onChange={(e) => { setSelected(e.target.value as EmergencyFunction); setVariant(undefined); }}>
            {EMERGENCY_FUNCTIONS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </label>
      </div>
      <EmergencyWriteup fn={selected} variant={variant} />
      <PierceLegalDisclaimer />
    </section>
  );
}

function VenueLab({ data, compact }: { data: SimFile; compact: boolean }) {
  const scenario = data.scenario;
  const clockRoot = useRef<HTMLDivElement>(null);
  const clock = useSimClock(scenario.playback.duration_s, scenario.playback.loop, clockRoot);
  const [showCep, setShowCep] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showHazards, setShowHazards] = useState(true);
  const [baseline, setBaseline] = useState(false);
  const [commandView, setCommandView] = useState(false);
  const [constellation, setConstellation] = useState(false);
  const [venueKey, setVenueKey] = useState("six_venue_aggregate");
  const sample = sampleScenario(scenario, clock.time);
  const flagship = data.benchmarks!.flagship;
  const multi = data.benchmarks!.multi_venue;
  const selected = multi.venues[venueKey].configurations[multi.default_configuration];

  return (
    <div className="lab-grid bp-lab-grid" ref={clockRoot}>
      <div className="panel">
        <div className="panel-pad" style={{ paddingBottom: 0 }}>
          <span className="badge badge-amber">{scenario.display_label}</span>
          <h3 style={{ marginTop: 10 }}>{scenario.title}</h3>
          <p className="muted">{scenario.description}</p>
        </div>
        <SimCanvas
          scenario={scenario}
          mode="venue"
          time={clock.time}
          showCep={showCep}
          showRoutes={showRoutes}
          onRoutesChange={setShowRoutes}
          showHazards={showHazards}
          baseline={baseline}
          commandView={commandView}
          constellation={constellation}
        />
        <PlaybackBar duration={scenario.playback.duration_s} {...clock} />
        <div className="group-lab-link">
          <a href="/#venue-building">Choose your location and up to 9 family or friends in the 3D venue simulation →</a>
        </div>
        <div className="sim-hud">
          <label className="toggle"><input type="checkbox" checked={showHazards} onChange={(e) => setShowHazards(e.target.checked)} /> Hazard zones</label>
          <label className="toggle"><input type="checkbox" checked={showCep} onChange={(e) => setShowCep(e.target.checked)} /> Location uncertainty</label>
          <label className="toggle"><input type="checkbox" checked={showRoutes} onChange={(e) => setShowRoutes(e.target.checked)} /> Active routes</label>
          <label className="toggle"><input type="checkbox" checked={baseline} onChange={(e) => setBaseline(e.target.checked)} /> Static baseline route</label>
          <label className="toggle"><input type="checkbox" checked={constellation} onChange={(e) => setConstellation(e.target.checked)} /> Constellation reunification</label>
          <label className="toggle"><input type="checkbox" checked={commandView} onChange={(e) => setCommandView(e.target.checked)} /> Super Sky command view</label>
        </div>
      </div>
      <aside className="panel panel-pad">
        <div className="kicker">Live incident</div>
        <h3><StableText alternatives={scenario.keyframes.map((k) => k.title)}>{sample.discrete.title}</StableText></h3>
        <p className="muted"><StableText alternatives={scenario.keyframes.map((k) => k.caption)}>{sample.discrete.caption}</StableText></p>
        <p className="mono"><StableText alternatives={scenario.keyframes.map((k) => "Internet: " + (k.internet ?? ""))}>{"Internet: " + sample.discrete.internet}</StableText></p>
        {commandView ? (
          <CompactDisclaimer summary="Super Sky responder command view concept" title="Responder command view">
            <p>Super Sky responder command view concept: operators see group status, open routes, and remaining uncertainty. Designed to assist responders and operators.</p>
          </CompactDisclaimer>
        ) : null}
        {constellation ? (
          <p className="muted">Constellation concept: family and group reunification keeps authorized participants visible to one another during egress.</p>
        ) : null}
        {!compact ? (
          <>
            <h3 style={{ marginTop: 18 }}>10,000-incident museum benchmark</h3>
            <p className="muted">{flagship.display_label}. The attached package reports summary clearance statistics, not a per-run histogram.</p>
            <div className="telemetry-strip" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <MetricCard metric={flagship.scenarios.overall.metrics.pierce_clear_mean_min} />
              <MetricCard metric={flagship.scenarios.overall.metrics.baseline_clear_mean_min} />
              <MetricCard metric={flagship.scenarios.overall.metrics.pierce_clear_p90_min} />
              <MetricCard metric={flagship.scenarios.overall.metrics.baseline_clear_p90_min} />
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Set</th><th>Runs</th><th>Pierce mean</th><th>Baseline mean</th><th>Mean saved</th></tr>
                </thead>
                <tbody>
                  {(["overall", "fire", "security_incident"] as const).map((k) => {
                    const s = flagship.scenarios[k];
                    return (
                      <tr key={k}>
                        <td>{s.label}</td>
                        <td className="mono">{formatMetric(s.metrics.n_runs.value, s.metrics.n_runs.unit)}</td>
                        <td className="mono">{formatMetric(s.metrics.pierce_clear_mean_min.value, "minutes")}</td>
                        <td className="mono">{formatMetric(s.metrics.baseline_clear_mean_min.value, "minutes")}</td>
                        <td className="mono">{formatMetric(s.metrics.mean_time_saved_min.value, "minutes")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <h3 style={{ marginTop: 18 }}>60,000,000-scenario six-venue CEP</h3>
            <p className="muted">{multi.display_label}. Default configuration {multi.default_configuration}.</p>
            <label className="muted">
              Venue type
              <select value={venueKey} onChange={(e) => setVenueKey(e.target.value)} style={{ display: "block", width: "100%", minHeight: 44, marginTop: 6 }}>
                {Object.entries(multi.venues).map(([id, v]) => (
                  <option key={id} value={id}>{v.label}</option>
                ))}
              </select>
            </label>
            <div className="telemetry-strip" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 12 }}>
              <MetricCard metric={selected.cep_mean_m} />
              <MetricCard metric={selected.cep_p95_m} />
            </div>
            <ul className="muted">
              {flagship.metadata.limitations.map((l) => <li key={l}>{l}</li>)}
              {multi.metadata.limitations.map((l) => <li key={l}>{l}</li>)}
            </ul>
          </>
        ) : (
          <div className="telemetry-strip" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <MetricCard metric={flagship.scenarios.overall.metrics.pierce_clear_mean_min} />
            <MetricCard metric={multi.venues.six_venue_aggregate.configurations.v5.cep_mean_m} />
          </div>
        )}
        <DisclaimerBlock extra={data.disclaimers} />
      </aside>
    </div>
  );
}

function MaritimeLab({ data }: { data: SimFile }) {
  const scenario = data.scenario;
  const clockRoot = useRef<HTMLDivElement>(null);
  const clock = useSimClock(scenario.playback.duration_s, scenario.playback.loop, clockRoot);
  const [deck, setDeck] = useState<"all" | 1 | 2 | 3>("all");
  const [showCapacity, setShowCapacity] = useState(true);
  const [group, setGroup] = useState(data.field_data!.groups[data.field_data!.groups.length - 1].id);
  const sample = sampleScenario(scenario, clock.time);
  const field = data.field_data!;
  const active = field.groups.find((g) => g.id === group)!;
  const replay = field.groups.find((g) => g.id === "dec24")!;

  return (
    <div className="lab-grid" ref={clockRoot}>
      <div className="panel">
        <div className="panel-pad" style={{ paddingBottom: 0 }}>
          <span className="badge badge-amber">{scenario.display_label}</span>
          <h3 style={{ marginTop: 10 }}>{scenario.title}</h3>
          <p className="muted">{scenario.description}</p>
        </div>
        <SimCanvas
          scenario={scenario}
          mode="maritime"
          time={clock.time}
          showCep
          showRoutes
          showHazards
          deck={deck}
          showCapacity={showCapacity}
        />
        <PlaybackBar duration={scenario.playback.duration_s} {...clock} />
        <div className="sim-hud">
          <label className="muted">
            Deck
            <select value={String(deck)} onChange={(e) => setDeck(e.target.value === "all" ? "all" : (Number(e.target.value) as 1 | 2 | 3))} style={{ marginLeft: 8, minHeight: 44 }}>
              <option value="all">All decks</option>
              <option value="1">Deck 1</option>
              <option value="2">Deck 2</option>
              <option value="3">Deck 3</option>
            </select>
          </label>
          <label className="toggle"><input type="checkbox" checked={showCapacity} onChange={(e) => setShowCapacity(e.target.checked)} /> Lifeboat capacity</label>
        </div>
      </div>
      <aside className="panel panel-pad">
        <div className="kicker">Muster playback</div>
        <h3><StableText alternatives={scenario.keyframes.map((k) => k.title)}>{sample.discrete.title}</StableText></h3>
        <p className="muted"><StableText alternatives={scenario.keyframes.map((k) => k.caption)}>{sample.discrete.caption}</StableText></p>
        {showCapacity && sample.discrete.lifeboats ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Lifeboat</th><th>Status</th><th>Assigned</th><th>Capacity</th></tr></thead>
              <tbody>
                {sample.discrete.lifeboats.map((b) => (
                  <tr key={b.id}>
                    <td>{b.id.replace("boat_", "Lifeboat ").toUpperCase()}</td>
                    <td>{b.available ? "Available" : "Closed"}</td>
                    <td className="mono">{b.assigned}</td>
                    <td className="mono">{b.capacity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <h3 style={{ marginTop: 18 }}>{field.title}</h3>
        <span className="badge badge-cyan">{field.display_label}</span>
        <p className="muted">Offline replay tuned on the same data. In-sample results, not an independent validation.</p>
        <div className="telemetry-strip" style={{ gridTemplateColumns: "1fr 1fr" }}>
          {replay.metrics.filter((m) => m.label.includes("deck accuracy")).map((m) => (
            <MetricCard key={m.label} metric={m} />
          ))}
        </div>
        <label className="muted">
          Field-trial batch
          <select value={group} onChange={(e) => setGroup(e.target.value)} style={{ display: "block", width: "100%", minHeight: 44, marginTop: 6 }}>
            {field.groups.map((g) => (
              <option key={g.id} value={g.id}>{g.period} · {g.metadata.source_title}</option>
            ))}
          </select>
        </label>
        <ul>
          {active.metrics.map((m) => (
            <li key={m.label}><span className="muted">{m.label}: </span><span className="mono">{formatMetric(m.value, m.unit)}</span>{m.note ? <span className="muted"> — {m.note}</span> : null}</li>
          ))}
        </ul>
        <ul className="muted">
          {(active.metadata.limitations || []).map((l) => <li key={l}>{l}</li>)}
        </ul>
        <DisclaimerBlock extra={data.disclaimers} />
      </aside>
    </div>
  );
}

function FecLab({ data }: { data: SimFile }) {
  const scenario = data.scenario;
  const clockRoot = useRef<HTMLDivElement>(null);
  const clock = useSimClock(scenario.playback.duration_s, scenario.playback.loop, clockRoot);
  const [perimeters, setPerimeters] = useState(true);
  const sample = sampleScenario(scenario, clock.time);
  return (
    <div className="lab-grid" ref={clockRoot}>
      <div className="panel">
        <div className="panel-pad" style={{ paddingBottom: 0 }}>
          <span className="badge badge-amber">{data.display_label || scenario.display_label}</span>
          <h3 style={{ marginTop: 10 }}>{scenario.title}</h3>
          <p className="muted">{scenario.description}</p>
        </div>
        <SimCanvas scenario={scenario} mode="fec" time={clock.time} showCep showRoutes showHazards showPerimeters={perimeters} />
        <PlaybackBar duration={scenario.playback.duration_s} {...clock} />
        <div className="sim-hud">
          <label className="toggle"><input type="checkbox" checked={perimeters} onChange={(e) => setPerimeters(e.target.checked)} /> Perimeter tiers</label>
        </div>
      </div>
      <aside className="panel panel-pad">
        <div className="kicker">Illustrative custody scenario</div>
        <h3><StableText alternatives={scenario.keyframes.map((k) => k.title)}>{sample.discrete.title}</StableText></h3>
        <p className="muted"><StableText alternatives={scenario.keyframes.map((k) => k.caption)}>{sample.discrete.caption}</StableText></p>
        <p className="mono">Session: {sample.discrete.custody_session} · Release: {sample.discrete.release} · Internet: {sample.discrete.internet}</p>
        {sample.discrete.cluster ? (
          <div className="stat">
            <div className="label">Conserved group cluster</div>
            <div className="value">{sample.discrete.cluster.resolved_count} resolved · {sample.discrete.cluster.body_count} in structure</div>
            <div className="src">{sample.discrete.cluster.unresolved_tokens.join(", ") || "No unresolved tokens"}</div>
          </div>
        ) : null}
        <ul className="muted">
          {(data.capabilities || []).map((c) => <li key={c}>{c}</li>)}
        </ul>
        <DisclaimerBlock extra={data.disclaimers} />
      </aside>
    </div>
  );
}

function CuasLab({ data }: { data: SimFile }) {
  const [variant, setVariant] = useState<"main" | "ambiguous">("main");
  const scenario = variant === "main" ? data.scenario : data.alternate_scenarios!.ambiguous;
  const clockRoot = useRef<HTMLDivElement>(null);
  const clock = useSimClock(scenario.playback.duration_s, scenario.playback.loop, clockRoot);
  const sample = sampleScenario(scenario, clock.time);
  const readout = sample.discrete.cep_readout;
  return (
    <div className="lab-grid" ref={clockRoot}>
      <div className="panel">
        <div className="panel-pad" style={{ paddingBottom: 0 }}>
          <span className="badge badge-amber">{scenario.display_label}</span>
          <h3 style={{ marginTop: 10 }}>{scenario.title}</h3>
          <p className="muted">{scenario.description}</p>
        </div>
        <SimCanvas scenario={scenario} mode="cuas" time={clock.time} showCep showRoutes={false} showHazards={false} />
        <PlaybackBar duration={scenario.playback.duration_s} {...clock} />
        <div className="sim-hud">
          <label className="muted">
            Scenario
            <select value={variant} onChange={(e) => { setVariant(e.target.value as "main" | "ambiguous"); clock.setTime(0); }} style={{ marginLeft: 8, minHeight: 44 }}>
              <option value="main">Candidate review</option>
              <option value="ambiguous">Ambiguous evidence</option>
            </select>
          </label>
        </div>
      </div>
      <aside className="panel panel-pad">
        <div className="kicker">Receive-only localization</div>
        <h3><StableText alternatives={scenario.keyframes.map((k) => k.title)}>{sample.discrete.title}</StableText></h3>
        <p className="muted"><StableText alternatives={scenario.keyframes.map((k) => k.caption)}>{sample.discrete.caption}</StableText></p>
        {readout ? (
          <>
            <div className="telemetry-strip" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div className="stat"><div className="label">CEP 50</div><div className="value">{(sample.cep50 ?? readout.cep50_m).toFixed(1)} m</div></div>
              <div className="stat"><div className="label">CEP 90</div><div className="value">{(sample.cep90 ?? readout.cep90_m).toFixed(1)} m</div></div>
            </div>
            <p className="muted">{readout.attribution}</p>
          </>
        ) : null}
        <p className="mono">Gate: {sample.discrete.disambiguation?.gate} · Human review required</p>
        <p className="muted">RF transmissions: {sample.discrete.rf_transmissions ?? 0}. Strictly passive, receive-only.</p>
        {scenario.demo_gate ? <p className="muted">{scenario.demo_gate.note} Illustrative CEP-50 gate: {scenario.demo_gate.cep50_max_m} m.</p> : null}
        <DisclaimerBlock extra={data.disclaimers} />
      </aside>
    </div>
  );
}

function DisclaimerBlock({ extra }: { extra: string[] }) {
  const items = useMemo(() => Array.from(new Set([...DISCLAIMERS, ...extra])), [extra]);
  return (
    <CompactDisclaimer summary="Simulation data and safety limits" title="Simulation data and safety disclaimer">
      {items.map((d) => (
        <p key={d}>{d}</p>
      ))}
      <p>{ALERT_NOTICE}</p>
      <p>{PRODUCT_RULES.join(" ")}</p>
    </CompactDisclaimer>
  );
}
