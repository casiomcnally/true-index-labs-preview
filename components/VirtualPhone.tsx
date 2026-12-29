"use client";
import { SuitePhone, type SuiteDeviceProps } from "@/components/PierceSuite";

import { useEffect, useState } from "react";
import { GroupPhone } from "@/components/GroupPanel";
import type { EmergencyType, EncounterAlertState, HazardPlacement, RouteStep, SolvedRoute, StepIcon } from "@/lib/buildingGraph";
import { formatMinSec } from "@/lib/buildingGraph";
import type { DeviceSnapshot, ResolvedEncounter } from "@/lib/simDevices";
import { EMERGENCY_TYPES } from "@/lib/buildingGraph";

type Props = {
  suiteDevice?: SuiteDeviceProps;
  groupBlue?: import("@/lib/groupSim").GroupSample[];
  groupRed?: import("@/lib/groupSim").GroupSample[];
  route: SolvedRoute;
  activeStepIndex: number;
  onSelectStep: (idx: number) => void;
  emergencyType: EmergencyType;
  hazard: HazardPlacement;
  walkProgress: number;
  simTimeSec?: number;
  playing?: boolean;
  snapshot?: DeviceSnapshot;
  encounters?: ResolvedEncounter[];
  encounterAlerts?: Record<string, { state: EncounterAlertState; timeSec: number }>;
  onSendEncounterAlert?: (id: string) => void;
  onResetEncounterAlert?: (id?: string) => void;
};

function ManeuverArrow({ icon }: { icon: StepIcon }) {
  switch (icon) {
    case "left":
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 18v-5a4 4 0 0 0-4-4H5" />
          <path d="M9 5L5 9l4 4" />
        </svg>
      );
    case "right":
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 18v-5a4 4 0 0 1 4-4h10" />
          <path d="M15 5l4 4-4 4" />
        </svg>
      );
    case "stairs-down":
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6h5v5h5v5h6" />
          <path d="M16 4l4 4m0 0h-4m4 0V4" />
        </svg>
      );
    case "stairs-up":
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 18h5v-5h5V8h6" />
          <path d="M5 11l4-4m0 0H5m4 0v4" />
        </svg>
      );
    case "skybridge":
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 15h18" />
          <path d="M6 15V9h12v6" />
          <path d="M14 5l4 4-4 4" />
        </svg>
      );
    case "exit":
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      );
    case "meetup":
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="7" r="3" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
          <path d="M16 14h2a3 3 0 0 1 3 3v3" />
        </svg>
      );
    case "pass":
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M7 12l3 3 7-7" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 19V5" />
          <path d="M6 11l6-6 6 6" />
        </svg>
      );
  }
}

function formatWalkTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function VirtualPhone(props: Props) {
  if (props.suiteDevice) return <SuitePhone {...props.suiteDevice} />;
  return <LegacyVirtualPhone {...props} />;
}

