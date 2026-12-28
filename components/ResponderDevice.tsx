"use client";
import { SuiteResponder, type SuiteDeviceProps } from "@/components/PierceSuite";

import {
  EMERGENCY_TYPES,
  formatDuration,
  formatMinSec,
  getNormalAlarms,
  type EmergencyType,
  type EncounterAlertState,
  type EnvironmentConfig,
  type HazardPlacement,
  type SolvedRoute,
} from "@/lib/buildingGraph";
import { deviceSnapshot, redDeviceSnapshot, type ResolvedEncounter } from "@/lib/simDevices";

export function ResponderDevice(props: Parameters<typeof LegacyResponderDevice>[0]) {
  if (props.suiteDevice) return <SuiteResponder {...props.suiteDevice} />;
  return <LegacyResponderDevice {...props} />;
}

function LegacyResponderDevice({
  route,
  env,
  emergencyType,
  hazard,
  simTimeSec,
  playing,
  encounters = [],
  encounterAlerts = {},
  onAcknowledgeEncounter,
}: {
  route: SolvedRoute;
  env: EnvironmentConfig;
  emergencyType: EmergencyType;
  hazard: HazardPlacement;
  simTimeSec: number;
  playing: boolean;
  encounters?: ResolvedEncounter[];
  encounterAlerts?: Record<string, { state: EncounterAlertState; timeSec: number }>;
  onAcknowledgeEncounter?: (id: string) => void;
  suiteDevice?: SuiteDeviceProps;
}) {
  const tl = route.timeline;
  const t = simTimeSec;
  const blue = deviceSnapshot(route, env, t);
  const red = redDeviceSnapshot(route, env, t, hazard);
  const alarm = getNormalAlarms(env.id, emergencyType, hazard.label);
  const em = EMERGENCY_TYPES.find((e) => e.id === emergencyType);
  const emergency = emergencyType !== "none";
  const redDone = red.safe;
  const jammed = emergency && !redDone && (red.activeEvent.kind === "bottleneck" || red.activeEvent.kind === "blockage");

  let redFlow = `${red.floor} · ${red.status} (${formatDuration(red.remainingSec)} left)`;
  if (!emergency) {
    redFlow = redDone
      ? `${red.floor} · Standard route completed`
      : `${red.floor} · ${red.status} (${formatDuration(red.remainingSec)} left)`;
  } else if (redDone) {
    redFlow = `${red.floor} · Arrived at ${route.targetLabel} (Delayed)`;
  } else if (red.activeEvent.kind === "bottleneck") {
    redFlow = `⚠ ${red.floor} · Stalled in Crowd-Flood Bottleneck (${formatDuration(red.eventRemainingSec)} left in jam)`;
  } else if (red.activeEvent.kind === "blockage") {
    redFlow = `⚠ ${red.floor} · Stopped at Blockage (${formatDuration(red.eventRemainingSec)} before queue compresses)`;
  } else if (red.activeEvent.kind === "wander") {
    redFlow = `⚠ ${red.floor} · Backtracking / Wandering (${formatDuration(red.eventRemainingSec)} searching detour)`;
  } else if (red.activeEvent.kind === "alert") {
    redFlow = `${red.floor} · Alarm Sounding (${formatDuration(red.eventRemainingSec)} before departure)`;
  } else {
    redFlow = `${red.floor} · ${red.status} (${formatDuration(red.remainingSec)} to Muster)`;
  }

  let blueFlow = `✓ ${blue.floor} · ${blue.status} (${formatDuration(blue.remainingSec)} to Muster)`;
  if (blue.safe) {
    blueFlow = `✓ ${blue.floor} · Safe at ${route.targetLabel} (0 ft remaining)`;
  } else if (blue.activeEvent.kind === "alert") {
    blueFlow = `✓ ${blue.floor} · ${blue.status} (${formatDuration(blue.remainingSec)} to Muster)`;
  }

  let dispatchBadge = "Standby · Normal Operations";
  let action = "Receiving incident report / Preparing response";
  let accountability = "Pierce-guided evacuee is departing the starting location.";
  if (!emergency) {
    dispatchBadge = blue.safe ? "Arrival Confirmed" : "Normal Wayfinding Active";
    action = blue.safe ? "Arrival Confirmed" : "Monitoring Normal Wayfinding";
    accountability = blue.safe ? "Guided visitor has reached the destination." : "Guided visitor is following the direct route.";
  } else if (redDone) {
    dispatchBadge = "Muster Verified · All Simulated Cohorts Clear";
    action = "Both Simulated Routes Complete / Confirm Muster Accountability";
    accountability = "Both simulated evacuees have reached their destinations. Continue responder sweep as advised.";
  } else if (blue.safe) {
    dispatchBadge = jammed
      ? `Muster Verified (Pierce) · Crowd Congestion Warning at ${hazard.floorTag}`
      : "Muster Verified (Pierce) · Guiding Delayed Standard Cohort";
    action = red.activeEvent.kind === "wander"
      ? "Guiding Delayed Evacuees / Passive Room Sweep Active"
      : "Pierce Cohort Accounted For at Muster Ahead of Congestion";
    accountability = `Pierce-guided evacuee checked in at T+${formatMinSec(tl.withPierceSec)}. Standard-route evacuee is at ${red.floor} (${red.status}).`;
  } else if (jammed) {
    dispatchBadge = `Hazard Active at ${hazard.label} · Crowd Congestion Warning — Standard Stairwell`;
    action = "Intercepting Hazard Zone / Passive Room Sweep Active";
    accountability = `Standard cohort stalled at ${red.floor} (${formatDuration(red.eventRemainingSec)} left in jam). Pierce Blue flow clear at ${blue.floor}.`;
  } else if (red.activeEvent.kind === "wander") {
    dispatchBadge = `Hazard Active at ${hazard.label} · Redirecting Backtracking Cohort`;
    action = "Redirecting Delayed Evacuees / Passive Room Sweep Active";
    accountability = `Standard-route evacuees wandering near ${red.floor}; Pierce Blue cohort clear at ${blue.floor}.`;
  } else if (t > 0) {
    dispatchBadge = `Hazard Active at ${hazard.label} · Pierce Blue Flow Clear`;
    action = "Approaching via Clear Responder Route / Initial Room Sweep";
    accountability = `Pierce Blue cohort at ${blue.floor} (${blue.status}); standard cohort at ${red.floor} (${red.status}).`;
  }

  const feed = tl.redEvents
    .filter((e) => e.startSec <= t && ["alert", "blockage", "bottleneck", "wander", "muster"].includes(e.kind))
    .map((e) => ({
      time: e.startSec,
      text:
        e.id === "r-alarm"
          ? "Alarm received · general evacuation started"
          : e.kind === "blockage"
            ? `Blockage reported at ${hazard.floorTag} on standard route`
            : e.kind === "bottleneck"
              ? `Crowd-flood bottleneck reported at ${hazard.floorTag}`
              : e.kind === "wander"
                ? "Standard-route evacuees backtracking for detour"
                : e.kind === "muster"
                  ? "Standard route proceeding via secondary exit"
                  : e.title,
      tone: "red",
    }));
  if (blue.safe) feed.push({ time: tl.withPierceSec, text: `Pierce-guided evacuee safe at ${route.targetLabel}`, tone: "green" });
  if (redDone) feed.push({ time: tl.withoutPierceSec, text: "Standard-route evacuee arrived (delayed)", tone: "red" });
  for (const enc of encounters) {
    const al = encounterAlerts[enc.id];
    if (al && al.state !== "idle") {
      feed.push({
        time: al.timeSec,
        text: `Assist alert: ${enc.shortLabel} at ${enc.venueSpot}`,
        tone: "amber",
      });
      if (al.state === "acknowledged") {
        feed.push({
          time: al.timeSec + 1,
          text: `${enc.responderTeam} dispatched to ${enc.floor} (${enc.etaText})`,
          tone: "green",
        });
      }
    }
  }
  feed.sort((a, b) => a.time - b.time);

  const redPct = Math.round(red.tracedPolylineFrac * 100);
  const bluePct = Math.round(blue.tracedPolylineFrac * 100);

  return (
    <section
      className="responder-device"
      aria-label="Responder device — Super Sky tactical view"
      data-sim-time={t.toFixed(2)}
      data-responder-red-floor={red.floor}
      data-responder-red-status={red.status}
      data-responder-blue-floor={blue.floor}
      data-responder-blue-status={blue.status}
      data-encounter-state={
        encounters.some((e) => encounterAlerts[e.id]?.state === "acknowledged")
          ? "acknowledged"
          : encounters.some((e) => encounterAlerts[e.id]?.state === "sent")
            ? "sent"
            : "idle"
      }
    >
      <div className="responder-head">
        <div>
          <div className="responder-kicker">SUPER SKY TACTICAL VIEW</div>
          <h4>Responder Device</h4>
        </div>
        <span className={"device-time mono " + (playing ? "is-playing" : "is-paused")}>
          T+{formatMinSec(t)} · {playing ? "PLAYING" : "PAUSED"}
        </span>
      </div>

      {encounters.some((e) => encounterAlerts[e.id] && encounterAlerts[e.id].state !== "idle") ? (
        <div className="responder-assist-queue">
          {encounters
            .filter((e) => encounterAlerts[e.id] && encounterAlerts[e.id].state !== "idle")
            .map((enc) => {
              const info = encounterAlerts[enc.id];
              const isDispatched = info?.state === "acknowledged";
              return (
                <div
                  key={enc.id}
                  className={"responder-assist-card" + (isDispatched ? " is-dispatched" : "")}
                  data-testid="responder-incoming-assist-card"
                >
                  <div className="responder-assist-kicker">
                    <span>
                      {isDispatched
                        ? "✓ OCCUPANT ASSIST ACKNOWLEDGED"
                        : "⚠ INCOMING OCCUPANT ASSIST ALERT"}
                    </span>
                    <span className="mono">
                      T+{formatMinSec(info?.timeSec ?? t)}
                    </span>
                  </div>
                  <div className="responder-assist-title">{enc.responderIncidentType}</div>
                  <div className="responder-assist-grid">
                    <div>
                      <small>Exact 3D Location</small>
                      <strong>{enc.venueSpot}</strong>
                    </div>
                    <div>
                      <small>Fastest Intercept Route</small>
                      <strong>{enc.interceptRoute}</strong>
                    </div>
                  </div>
                  {isDispatched ? (
                    <div className="responder-assist-confirmed" data-testid="responder-dispatched-badge">
                      <span>✓ {enc.responderTeam.toUpperCase()} DISPATCHED TO {enc.floor.toUpperCase()}</span>
                      <small className="mono">{enc.etaText}</small>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="responder-assist-btn"
                      data-testid="responder-ack-dispatch-btn"
                      onClick={() => onAcknowledgeEncounter?.(enc.id)}
                    >
                      Acknowledge &amp; Dispatch Team
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      ) : null}

      <div className={"responder-hazard" + (emergency ? "" : " is-normal")}>
        <div className="responder-label">Active Hazard &amp; Dispatch Status</div>
        <strong>{emergency ? `${em?.label ?? "Emergency"} at ${hazard.label}${hazard.label.includes(hazard.floorTag) ? "" : " (" + hazard.floorTag + ")"}` : "No active emergency"}</strong>
        <span>{dispatchBadge}</span>
        <span>{alarm.signal}{emergency ? " · Active" : ""}</span>
      </div>

      <div className="responder-section">
        <div className="responder-label">Live Cohort Tracking · T+{formatMinSec(t)}</div>
        <div className={"responder-flow responder-red" + (jammed ? " is-jammed" : "")}>
          <small>WITHOUT PIERCE (RED)</small>
          <strong>{redFlow}</strong>
          <div className="responder-progress"><i style={{ width: `${redPct}%` }} /></div>
        </div>
        <div className={"responder-flow " + (blue.safe ? "responder-green" : "responder-blue")}>
          <small>WITH PIERCE (BLUE)</small>
          <strong>{blueFlow}</strong>
          <div className="responder-progress"><i style={{ width: `${bluePct}%` }} /></div>
        </div>
      </div>

      <div className="responder-section responder-action">
        <div className="responder-label">Responder Action / Accountability</div>
        <strong>{action}</strong>
        <p>{accountability}</p>
        <p className="responder-location">
          Blue phone: {blue.floor} · {blue.location} ({blue.remainingFt} ft left)
        </p>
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
