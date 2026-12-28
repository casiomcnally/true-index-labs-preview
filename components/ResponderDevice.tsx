"use client";

import {
  EMERGENCY_TYPES,
  formatDuration,
  formatMinSec,
  getNormalAlarms,
  type EmergencyType,
  type EnvironmentConfig,
  type HazardPlacement,
  type SolvedRoute,
} from "@/lib/buildingGraph";
import { deviceSnapshot } from "@/lib/simDevices";

export function ResponderDevice({
  route, env, emergencyType, hazard, simTimeSec, playing,
}: {
  route: SolvedRoute;
  env: EnvironmentConfig;
  emergencyType: EmergencyType;
  hazard: HazardPlacement;
  simTimeSec: number;
  playing: boolean;
}) {
  const tl = route.timeline;
  const t = simTimeSec;
  const phone = deviceSnapshot(route, env, t);
  const red = tl.redEvents.find((e) => t >= e.startSec && t < e.endSec) ?? tl.redEvents[tl.redEvents.length - 1];
  const alarm = getNormalAlarms(env.id, emergencyType, hazard.label);
  const em = EMERGENCY_TYPES.find((e) => e.id === emergencyType);
  const emergency = emergencyType !== "none";
  const redDone = t >= tl.withoutPierceSec;
  const jammed = emergency && !redDone && (red?.kind === "bottleneck" || red?.kind === "blockage");

  let redFlow = "Standard egress moving toward primary exit";
  if (!emergency) redFlow = redDone ? "Standard route completed" : "Standard wayfinding using posted signage";
  else if (redDone) redFlow = "Standard egress arrived at muster after delays";
  else if (red?.kind === "alert") redFlow = "Occupants reacting to general alarm";
  else if (red?.kind === "blockage") redFlow = "⚠ Standard Egress Stopped — Blockage Discovered";
  else if (red?.kind === "bottleneck") redFlow = `⚠ Standard Egress Jammed — Crowd-Flood Bottleneck (+${formatDuration(red.durationSec)})`;
  else if (red?.kind === "wander") redFlow = "⚠ Standard Egress Backtracking — Searching for Another Route";

  let blueFlow = "✓ Pierce Blue Flow — Uncontested Clear Route";
  if (phone.safe) blueFlow = `✓ Pierce Blue Flow — Safe at ${route.targetLabel}`;
  else if (phone.status.includes("Stairwell")) blueFlow = "✓ Pierce Blue Flow — Uncontested Clear Stairwell";
  else if (phone.status === "Rerouted Around Hazard") blueFlow = "✓ Pierce Blue Flow — Rerouting Away from Hazard";

  let action = "Receiving incident report / Preparing response";
  let accountability = "Pierce-guided evacuee is departing the starting location.";
  if (!emergency) {
    action = phone.safe ? "Arrival Confirmed" : "Monitoring Normal Wayfinding";
    accountability = phone.safe ? "Guided visitor has reached the destination." : "Guided visitor is following the direct route.";
  } else if (redDone) {
    action = "Both Simulated Routes Complete / Confirm Muster Accountability";
    accountability = "Both simulated evacuees have reached their destinations. Continue the responder sweep as advised.";
  } else if (phone.safe) {
    action = red?.kind === "wander"
      ? "Guiding Delayed Evacuees / Passive Room Sweep Active"
      : "All Pierce-Guided Evacuees Reaching Muster Ahead of Congestion";
    accountability = `Pierce-guided evacuee checked in at T+${formatMinSec(tl.withPierceSec)}. Standard-route evacuee is still in transit.`;
  } else if (jammed) {
    action = "Intercepting Hazard Zone / Passive Room Sweep Active";
    accountability = "Crowd reported at the blocked route. Pierce-guided evacuee remains on the clear route.";
  } else if (red?.kind === "wander") {
    action = "Redirecting Delayed Evacuees / Passive Room Sweep Active";
    accountability = "Standard-route evacuees are searching for a detour; responder access follows the clear route.";
  } else if (t > 0) {
    action = "Approaching via Clear Responder Route / Initial Room Sweep";
    accountability = "Pierce-guided evacuee is moving away from the hazard.";
  }

  const feed = tl.redEvents
    .filter((e) => e.startSec <= t && ["alert", "blockage", "bottleneck", "wander", "muster"].includes(e.kind))
    .map((e) => ({ time: e.startSec, text: e.id === "r-alarm" ? "Alarm received · general evacuation started" :
      e.kind === "blockage" ? "Blockage reported on standard route" :
      e.kind === "bottleneck" ? "Crowd-flood bottleneck reported" :
      e.kind === "wander" ? "Standard-route evacuees backtracking" :
      e.kind === "muster" ? "Standard route proceeding to exit" : e.title, tone: "red" }));
  if (phone.safe) feed.push({ time: tl.withPierceSec, text: "Pierce-guided evacuee safe at destination", tone: "green" });
  if (redDone) feed.push({ time: tl.withoutPierceSec, text: "Standard-route evacuee arrived", tone: "red" });
  feed.sort((a, b) => a.time - b.time);

  const redPct = Math.min(100, (t / Math.max(1, tl.withoutPierceSec)) * 100);
  const bluePct = Math.min(100, (t / Math.max(1, tl.withPierceSec)) * 100);

  return (
    <section className="responder-device" aria-label="Responder device — Super Sky tactical view" data-sim-time={t.toFixed(2)}>
      <div className="responder-head">
        <div>
          <div className="responder-kicker">SUPER SKY TACTICAL VIEW</div>
          <h4>Responder Device</h4>
        </div>
        <span className={"device-time mono " + (playing ? "is-playing" : "is-paused")}>
          T+{formatMinSec(t)} · {playing ? "PLAYING" : "PAUSED"}
        </span>
      </div>

      <div className={"responder-hazard" + (emergency ? "" : " is-normal")}>
        <div className="responder-label">Active Hazard &amp; Alarm Feed</div>
        <strong>{emergency ? `${em?.label ?? "Emergency"} at ${hazard.label}${hazard.label.includes(hazard.floorTag) ? '' : ' (' + hazard.floorTag + ')'}` : "No active emergency"}</strong>
        <span>{alarm.signal}{emergency ? " · Active" : ""}</span>
      </div>

      <div className="responder-section">
        <div className="responder-label">Live Crowd Flow · T+{formatMinSec(t)}</div>
        <div className={"responder-flow responder-red" + (jammed ? " is-jammed" : "")}>
          <small>WITHOUT PIERCE</small>
          <strong>{redFlow}</strong>
          <div className="responder-progress"><i style={{ width: `${redPct}%` }} /></div>
        </div>
        <div className={"responder-flow " + (phone.safe ? "responder-green" : "responder-blue")}>
          <small>WITH PIERCE</small>
          <strong>{blueFlow}</strong>
          <div className="responder-progress"><i style={{ width: `${bluePct}%` }} /></div>
        </div>
      </div>

      <div className="responder-section responder-action">
        <div className="responder-label">Responder Action / Accountability</div>
        <strong>{action}</strong>
        <p>{accountability}</p>
        <p className="responder-location">Tracked phone: {phone.floor} · {phone.location}</p>
      </div>

      <div className="responder-section">
        <div className="responder-label">Incident Log</div>
        <ol className="responder-log">
          {feed.slice(-4).reverse().map((e, i) => (
            <li key={`${e.time}-${i}`}>
              <span className="mono">T+{formatMinSec(e.time)}</span>
              <span>{e.text}</span>
            </li>
          ))}
          {feed.length === 0 ? <li><span className="mono">T+00:00</span><span>Normal operations</span></li> : null}
        </ol>
      </div>

      <div className="responder-advisory">Advisory Aid · Never Auto-Dials 911</div>
    </section>
  );
}
