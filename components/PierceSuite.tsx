"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { EmergencyWriteup, PierceLegalDisclaimer } from "@/components/PierceLegalDisclaimer";
import QRCode from "qrcode";
import { buildingFloorTag, formatDuration, formatMinSec, MID_ROUTE_ENCOUNTERS, type ActiveEncounterType, type ScheduledEncounter } from "@/lib/buildingGraph";
import {
  DEFAULT_SUITE_OPTIONS, EMERGENCY_FUNCTIONS, NORMAL_FUNCTIONS, distances, dropDescription,
  dropDistance, graphIndex, interiorNodes, isEmergencyFunction, isPoiFunction, locationText,
  normalizeCustody, positionDistance, sampleTrack, suiteReceipt, suiteTime, trackDirections,
  type EmergencyFunction, type SuiteFunction, type SuiteMode, type SuiteOptions, type SuiteSim, type Star,
} from "@/lib/pierceSuite";
import "@/app/pierce-suite.css";

export type SuiteAlert = { state: "idle" | "sent" | "acknowledged"; time: number };
export type SuiteDeviceProps = {
  sim: SuiteSim;
  time: number;
  playing: boolean;
  alert: SuiteAlert;
  onAlert: () => void;
  onAcknowledge: () => void;
  onFocus: (nodeId: string, label: string, starId?: number) => void;
};

export { EmergencyWriteup, PierceLegalDisclaimer } from "@/components/PierceLegalDisclaimer";

function QR({ value }: { value: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(value, { margin: 1, width: 144, color: { dark: "#064E3B", light: "#FFFFFF" } })
      .then((url) => { if (live) setSrc(url); }).catch(() => { if (live) setSrc(""); });
    return () => { live = false; };
  }, [value]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img className="ps-qr" src={src} width={88} height={88} alt="Simulated QR custody handoff code" /> : <span className="ps-qr" />;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="ps-field"><span>{label}</span>{children}</label>;
}

