"use client";

import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import benchmark from "@/lib/pierce-build36-benchmark.json";
import type { EnvironmentId, ScenarioMetrics } from "@/lib/buildingGraph";
import type { GroupSimulation } from "@/lib/groupSim";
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

export function ScenarioEstimates({ envId, metrics, group }: {
  envId: EnvironmentId;
  metrics: ScenarioMetrics;
  group: GroupSimulation;
}) {
  const clearBase = Math.max(0, Math.round(metrics.facilityWithoutMin * 60));
  const clearPierce = Math.max(0, Math.round(metrics.facilityWithMin * 60));
  const meetBase = Math.max(0, Math.round(group.redFinish));
  const meetPierce = Math.max(0, Math.round(group.blueFinish));
  const totalBase = clearBase + meetBase;
  const totalPierce = clearPierce + meetPierce;
  const improvement = totalBase > 0 ? Math.round(((totalBase - totalPierce) / totalBase) * 100) : 0;
  const venue = envId === "ship" ? "ship" : envId === "arena" ? "stadium" : "building";
  const simulations = benchmark.total_scenarios.toLocaleString("en-US");

  const render = (name: string, c0: number, m0: number, c1: number, m1: number, pct: number, live: boolean) => (
    <div className={live ? "se-content" : "se-content se-reserve"} aria-hidden={live ? undefined : true} inert={!live}>
      <p className="se-line" data-testid={live ? "scenario-estimate-baseline" : undefined}>
        Given this scenario, we estimate <Time sec={c0} kind="baseline" /> to clear the entire {name} and{" "}
        <Time sec={m0} kind="baseline" /> to meet up with you and your Constellation.
      </p>
      <p className="se-line" data-testid={live ? "scenario-estimate-pierce" : undefined}>
        With Pierce and {simulations} simulations, the time is estimated to <Time sec={c1} kind="pierce" /> to clear and{" "}
        <Time sec={m1} kind="pierce" /> to reunite —{" "}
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
            title="Simulated data and illustrative estimates"
            label="Read the simulated data and illustrative estimate disclaimer"
            testId="scenario-estimate-disclaimer"
          >
            <p><strong>Simulated data on simulated buildings and vessels.</strong>{" "}
              The interactive 3D venues, architectural models, app screenshots, and Monte Carlo figures represent simulated data on simulated buildings and vessels for demonstration and engineering evaluation only. They are not live building feeds or guaranteed emergency outcomes. Always follow official instructions from venue staff, vessel crew, and emergency responders. No third-party affiliation or endorsement is implied.</p>
            <p>These times are illustrative estimates for the active interactive scenario, shown as minutes:seconds. The first line shows the estimate without Pierce. Full-venue clearance comes from the interactive facility model, including the modeled delays for placed and stacked emergencies. The Constellation time is when the last group member reaches the scenario destination in the group timeline.</p>
            <p>The separate {simulations}-scenario Monte Carlo benchmark is shown in the venue benchmark panel. Its aggregate results are not a direct measurement of this individual interactive scenario. Overall improvement is the percentage reduction in the sum of the displayed clearance and Constellation times.</p>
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