function LegacyVirtualPhone({
  route,
  activeStepIndex,
  onSelectStep,
  emergencyType,
  hazard,
  walkProgress,
  simTimeSec,
  playing,
  snapshot,
  encounters = [],
  encounterAlerts = {},
  onSendEncounterAlert,
  onResetEncounterAlert,
  groupBlue,
  groupRed,
}: Props) {
  const [passVerified, setPassVerified] = useState(false);

  useEffect(() => {
    setPassVerified(false);
  }, [route.env, route.fn, route.targetNodeId]);

  const emInfo = EMERGENCY_TYPES.find((e) => e.id === emergencyType) || EMERGENCY_TYPES[0];
  const step: RouteStep | undefined = route.steps[activeStepIndex] || route.steps[0];
  const remainingDist = snapshot ? snapshot.remainingFt : Math.max(0, Math.round(route.totalDistFt * (1 - walkProgress)));
  const remainingSec = snapshot ? snapshot.remainingSec : Math.max(0, Math.round(route.estWalkSec * (1 - walkProgress)));
  const liveFloor = snapshot?.floor || step?.floorLabel || "";
  const tTag = simTimeSec !== undefined ? `T+${formatMinSec(simTimeSec)}` : "";

  let bannerClass =
    emInfo.severity === "critical"
      ? "vphone-alert vphone-alert-critical"
      : emInfo.severity === "warn"
        ? "vphone-alert vphone-alert-warn"
        : "vphone-alert vphone-alert-normal";

  let bannerTitle =
    emergencyType === "none"
      ? route.fn === "pass"
        ? "PIERCE PASS · OFFLINE CHECK-IN READY"
        : route.partnerName
          ? `MEETUP GUIDANCE · ${route.partnerName.toUpperCase()}`
          : "NORMAL GUIDANCE · CLEAR CORRIDORS"
      : route.rerouted
        ? `REROUTED AROUND ${emInfo.shortLabel.toUpperCase()} · ${hazard.label.toUpperCase()}`
        : `${emInfo.shortLabel.toUpperCase()} ACTIVE · ${hazard.label.toUpperCase()}`;

  if (snapshot && simTimeSec !== undefined) {
    if (snapshot.safe) {
      bannerClass = "vphone-alert vphone-alert-safe";
      bannerTitle = `${tTag} · ✓ ${route.fn === "guidance" ? "SAFE AT MUSTER" : "ARRIVED AT DESTINATION"}`;
    } else if (emergencyType !== "none") {
      if (snapshot.activeEvent.kind === "alert") {
        bannerTitle = `${tTag} · REROUTED AROUND ${emInfo.shortLabel.toUpperCase()}`;
      } else if (snapshot.activeEvent.kind === "stairs") {
        bannerClass = "vphone-alert vphone-alert-blue";
        bannerTitle = `${tTag} · CLEAR STAIRWELL · ${liveFloor.toUpperCase()}`;
      } else if (snapshot.activeEvent.id === "b-bypass") {
        bannerClass = "vphone-alert vphone-alert-blue";
        bannerTitle = `${tTag} · BYPASSING HAZARD ZONE · ${liveFloor.toUpperCase()}`;
      } else if (snapshot.activeEvent.kind === "muster") {
        bannerClass = "vphone-alert vphone-alert-blue";
        bannerTitle = `${tTag} · APPROACHING MUSTER · ${liveFloor.toUpperCase()}`;
      } else {
        bannerClass = "vphone-alert vphone-alert-blue";
        bannerTitle = `${tTag} · ${snapshot.status.toUpperCase()} · ${liveFloor.toUpperCase()}`;
      }
    } else {
      bannerTitle = `${tTag} · ${snapshot.status.toUpperCase()} · ${liveFloor.toUpperCase()}`;
    }
  }

  return (
    <div
      className="vphone-shell"
      aria-label="Virtual smartphone showing Pierce live phone guidance"
      data-sim-time={simTimeSec?.toFixed(2)}
      data-phone-floor={liveFloor}
      data-phone-status={snapshot?.status ?? ""}
      data-phone-remaining-ft={remainingDist}
      data-phone-remaining-sec={remainingSec}
      data-phone-step={activeStepIndex}
      data-encounter-state={
        encounters.some((e) => encounterAlerts[e.id]?.state === "acknowledged")
          ? "acknowledged"
          : encounters.some((e) => encounterAlerts[e.id]?.state === "sent")
            ? "sent"
            : "idle"
      }
    >
      <div className="vphone-bezel">
        <div className="vphone-statusbar">
          <span className="mono">9:41</span>
          <div className="vphone-island" aria-hidden="true" />
          <span className="mono">100%</span>
        </div>

        <div className="vphone-offline-pill">
          <span className="vphone-dot" />
          <span>100% OFFLINE · ZERO MICROPHONES</span>
        </div>

        <div className="vphone-screen">
          {simTimeSec !== undefined && snapshot ? (
            <div className={"vphone-live" + (snapshot.safe ? " is-safe" : "")}>
              <div className="vphone-live-top">
                <strong>Your Phone</strong>
                <span className={"device-time mono " + (playing ? "is-playing" : "is-paused")}>
                  T+{formatMinSec(simTimeSec)} · {playing ? "PLAYING" : "PAUSED"}
                </span>
              </div>
              <div className="vphone-live-status">{snapshot.status}</div>
              <div className="vphone-live-location">
                <span>Current location</span>
                <strong>{snapshot.floor} · {snapshot.location}</strong>
              </div>
            </div>
          ) : null}

          {groupBlue && groupRed ? <GroupPhone blue={groupBlue} red={groupRed} /> : null}

          <div className={bannerClass}>
            <div className="vphone-alert-title">{bannerTitle}</div>
            {snapshot?.safe ? (
              <div className="vphone-alert-sub">Verified offline arrival at {route.targetLabel} · 0 ft remaining</div>
            ) : route.avoidedElevator ? (
              <div className="vphone-alert-sub">Elevators disabled — clear stairwell route enforced</div>
            ) : route.meetupRedirected && route.redirectReason ? (
              <div className="vphone-alert-sub">{route.redirectReason}</div>
            ) : emergencyType !== "none" ? (
              <div className="vphone-alert-sub">Blue safe path verified offline around {hazard.label}</div>
            ) : (
              <div className="vphone-alert-sub">Destination: {route.targetLabel}</div>
            )}
          </div>

          {encounters.length > 0 ? (() => {
            const unalerted = encounters.filter((e) => !encounterAlerts[e.id] || encounterAlerts[e.id].state === "idle");
            const alerted = encounters.filter((e) => encounterAlerts[e.id] && encounterAlerts[e.id].state !== "idle");
            // Pick the unalerted encounter closest to or reached by simTimeSec
            const nextToAlert =
              unalerted.find((e) => simTimeSec !== undefined && simTimeSec >= e.encounterTimeSec - 2) ?? unalerted[0];

            return (
              <div className="vphone-assist-stack">
                {nextToAlert ? (
                  <div
                    className={
                      "vphone-assist-prompt" +
                      (simTimeSec !== undefined && simTimeSec >= nextToAlert.encounterTimeSec - 2 ? " is-reached" : "")
                    }
                  >
                    <div className="vphone-assist-kicker">
                      {simTimeSec !== undefined && simTimeSec >= nextToAlert.encounterTimeSec - 2
                        ? "ENCOUNTER REACHED · 1-TAP OFFLINE ASSIST"
                        : `MID-ROUTE ENCOUNTER (${encounters.length} SCHEDULED)`}
                    </div>
                    <div className="vphone-assist-loc">
                      {nextToAlert.venueSpot} · T+{formatMinSec(nextToAlert.encounterTimeSec)}
                    </div>
                    <button
                      type="button"
                      className="vphone-assist-btn"
                      data-testid="phone-alert-responders-btn"
                      onClick={() => onSendEncounterAlert?.(nextToAlert.id)}
                    >
                      Alert Responders: {nextToAlert.shortLabel}
                    </button>
                    {unalerted.length > 1 ? (
                      <div className="vphone-assist-more">
                        {unalerted
                          .filter((e) => e.id !== nextToAlert.id)
                          .map((other) => (
                            <button
                              key={other.id}
                              type="button"
                              className="vphone-assist-mini-btn"
                              onClick={() => onSendEncounterAlert?.(other.id)}
                            >
                              + Alert: {other.shortLabel} (T+{formatMinSec(other.encounterTimeSec)})
                            </button>
                          ))}
                      </div>
                    ) : null}
                    <div className="vphone-assist-sub">
                      Single tap · Local-first mesh · Zero typing · Zero voice needed
                    </div>
                  </div>
                ) : null}

                {alerted.map((enc) => {
                  const info = encounterAlerts[enc.id];
                  const isConfirmed = info?.state === "acknowledged";
                  return (
                    <div
                      key={enc.id}
                      className={"vphone-assist-sent" + (isConfirmed ? " is-confirmed" : "")}
                      data-testid="phone-alert-sent-card"
                    >
                      <div className="vphone-assist-sent-head">
                        <strong>
                          ✓ HELP ALERT SENT · T+
                          {formatMinSec(info?.timeSec ?? simTimeSec ?? enc.encounterTimeSec)}
                        </strong>
                        {onResetEncounterAlert ? (
                          <button
                            type="button"
                            className="vphone-assist-reset"
                            onClick={() => onResetEncounterAlert(enc.id)}
                          >
                            Reset Alert
                          </button>
                        ) : null}
                      </div>
                      <div className="vphone-assist-report">
                        <strong>{enc.phoneReport}</strong>
                        <span>Local-First Mesh · Zero Voice Needed</span>
                      </div>
                      <div className={"vphone-assist-status" + (isConfirmed ? " is-confirmed" : "")}>
                        {isConfirmed
                          ? `✓ Responder Confirmed En Route · ${enc.responderTeam} (${enc.etaText})`
                          : `${enc.responderTeam} Dispatched · ${enc.etaText}`}
                      </div>
                      <div className="vphone-assist-guidance">{enc.phoneGuidance}</div>
                      <div className="vphone-assist-compliance">
                        Advisory coordination · Never auto-dials 911 — call 911 directly if able.
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })() : null}

          {route.fn === "pass" ? (
            <div className={`vphone-pass-card ${passVerified ? "is-verified" : ""}`}>
              <div className="vphone-pass-top">
                <div>
                  <div className="vphone-pass-kicker">PIERCE PASS · OFFLINE TOKEN</div>
                  <div className="vphone-pass-code mono">{route.passCode || "TIL-PASS-4092"}</div>
                </div>
                <div className="vphone-pass-qr" aria-hidden="true">
                  <svg viewBox="0 0 28 28" width="42" height="42">
                    <rect width="28" height="28" fill="#f9f6f0" />
                    <rect x="2" y="2" width="8" height="8" fill="#1c222c" />
                    <rect x="4" y="4" width="4" height="4" fill="#f9f6f0" />
                    <rect x="18" y="2" width="8" height="8" fill="#1c222c" />
                    <rect x="20" y="4" width="4" height="4" fill="#f9f6f0" />
                    <rect x="2" y="18" width="8" height="8" fill="#1c222c" />
                    <rect x="4" y="20" width="4" height="4" fill="#f9f6f0" />
                    <rect x="12" y="4" width="4" height="4" fill="#1D4ED8" />
                    <rect x="12" y="12" width="6" height="6" fill="#1c222c" />
                    <rect x="20" y="14" width="6" height="4" fill="#1c222c" />
                    <rect x="14" y="20" width="4" height="6" fill="#1D4ED8" />
                    <rect x="20" y="20" width="6" height="6" fill="#1c222c" />
                  </svg>
                </div>
              </div>
              <div className="vphone-pass-role">{route.passRole}</div>
              <div className="vphone-pass-detail">{route.passDetail}</div>
              <button
                type="button"
                className="vphone-pass-btn"
                onClick={() => setPassVerified((v) => !v)}
              >
                {passVerified ? "✓ Verified Offline · Accounted For" : "Simulate Offline Check-In / Release"}
              </button>
            </div>
          ) : null}

          {step ? (
            <div className="vphone-maneuver">
              <div className="vphone-maneuver-icon">
                <ManeuverArrow icon={step.icon} />
              </div>
              <div className="vphone-maneuver-body">
                <div className="vphone-maneuver-meta">
                  <span className="vphone-floor-tag">{liveFloor || step.floorLabel}</span>
                  <span className="mono">
                    Step {activeStepIndex + 1}/{route.steps.length}
                  </span>
                </div>
                <div className="vphone-maneuver-text">{snapshot ? snapshot.instruction : step.instruction}</div>
                <div className="vphone-maneuver-dist mono">
                  {snapshot?.safe
                    ? "0 ft · Arrived"
                    : `${snapshot ? snapshot.stepRemainingFt : step.distanceFt} ft to next waypoint`}
                </div>
              </div>
            </div>
          ) : (
            <div className="vphone-maneuver">
              <div className="vphone-maneuver-body">
                <div className="vphone-maneuver-text">You are already at {route.targetLabel}.</div>
              </div>
            </div>
          )}

          <div className="vphone-compare">
            <div className="vphone-cmp-red">
              <span>Without Pierce</span>
              <strong className="mono">{formatWalkTime(route.metrics.individualWithoutSec)}</strong>
            </div>
            <div className="vphone-cmp-blue">
              <span>With Pierce</span>
              <strong className="mono">{formatWalkTime(route.metrics.individualWithSec)}</strong>
            </div>
            <div className="vphone-cmp-save">
              <span>Faster</span>
              <strong className="mono">−{route.metrics.individualSavedPct}%</strong>
            </div>
          </div>

          <div className="vphone-summary">
            <div>
              <div className="vphone-sum-label">Remaining</div>
              <div className="vphone-sum-val mono">{remainingDist} ft</div>
            </div>
            <div>
              <div className="vphone-sum-label">Est. left</div>
              <div className="vphone-sum-val mono">{formatWalkTime(remainingSec)}</div>
            </div>
            <div>
              <div className="vphone-sum-label">Route</div>
              <div className="vphone-sum-val" style={{ color: snapshot?.safe ? "#047857" : "#1D4ED8" }}>
                {snapshot?.safe ? "Safe" : "Blue Clear"}
              </div>
            </div>
          </div>

          {route.partnerName ? (
            <div className="vphone-partner">
              <span className="vphone-partner-dot" />
              <div>
                <strong>{route.partnerName}</strong> · <span className="mono">{remainingDist} ft</span> away
                <div className="vphone-partner-sub">
                  {route.meetupRedirected
                    ? `Rerouted to safe rendezvous: ${route.targetLabel}`
                    : `Verified rendezvous at ${route.targetLabel}`}
                </div>
              </div>
            </div>
          ) : null}

          <div className="vphone-steps-head">Upcoming Steps</div>
          <ol className="vphone-steps">
            {route.steps.map((s, idx) => {
              const isDone = !!snapshot?.safe || idx < activeStepIndex;
              const isActive = !snapshot?.safe && idx === activeStepIndex;
              return (
                <li key={`${s.fromId}-${s.toId}-${idx}`}>
                  <button
                    type="button"
                    className={`vphone-step-btn ${isActive ? "is-active" : ""} ${isDone ? "is-done" : ""}`}
                    onClick={() => onSelectStep(idx)}
                  >
                    <span className="vphone-step-num mono">{isDone ? "✓" : idx + 1}</span>
                    <span className="vphone-step-copy">
                      <span>{s.instruction}</span>
                      <small className="mono">
                        {s.floorLabel} · {s.distanceFt} ft
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="vphone-compliance">
            <div>
              Pending final Apple approval, the app will deliver Critical Alerts even in Silent Mode or Do Not Disturb.
            </div>
            <div>
              Offline-capable guidance. Never auto-dials 911; call emergency services directly if safe to do so. Illustrative interactive simulation.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
