"use client";

import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import type { EmergencyType, EnvironmentConfig, EnvironmentId, FacilityConfig, ScenarioMetrics } from "@/lib/buildingGraph";
import type { EmergencyIconId } from "@/lib/emergencyCatalog";
import type { GroupSimulation } from "@/lib/groupSim";
import { lookupScenario120m, useVenueSim120m } from "@/lib/venueSim120m";
import "@/app/scenario-estimates.css";

function clock(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function Time({ sec, kind }: { sec: number; kind: "baseline" | "pierce" }) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return (
    <strong className={"se-time se-" + kind} title={`${m} min ${s} sec`}>
      {clock(sec)}
    </strong>
  );
}

const VENUE_NOUN: Record<EnvironmentId, string> = {
  building: "building",
  ship: "ship",
  arena: "stadium",
  hospital: "hospital",
  museum: "museum",
  daycare: "facility",
};

function mapLegacyEmergency(em: EmergencyType): EmergencyIconId | "none" {
  if (em === "fire") return "fire";
  if (em === "medical") return "medical";
  if (em === "threat") return "security";
  if (em === "structural") return "structural";
  return "none";
}

export function ScenarioEstimates({
  envId,
  env,
  facilityConfig,
  metrics,
  group,
  activeTray,
  emergencyType,
}: {
  envId: EnvironmentId;
  env: EnvironmentConfig;
  facilityConfig: FacilityConfig;
  metrics: ScenarioMetrics;
  group: GroupSimulation;
  activeTray?: { kind: EmergencyIconId; nodeId: string }[];
  emergencyType: EmergencyType;
}) {
  const sim120m = useVenueSim120m();
  const primaryItem = activeTray && activeTray.length > 0 ? activeTray[0] : null;
  const primaryKind: EmergencyIconId | "none" = primaryItem ? primaryItem.kind : mapLegacyEmergency(emergencyType);
  const stackCount = activeTray && activeTray.length > 0 ? activeTray.length : primaryKind === "none" ? 0 : 1;
  const groupSize = Math.max(1, group.members.length);

  const matched = lookupScenario120m(sim120m, {
    envId,
    env,
    facilityConfig,
    primaryKind,
    primaryNodeId: primaryItem?.nodeId,
    stackCount,
    groupSize,
  });

  const clearBase = matched ? matched.clearBaseSec : Math.max(0, Math.round(metrics.facilityWithoutMin * 60));
  const clearPierce = matched ? matched.clearPierceSec : Math.max(0, Math.round(metrics.facilityWithMin * 60));
  const meetBase = matched ? matched.meetBaseSec : Math.max(0, Math.round(group.redFinish));
  const meetPierce = matched ? matched.meetPierceSec : Math.max(0, Math.round(group.blueFinish));
  const totalBase = clearBase + meetBase;
  const totalPierce = clearPierce + meetPierce;
  const improvement = matched
    ? matched.improvementPct
    : totalBase > 0
      ? Math.round(((totalBase - totalPierce) / totalBase) * 100)
      : 0;

  const venue = VENUE_NOUN[envId] ?? "building";
  const totalSims = (matched?.totalTrials ?? 120_000_000).toLocaleString("en-US");
  const bucketTrials = matched ? matched.bucketTrials.toLocaleString("en-US") : null;

  const render = (name: string, c0: number, m0: number, c1: number, m1: number, pct: number, live: boolean) => (
    <div className={live ? "se-content" : "se-content se-reserve"} aria-hidden={live ? undefined : true} inert={!live}>
      <p className="se-line" data-testid={live ? "scenario-estimate-baseline" : undefined}>
        Given this scenario, we estimate <Time sec={c0} kind="baseline" /> to clear the entire {name} and{" "}
        <Time sec={m0} kind="baseline" /> to meet up with you and your Constellation.
      </p>
      <p className="se-line" data-testid={live ? "scenario-estimate-pierce" : undefined}>
        With Pierce across {totalSims} simulations (over 100M run), the time is estimated to{" "}
        <Time sec={c1} kind="pierce" /> to clear and <Time sec={m1} kind="pierce" /> to reunite —{" "}
        {pct > 0 ? (
          <>{[8, 11, 18].includes(pct) || (pct >= 80 && pct <= 89) ? "an" : "a"} <strong className="se-time se-pierce" data-testid={live ? "scenario-estimate-improvement" : undefined}>{pct}%</strong> overall improvement!</>
        ) : pct < 0 ? (
          <><strong className="se-time se-baseline">{Math.abs(pct)}%</strong> longer overall.</>
        ) : (
          <>no overall change.</>
        )}
      </p>
      <p className="se-tagline">
        In an emergency, even seconds count. We can help you save minutes!
        {live && (
          <CompactDisclaimer
            asteriskOnly
            className="se-disclaimer"
            summary="Simulated data"
            title="Simulated data and 120,000,000-trial Monte Carlo estimates"
            label="Read the simulated data and Monte Carlo estimate disclaimer"
            testId="scenario-estimate-disclaimer"
          >
            <p><strong>Simulated data on simulated buildings and vessels.</strong>{" "}
              The interactive 3D venues, architectural models, app screenshots, and 120,000,000-trial Monte Carlo figures represent simulated data on simulated buildings and vessels for demonstration and engineering evaluation only. They are not live building feeds or guaranteed emergency outcomes. Always follow official instructions from venue staff, vessel crew, and emergency responders. No third-party affiliation or endorsement is implied.</p>
            <p>When you select a venue and place or stack an emergency on any floor or zone, these times pull directly from our audited {totalSims}-trial Monte Carlo simulation suite (20,000,000 deterministic trials per 3D venue model{bucketTrials ? `, including ${bucketTrials} trials matched to this exact scenario bucket` : ""}), matching the active venue, emergency type, placement floor/zone band, stacked hazards, and Constellation size.</p>
            <p>Overall improvement is the percentage reduction in the sum of the displayed full-venue clearance and Constellation meetup times.</p>
          </CompactDisclaimer>
        )}
      </p>
    </div>
  );

  return (
    <section
      className="scenario-estimates"
      aria-label="Estimated scenario times in minutes and seconds"
      data-testid="scenario-estimates"
      data-venue={envId}
      data-sim-source={matched ? "120m-lookup" : "fallback"}
      data-sim-total={matched ? matched.totalTrials : 120000000}
      data-sim-emergency={matched ? matched.emergencyKey : primaryKind}
      data-sim-band={matched ? matched.zoneBand : -1}
      data-sim-bucket-trials={matched ? matched.bucketTrials : 0}
      data-clear-baseline={clearBase}
      data-clear-pierce={clearPierce}
      data-meet-baseline={meetBase}
      data-meet-pierce={meetPierce}
    >
      <span className="se-unit">Estimated times (min:sec)</span>
      <div className="se-stack">
        {render(venue, clearBase, meetBase, clearPierce, meetPierce, improvement, true)}
        {render("building", 8888, 888, 8888, 888, 88, false)}
      </div>
    </section>
  );
}