function NodeSelect({ sim, value, onChange, label, includeExterior = false, onlyExits = false }: {
  sim: SuiteSim; value: string; onChange: (v: string) => void; label: string; includeExterior?: boolean; onlyExits?: boolean;
}) {
  const env = sim.env;
  const nodes = onlyExits ? env.nodes.filter((n) => env.musterNodeIds.includes(n.id)) : includeExterior ? env.nodes : interiorNodes(env);
  const buildingFloors = useMemo(() => {
    if (env.id !== "building") return [];
    return [...new Set(nodes.filter((n) => n.zone !== "exterior").map((n) => n.level))].sort((a, b) => a - b);
  }, [env, nodes.length]);

  if (env.id === "building" && !onlyExits) {
    const current = env.nodes.find((n) => n.id === value);
    const key = current ? current.zone === "exterior" ? "outside" : String(current.level) : "";
    const zones = nodes.filter((n) => (n.zone === "exterior" ? "outside" : String(n.level)) === key);
    return (
      <div className="ps-field building-location-field" role="group" aria-label={label}>
        <span>{label}</span>
        <div className="building-location-row">
          <select aria-label={label + " floor"} value={key} onChange={(e) => {
            const candidates = nodes.filter((n) => (n.zone === "exterior" ? "outside" : String(n.level)) === e.target.value);
            const next = candidates.find((n) => n.zone === "building" && n.id.endsWith("_center")) ?? candidates[0];
            if (next) onChange(next.id);
          }}>
            {!current && <option value="">Choose floor</option>}
            {buildingFloors.map((lv) => <option key={lv} value={String(lv)}>{buildingFloorTag(lv)}{lv < 0 ? " · Basement" : ""}</option>)}
            {includeExterior && <option value="outside">Outside</option>}
          </select>
          <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
            {!zones.some((n) => n.id === value) && <option value={value}>{locationText(env, value)}</option>}
            {zones.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
          </select>
        </div>
      </div>
    );
  }

  const groups = new Map<string, typeof nodes>();
  for (const n of [...nodes].sort((a, b) => a.level - b.level)) {
    const key = n.zone === "exterior" ? "Exterior" : n.floorTag;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(n);
  }
  return (
    <Field label={label}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {!nodes.some((n) => n.id === value) && <option value={value}>{locationText(env, value)}</option>}
        {Array.from(groups.entries()).map(([key, list]) => (
          <optgroup key={key} label={key}>
            {list.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
          </optgroup>
        ))}
      </select>
    </Field>
  );
}

function starStatus(sim: SuiteSim, id: number, t: number) {
  const a = sim.actors.find((x) => x.id === id)!;
  const p = sampleTrack(sim.env, a.blue, t);
  if (a.blue.held && t >= a.blue.arrived) return "Hold · await staff";
  if (sim.fn === "constellation") return "Live";
  if (sim.fn === "missing" && id === sim.child && sim.stars.length > 1) return p.arrived ? "Reunited" : "Last known location";
  if (sim.fn === "medical" && a.blue.start === sim.incident) return "With patient";
  if (!a.blue.legs.some((l) => l.a !== l.b) && sim.mode === "normal") return "Live";
  if (p.arrived) return sim.mode === "emergency" ? "Accounted for" : "Arrived";
  return "ETA " + formatDuration(p.remainingSec);
}

function accounted(sim: SuiteSim, t: number) {
  return sim.actors.filter((a) => {
    const p = sampleTrack(sim.env, a.blue, t);
    if (sim.fn === "medical" && a.blue.start === sim.incident) {
      return sim.responders.length > 0 && t >= sim.responders[0].track.arrived;
    }
    return p.arrived;
  }).length;
}

function AlertButton({ alert, onAlert, silent = false }: { alert: SuiteAlert; onAlert: () => void; silent?: boolean }) {
  return (
    <button type="button" className={"ps-alert-btn" + (alert.state !== "idle" ? " sent" : "")} onClick={onAlert} disabled={alert.state !== "idle"} data-testid="suite-alert">
      {alert.state === "idle" ? (silent ? "Send Silent Alert to Responders" : "Alert Responders") :
        alert.state === "acknowledged" ? "✓ Responder Acknowledged" : "✓ Alert Sent · " + suiteTime(alert.time)}
    </button>
  );
}

export function SuiteControls(props: {
  sim: SuiteSim;
  time: number;
  alert: SuiteAlert;
  onSelect: (f: SuiteFunction) => void;
  onMode: (m: SuiteMode) => void;
  onOptions: (patch: Partial<SuiteOptions>) => void;
  onStars: (stars: Star[]) => void;
  makeStars: (count: number, you: string) => Star[];
  onAlert: () => void;
  onFocus: SuiteDeviceProps["onFocus"];
  onSeek: (time: number, nodeId?: string, label?: string) => void;
  encounters: ScheduledEncounter[];
  onEncounters: (e: ScheduledEncounter[]) => void;
  groupControls?: ReactNode;
  compactEmergencies?: boolean;
}) {
  const { sim, time: t, onOptions } = props;
  const { env, fn, stars } = sim;
  const [groupOpen, setGroupOpen] = useState(false);
  const [encType, setEncType] = useState<ActiveEncounterType>("twisted-ankle");
  const [encTime, setEncTime] = useState(20);
  const emergency = sim.mode === "emergency";
  const lead = sim.actors.find((a) => a.id === sim.primary) ?? sim.actors[0];
  const lp = sampleTrack(env, lead.blue, t);
  const custody = normalizeCustody(stars, sim.options);
  const set = (patch: Partial<SuiteOptions>) => onOptions(patch);

  const poiList = useMemo(() => {
    if (!isPoiFunction(fn)) return [];
    const d = distances(env, stars[0].nodeId, fn === "access" ? { noStairs: true } : {});
    return sim.pois.filter((p) => p.category === fn && d.dist.has(p.nodeId))
      .map((p) => ({ ...p, distance: Math.round(d.dist.get(p.nodeId)!) }))
      .sort((a, b) => a.distance - b.distance);
  }, [sim, fn, stars]);

  const resize = (count: number) => {
    const c = Math.max(1, Math.min(10, count));
    const defaults = props.makeStars(c, stars[0].nodeId);
    props.onStars(defaults.map((d, i) => stars[i] ?? d));
  };

  const maxEncounter = Math.max(5, Math.floor(Math.min(60, Math.max(10, lead.blue.arrived * 0.8))));
  const addEncounter = () => {
    if (props.encounters.length >= 6) return;
    const time = Math.max(1, Math.min(Math.max(1, Math.round(lead.blue.arrived - 1)), Math.round(encTime || 1)));
    props.onEncounters([...props.encounters, { id: "suite-" + Date.now() + "-" + props.encounters.length, type: encType, timeSec: time }].sort((a, b) => a.timeSec - b.timeSec));
  };

  return (
    <section className="ps-controls" aria-label="Pierce functions" data-testid="pierce-functions" data-mode={sim.mode} data-function={fn}>
      <div className="ps-top">
        <div className="ps-modes" role="tablist" aria-label="Pierce operating mode">
          <button type="button" role="tab" aria-selected={!emergency} onClick={() => props.onMode("normal")}>Pierce Pass · Normal</button>
          <button type="button" role="tab" aria-selected={emergency} className="ps-mode-emergency" onClick={() => props.onMode("emergency")}>Pierce Thru · Emergency</button>
        </div>
        <button type="button" className="ps-group-toggle" aria-expanded={groupOpen} onClick={() => setGroupOpen((v) => !v)}>
          Constellation · {stars.length} {stars.length === 1 ? "Star" : "Stars"} <span aria-hidden="true">{groupOpen ? "−" : "+"}</span>
        </button>
      </div>

      {!(props.compactEmergencies && emergency) && (
      <div className="ps-pills" role="group" aria-label={emergency ? "Emergency scenarios" : "Normal Pierce functions"}>
        {(emergency ? EMERGENCY_FUNCTIONS : NORMAL_FUNCTIONS).map((f) => (
          <button type="button" key={f.id} data-testid={"suite-fn-" + f.id} aria-pressed={fn === f.id} onClick={() => props.onSelect(f.id)}>{f.label}</button>
        ))}
      </div>
      )}

      {groupOpen && props.groupControls ? <div className="ps-group ps-existing-group">{props.groupControls}</div> : null}
      {groupOpen && !props.groupControls ? (
        <div className="ps-group" data-testid="suite-group">
          <div className="ps-group-head">
            <strong>Your Constellation</strong>
            <div className="ps-stepper">
              <button type="button" aria-label="Remove group member" disabled={stars.length <= 1} onClick={() => resize(stars.length - 1)}>−</button>
              <span>{stars.length} / 10</span>
              <button type="button" aria-label="Add group member" disabled={stars.length >= 10} onClick={() => resize(stars.length + 1)}>+</button>
            </div>
          </div>
          <div className="ps-fields">
            {stars.map((s) => (
              <NodeSelect key={s.id} sim={sim} label={s.name + " location"} value={s.nodeId} includeExterior
                onChange={(v) => props.onStars(stars.map((x) => x.id === s.id ? { ...x, nodeId: v } : x))} />
            ))}
          </div>
        </div>
      ) : null}

      <div className="ps-detail">
        <div className="ps-summary">
          <div>
            <h4>{sim.title}</h4>
            <p>{sim.description}</p>
          </div>
          <button type="button" className="ps-focus" onClick={() => props.onFocus(emergency ? sim.incident : sim.target, emergency ? sim.hazard.label : sim.targetLabel)}>
            Focus in 3D
          </button>
        </div>

        <div className="ps-fields">
          {fn === "meetup" && <>
            <NodeSelect sim={sim} label="Meet-up location" value={sim.target} includeExterior onChange={(v) => set({ meetup: v })} />
            <div className="ps-field">
              <span>Meet-up time</span>
              <div className="ps-segment" role="group" aria-label="Meet-up time">
                {([5, 10, 15] as const).map((m) => <button key={m} type="button" aria-pressed={sim.options.minutes === m} onClick={() => set({ minutes: m })}>+{m} min</button>)}
              </div>
            </div>
          </>}
          {fn === "drop" && <>
            <NodeSelect sim={sim} label="Drop location" value={sim.target} onChange={(v) => set({ drop: v })} />
            <Field label="Item left">
              <select aria-label="Item left" value={sim.options.dropItem} onChange={(e) => set({ dropItem: e.target.value })}>
                <option value="jacket">Jacket</option>
                <option value="stroller">Stroller pass</option>
                <option value="keys">Spare keys</option>
                <option value="snack">Snack bag</option>
              </select>
            </Field>
            <Field label="Recipient">
              <select aria-label="Recipient" value={sim.recipient} onChange={(e) => set({ recipient: Number(e.target.value) })}>
                {stars.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          </>}
          {fn === "custody" && <>
            <NodeSelect sim={sim} label="Handoff zone / doorline" value={sim.target} includeExterior onChange={(v) => set({ handoff: v })} />
            {custody.possible ? <>
              {([
                ["Guardian A", "guardianA", custody.guardianA],
                ["Guardian B", "guardianB", custody.guardianB],
                ["Child / dependent", "child", custody.child],
              ] as const).map(([label, key, value]) => (
                <Field key={key} label={label}>
                  <select aria-label={label} value={value} onChange={(e) => {
                    const next = Number(e.target.value);
                    const roles = { guardianA: custody.guardianA, guardianB: custody.guardianB, child: custody.child };
                    const other = (Object.keys(roles) as (keyof typeof roles)[]).find((k) => k !== key && roles[k] === next);
                    if (other) roles[other] = roles[key];
                    roles[key] = next;
                    set(roles);
                  }}>
                    {stars.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </Field>
              ))}
            </> : <button type="button" className="ps-secondary" onClick={() => resize(3)}>Add guardians and child</button>}
          </>}
          {isPoiFunction(fn) && (
            <Field label="Nearby destination">
              <select aria-label="Nearby destination" value={sim.options.poi} onChange={(e) => set({ poi: e.target.value })}>
                <option value="">Nearest automatically</option>
                {poiList.map((p) => <option key={p.id} value={p.id}>{p.label} · {p.distance} ft</option>)}
              </select>
            </Field>
          )}
          {isEmergencyFunction(fn) && <>
            {!props.compactEmergencies && <>
            <Field label="Emergency scenario">
              <select aria-label="Emergency scenario" value={fn} onChange={(e) => props.onSelect(e.target.value as SuiteFunction)}>
                {EMERGENCY_FUNCTIONS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
            </Field>
            <NodeSelect sim={sim}
              label={fn === "blocked" ? "Closed primary exit" : fn === "medical" ? "Patient location" : fn === "missing" ? "Last known location" : fn === "shelter" ? "Weather reference area" : "Incident location"}
              value={sim.incident} includeExterior={fn === "blocked"} onlyExits={fn === "blocked"}
              onChange={(v) => set({ incident: v })} />
            {fn === "medical" && <Field label="Medical incident">
              <select aria-label="Medical incident" value={sim.options.medical} onChange={(e) => set({ medical: e.target.value as "cardiac" | "fall", incident: "" })}>
                <option value="cardiac">Cardiac emergency</option>
                <option value="fall">Fall on stairs</option>
              </select>
            </Field>}
            </>}
            {props.compactEmergencies && (
              <details className="et-advanced">
                <summary>Adjust location or details</summary>
                <div className="ps-fields">
            <NodeSelect sim={sim}
              label={fn === "blocked" ? "Affected location" : fn === "medical" ? "Patient location" : fn === "missing" ? "Last known location" : fn === "shelter" ? "Weather reference area" : "Incident location"}
              value={sim.incident} includeExterior={fn === "blocked"} onlyExits={false}
              onChange={(v) => set({ incident: v })} />
            {fn === "medical" && <Field label="Medical incident">
              <select aria-label="Medical incident" value={sim.options.medical} onChange={(e) => {
                    const medical = e.target.value as "cardiac" | "fall";
                    set({ medical, incident: sim.incident, ...(sim.options.tray ? { tray: { ...sim.options.tray, primary: medical === "fall" ? "fall" as const : "medical" as const } } : {}) });
                  }}>
                <option value="cardiac">Cardiac emergency</option>
                <option value="fall">Fall on stairs</option>
              </select>
            </Field>}
                </div>
              </details>
            )}
            {fn === "missing" && stars.length > 1 && <Field label="Missing child / dependent">
              <select aria-label="Missing child / dependent" value={sim.child} onChange={(e) => set({ child: Number(e.target.value), incident: "" })}>
                {stars.filter((s) => s.id !== 0).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>}
          </>}
        </div>

        {isEmergencyFunction(fn) && <EmergencyWriteup fn={fn} variant={sim.tray?.primary} />}

        {fn === "custody" && custody.possible && (
          <div className="ps-custody">
            <QR value={"PIERCE-DEMO-CUSTODY:" + suiteReceipt(sim)} />
            <div>
              <strong>{t >= sim.handoffTime ? "✓ Custody transferred" : "QR handoff scheduled · " + suiteTime(sim.handoffTime)}</strong>
              <p>{stars.find((s) => s.id === sim.guardianA)?.name} → {stars.find((s) => s.id === sim.guardianB)?.name} · {stars.find((s) => s.id === sim.child)?.name}</p>
              <small>Simulated local-mesh verification</small>
            </div>
          </div>
        )}

        {isPoiFunction(fn) && <div className="ps-route-summary" data-testid="suite-poi-summary">
          <strong>{sim.route.totalDistFt} ft</strong>
          <span>{lp.arrived ? "Arrived" : "ETA " + formatDuration(lp.remainingSec)}</span>
          <span>{trackDirections(env, lead.blue).join(" · ") || "Stay on the same floor"}</span>
        </div>}

        {emergency && <>
          <div className="ps-emergency-actions">
            <AlertButton alert={props.alert} onAlert={props.onAlert} silent={fn === "security"} />
            <div className="ps-muster" data-testid="suite-muster">
              <strong>{accounted(sim, t)} / {stars.length}</strong>
              <span>accounted for · {stars.length - accounted(sim, t)} {fn === "medical" ? "clearing corridor / awaiting care" : "still moving"}</span>
            </div>
          </div>
          <details className="ps-encounters">
            <summary>Stacked mid-route encounters {props.encounters.length ? "(" + props.encounters.length + ")" : ""}</summary>
            <div className="ps-fields">
              <Field label="Encounter">
                <select aria-label="Encounter" value={encType} onChange={(e) => setEncType(e.target.value as ActiveEncounterType)}>
                  {MID_ROUTE_ENCOUNTERS.filter((e) => e.id !== "none").map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
                </select>
              </Field>
              <Field label="Time (seconds)">
                <input aria-label="Encounter time in seconds" type="number" min={1} max={Math.max(maxEncounter, Math.floor(lead.blue.arrived))} value={encTime} onChange={(e) => setEncTime(Number(e.target.value))} />
              </Field>
              <button type="button" className="ps-secondary" disabled={props.encounters.length >= 6} onClick={addEncounter}>Add encounter</button>
            </div>
            {props.encounters.length > 0 && <ul className="ps-encounter-list">
              {props.encounters.map((e) => <li key={e.id}>
                <span>{suiteTime(e.timeSec)} · {MID_ROUTE_ENCOUNTERS.find((m) => m.id === e.type)?.shortLabel}</span>
                <button type="button" onClick={() => props.onEncounters(props.encounters.filter((x) => x.id !== e.id))}>Remove</button>
              </li>)}
            </ul>}
          </details>
          <PierceLegalDisclaimer />
        </>}

        <div className="ps-events" aria-label="Function timeline events">
          {sim.events.filter((e, i, arr) => arr.findIndex((x) => x.title === e.title && Math.abs(x.time - e.time) < 0.1) === i)
            .filter((e) => e.time <= sim.duration)
            .slice(0, 14).map((e, i) => (
              <button type="button" key={i} className={t >= e.time ? "done" : ""} onClick={() => props.onSeek(e.time, e.nodeId, e.title)} title={e.detail}>
                <span className="mono">{formatMinSec(e.time)}</span> {e.title}
              </button>
            ))}
        </div>
      </div>
      <div className="ps-trust">Zero Microphones · 100% Offline-Capable · Zero Facial Recognition · Local-First Mesh</div>
    </section>
  );
}

export function SuitePhone({ sim, time: t, playing, alert, onAlert, onFocus }: SuiteDeviceProps) {
  const env = sim.env;
  const lead = sim.actors.find((a) => a.id === sim.primary) ?? sim.actors[0];
  const p = sampleTrack(env, lead.blue, t);
  const you = sampleTrack(env, sim.actors[0].blue, t);
  const emergency = sim.mode === "emergency";
  const recipient = sim.actors.find((a) => a.id === sim.recipient) ?? lead;
  const rp = sampleTrack(env, recipient.blue, t);
  const directions = trackDirections(env, lead.blue);
  const heartbeat = Math.floor(t / 5);
  const A = sim.stars.find((s) => s.id === sim.guardianA);
  const B = sim.stars.find((s) => s.id === sim.guardianB);
  const C = sim.stars.find((s) => s.id === sim.child);

  return (
    <div className="vphone-shell ps-phone" aria-label="Virtual smartphone showing Pierce live phone guidance" data-sim-time={t.toFixed(2)} data-phone-floor={p.floor} data-testid="suite-phone">
      <div className="vphone-bezel">
        <div className="vphone-statusbar"><span className="mono">9:41</span><div className="vphone-island" aria-hidden="true" /><span className="mono">100%</span></div>
        <div className="vphone-offline-pill"><span className="vphone-dot" /><span>100% OFFLINE · ZERO MICROPHONES</span></div>
        <div className="ps-phone-screen">
          <div className="ps-device-head"><strong>Your Phone</strong><span className="mono">{suiteTime(t)} · {playing ? "PLAYING" : "PAUSED"}</span></div>
          <div className={"ps-phone-banner " + (emergency ? "emergency" : "")}>
            <small>{emergency ? "PIERCE THRU · EMERGENCY" : "PIERCE PASS · NORMAL"}</small>
            <strong>{sim.title}</strong>
            <span>{sim.fn === "security" && (!sim.tray || sim.tray.primary === "security") ? "Silent guidance · visual directions only" : sim.description}</span>
          </div>

          {sim.fn === "meetup" && <div className="ps-card ps-blue">
            <small>MEET-UP COUNTDOWN</small>
            <div className="ps-big mono" data-testid="suite-countdown">{formatMinSec(Math.max(0, sim.options.minutes * 60 - t))}</div>
            <span>{sim.targetLabel}</span>
            <span>{sim.actors.filter((a) => sampleTrack(env, a.blue, t).arrived).length} / {sim.actors.length} arrived</span>
          </div>}

          {sim.fn === "drop" && <div className="ps-card ps-amber" data-testid="suite-drop-status">
            <small>SPATIAL DROP · FOR {recipient.name.toUpperCase()}</small>
            <strong>{dropDescription(sim.options, env, sim.target)}</strong>
            <span>{rp.arrived ? "✓ Pickup confirmed by " + recipient.name + " at " + suiteTime(recipient.blue.arrived) :
              t >= sim.dropUnlock ? "Unlocked · " + recipient.name + " is within pickup range" :
              "Locked · unlocks within " + sim.proximityFt + " ft · " + dropDistance(env, rp, sim.target) + " ft away"}</span>
          </div>}

          {sim.fn === "custody" && <div className="ps-card ps-green" data-testid="suite-custody-status">
            <small>QR CUSTODY HANDOFF</small>
            {sim.stars.length < 3 ? <span>Three Constellation members are needed for this handoff.</span> : <>
              <strong>{t >= sim.handoffTime ? "✓ Custody transferred to " + B?.name : C?.name + " is with " + A?.name}</strong>
              {t >= sim.handoffTime ? <>
                <span>Local-mesh accountability receipt</span>
                <span className="mono">{suiteReceipt(sim)} · {suiteTime(sim.handoffTime)}</span>
                <span>{A?.name} → {B?.name} · {sim.targetLabel}</span>
              </> : <span>Scheduled for {suiteTime(sim.handoffTime)} at {sim.targetLabel}</span>}
            </>}
          </div>}

          <div className="ps-card">
            <small>{lead.id === 0 ? "YOUR LOCATION" : lead.name.toUpperCase() + " · CURRENT LOCATION"}</small>
            <strong>{p.floor} · {p.location}</strong>
            <span>{p.arrived ? (sim.fn === "constellation" ? "Live location shared" : "✓ Arrived at " + lead.blue.targetLabel) : p.leg.title}</span>
            {lead.blue.legs.some((l) => l.a !== l.b) && <div className="ps-metrics">
              <div><strong>{sim.route.totalDistFt} ft</strong><small>Total route</small></div>
              <div><strong>{p.remainingFt} ft</strong><small>Remaining</small></div>
              <div><strong>{formatDuration(p.remainingSec)}</strong><small>ETA</small></div>
            </div>}
            {sim.fn !== "constellation" && <div className="ps-directions">
              <strong>Destination: {lead.blue.targetLabel}</strong>
              {directions.length ? directions.map((d, i) => <span key={i}>{d}</span>) : <span>No floor change required</span>}
            </div>}
          </div>

          {emergency && <div className="ps-card">
            <AlertButton alert={alert} onAlert={onAlert} silent={sim.fn === "security"} />
            <strong>{accounted(sim, t)} / {sim.actors.length} accounted for</strong>
            {sim.changeTime !== null && <span>{t >= sim.changeTime ? (sim.fn === "fire" ? "Rerouted around spreading smoke" : "Primary exit closed · alternate route active") : "Monitoring local conditions"}</span>}
          </div>}

          <div className="ps-card">
            <div className="ps-device-head"><strong>Constellation</strong><span className="ps-live">● Local mesh</span></div>
            <small>Heartbeat #{heartbeat + 1} · {suiteTime(heartbeat * 5)} · offline</small>
            <ul className="ps-stars">
              {sim.actors.map((a) => {
                const q = sampleTrack(env, a.blue, t);
                return <li key={a.id}>
                  <button type="button" onClick={() => onFocus(q.nodeId, a.name, a.id)}>
                    <i style={{ background: a.color }} />
                    <span><strong>{a.name}</strong><small>{q.floor} · {q.location}</small></span>
                    <span className="ps-star-meta"><strong>{starStatus(sim, a.id, t)}</strong><small>{a.id === 0 ? "Your Star" : positionDistance(env, you, q) + " ft from you"}</small></span>
                  </button>
                </li>;
              })}
            </ul>
          </div>

          {sim.fn === "constellation" && sim.actors.length > 2 && <details className="ps-card">
            <summary>Distances between all Stars</summary>
            <ul className="ps-pairs">
              {sim.actors.flatMap((a, i) => sim.actors.slice(i + 1).filter(() => i > 0).map((b) => (
                <li key={a.id + "-" + b.id}>{a.name} ↔ {b.name}<span>{positionDistance(env, sampleTrack(env, a.blue, t), sampleTrack(env, b.blue, t))} ft</span></li>
              )))}
            </ul>
          </details>}

          <div className="ps-card">
            <strong>Notifications</strong>
            <ol className="ps-log">
              {sim.events.filter((e) => e.time <= t).slice(-5).reverse().map((e, i) => <li key={i}><span className="mono">{suiteTime(e.time)}</span><div><strong>{e.title}</strong><small>{e.detail}</small></div></li>)}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SuiteResponder({ sim, time: t, playing, alert, onAcknowledge, onFocus }: SuiteDeviceProps) {
  const env = sim.env;
  const emergency = sim.mode === "emergency";
  const count = accounted(sim, t);
  return (
    <section className="responder-device ps-responder" aria-label="Responder device" data-testid="suite-responder" data-sim-time={t.toFixed(2)}>
      <div className="ps-device-head"><strong>Responder Device</strong><span className="mono">{suiteTime(t)} · {playing ? "PLAYING" : "PAUSED"}</span></div>
      <div className={"ps-phone-banner " + (emergency ? "emergency" : "")}>
        <small>{emergency ? "INCIDENT RESPONSE" : "NORMAL OPERATIONS"}</small>
        <strong>{sim.title}</strong>
        <span>{emergency ? locationText(env, sim.incident) : sim.targetLabel}</span>
      </div>
      {emergency ? <div className="ps-card" data-testid="suite-responder-alert">
        <strong>{alert.state === "idle" ? "Monitoring incident · no phone alert sent" : alert.state === "sent" ? "Alert received from Your Phone · " + suiteTime(alert.time) : "✓ Alert acknowledged · " + suiteTime(alert.time)}</strong>
        {alert.state === "sent" && <button type="button" className="ps-secondary" onClick={onAcknowledge}>Acknowledge alert</button>}
        {sim.fn === "missing" && <span>Perimeter doorlines monitored · sweeping last-known location</span>}
        {sim.fn === "medical" && <span>Medical access corridor cleared for the nearest responder</span>}
        {sim.fn === "security" && <span>{sim.tray?.primary === "chemical" ? "Chemical spill isolated · avoid the affected area" : "Silent routing active · avoid the threat zone"}</span>}
      </div> : <div className="ps-card"><span>Venue staff monitoring normal Constellation activity.</span></div>}

      {sim.responders.length > 0 && <div className="ps-card">
        <strong>Dispatch</strong>
        {sim.responders.map((r, i) => {
          const p = sampleTrack(env, r.track, t);
          return <div className="ps-dispatch" key={i}>
            <strong>{r.name}</strong>
            <span>{p.arrived ? "On scene · " + r.track.targetLabel : "En route · " + p.floor + " · " + p.location + " · ETA " + formatDuration(p.remainingSec)}</span>
            <small>From {graphIndex(env).nodes.get(r.startNode)?.label} to {r.track.targetLabel}</small>
          </div>;
        })}
      </div>}

      <div className="ps-card">
        <div className="ps-device-head"><strong>{emergency ? "Constellation muster" : "Constellation tracking"}</strong><strong>{count} / {sim.actors.length}</strong></div>
        <div className="ps-progress"><i style={{ width: (count / sim.actors.length * 100) + "%" }} /></div>
        <ul className="ps-stars">
          {sim.actors.map((a) => {
            const p = sampleTrack(env, a.blue, t);
            return <li key={a.id}><button type="button" onClick={() => onFocus(p.nodeId, a.name, a.id)}>
              <i style={{ background: a.color }} />
              <span><strong>{a.name}</strong><small>{p.floor} · {p.location}</small></span>
              <span className="ps-star-meta"><strong>{starStatus(sim, a.id, t)}</strong><small>{a.blue.targetLabel}</small></span>
            </button></li>;
          })}
        </ul>
      </div>
      <div className="ps-card">
        <strong>Red / Blue comparison</strong>
        {(() => {
          const a = sim.actors.find((x) => x.id === sim.primary) ?? sim.actors[0];
          const r = sampleTrack(env, a.red, t), b = sampleTrack(env, a.blue, t);
          return <>
            <span className="ps-red-text">Without Pierce: {r.floor} · {r.arrived ? "Arrived" : r.leg.title}</span>
            <span className="ps-blue-text">With Pierce: {b.floor} · {b.arrived ? "Arrived" : b.leg.title}</span>
          </>;
        })()}
      </div>
      <div className="ps-card">
        <strong>Incident & activity log</strong>
        <ol className="ps-log">
          {[...sim.events.filter((e) => e.time <= t), ...(alert.state !== "idle" ? [{ time: alert.time, title: alert.state === "acknowledged" ? "Responder acknowledged alert" : "Phone alert received", detail: "Simulated local-mesh alert", nodeId: sim.incident }] : [])]
            .sort((a, b) => b.time - a.time).slice(0, 5).map((e, i) => <li key={i}><span className="mono">{suiteTime(e.time)}</span><div><strong>{e.title}</strong><small>{e.detail}</small></div></li>)}
        </ol>
      </div>
      <div className="responder-advisory">Advisory Aid · Never Auto-Dials 911</div>
    </section>
  );
}

export { DEFAULT_SUITE_OPTIONS };
