"use client";

import { useState, type ReactNode } from "react";
import benchmark from "@/lib/pierce-build36-benchmark.json";
import field from "@/lib/pierce-build36-field.json";
import { SimulatedDataNotice } from "@/components/PierceBuild36Gallery";
import type { EnvironmentId } from "@/lib/buildingGraph";
import "@/app/venue-benchmark.css";

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 10 });

export type MultiVenueMetric = { key: string; label: string; value: number; unit: string };
export type MultiVenueData = {
  label: string;
  totalScenarios: number;
  configuration: string;
  metrics: MultiVenueMetric[];
  note: string;
};
export type StageBenchmarkData = Partial<Record<EnvironmentId, MultiVenueData>>;

type MonteCarloId = keyof typeof benchmark.venues;
type Selection = EnvironmentId | "harborview";

const monteCarlo: Partial<Record<Selection, MonteCarloId>> = {
  ship: "ocean-voyager",
  museum: "horizon-science-museum",
  daycare: "starlight-fun-center",
  harborview: "harborview-district",
};

const options: { id: Selection; label: string }[] = [
  { id: "building", label: "High-Rise" },
  { id: "arena", label: "Stadium" },
  { id: "hospital", label: "Hospital" },
  { id: "ship", label: "Ship" },
  { id: "museum", label: "Museum" },
  { id: "daycare", label: "Daycare" },
  { id: "harborview", label: "Harborview" },
];

export function MonteCarloBenchmarkCard({ id, footer }: { id: MonteCarloId; footer?: ReactNode }) {
  const v = benchmark.venues[id];
  return (
    <>
      <h3>{v.name}</h3>
      <p className="b36-small">{fmt(v.scenarios)} scenarios · {fmt(v.simulated_stars)} simulated Stars</p>
      <div className="vb-columns">
        <table>
          <caption>Clearance time (seconds)</caption>
          <thead><tr><th scope="col">Metric</th><th scope="col">Baseline</th><th scope="col">Pierce Thru</th><th scope="col">Reduction</th></tr></thead>
          <tbody>
            {([
              ["mean", "Mean"], ["p50", "Median"], ["p95", "95th pct."], ["p99", "99th pct."],
            ] as const).map(([key, label]) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td>{fmt(v.clearance_time_sec.baseline[key])}</td>
                <td>{fmt(v.clearance_time_sec.pierce_thru[key])}</td>
                <td>{fmt(v.clearance_time_reduction_pct[key])}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="b36-bench-details">
          <div><dt>Hazard exposure reduction</dt><dd>{fmt(v.hazard_exposure.reduction_pct)}%</dd></div>
          <div><dt>Bottleneck saturation reduction</dt><dd>{fmt(v.bottleneck_saturation.reduction_pct)}%</dd></div>
          <div><dt>Life-signs detection · Baseline</dt><dd>{fmt(v.life_signs.baseline_detection_rate_pct)}%</dd></div>
          <div><dt>Life-signs detection · Pierce</dt><dd>{fmt(v.life_signs.detection_rate_pct)}%</dd></div>
          <div><dt>Flagged to responders · Pierce</dt><dd>{fmt(v.life_signs.responder_flag_rate_pct)}%</dd></div>
        </dl>
      </div>
      {footer}
    </>
  );
}

function metricValue(m: MultiVenueMetric) {
  if (m.unit === "percent") return fmt(m.value) + "%";
  if (m.unit === "minutes") return fmt(m.value) + " min";
  if (m.unit === "meters") return fmt(m.value) + " m";
  return fmt(m.value) + " " + m.unit;
}

function Card({ env, multi, hidden = false }: { env: Selection; multi?: MultiVenueData; hidden?: boolean }) {
  const mc = monteCarlo[env];
  let body: ReactNode = null;
  let dataset = "";
  if (mc) {
    dataset = mc;
    let footer: ReactNode = (
      <p className="b36-small vb-footer">
        From the {fmt(benchmark.total_scenarios)}-scenario Monte Carlo benchmark.
      </p>
    );
    if (env === "ship") {
      footer = (
        <p className="b36-small vb-footer">
          Separate anonymized field-test data: the final analysis batch of the December 2026 cruise trial recorded {fmt(field.sessions)} sessions and {fmt(field.hours)} summed recording hours. Improved deck accuracy from that trial is in-sample.{" "}
          <a href="#field-testing">View field testing →</a>
        </p>
      );
    } else if (env === "daycare") {
      footer = (
        <p className="b36-small vb-footer">
          Family-venue reference from the {fmt(benchmark.total_scenarios)}-scenario Monte Carlo benchmark. These results are for the synthetic Starlight Family Fun Center, not a daycare-specific simulation.
        </p>
      );
    } else if (env === "harborview") {
      footer = (
        <p className="b36-small vb-footer">
          Harborview District is a separate synthetic district in the {fmt(benchmark.total_scenarios)}-scenario Monte Carlo benchmark. It does not have its own 3D view in this stage.
        </p>
      );
    }
    body = <MonteCarloBenchmarkCard id={mc} footer={footer} />;
  } else if (multi) {
    dataset = env === "arena" ? "stadium" : env === "hospital" ? "hospital_unseen_venue_with_additional_stress" : "six_venue_aggregate";
    body = (
      <>
        <h3>{multi.label}</h3>
        <p className="b36-small">{fmt(multi.totalScenarios)}-scenario multi-venue simulation · configuration {multi.configuration}</p>
        <dl className="b36-bench-details vb-multi">
          {multi.metrics.map((m) => (
            <div key={m.key} data-metric={m.key}><dt>{m.label}</dt><dd>{metricValue(m)}</dd></div>
          ))}
        </dl>
        <p className="b36-small vb-footer">{multi.note}</p>
      </>
    );
  }

  return (
    <article className="b36-bench-card vb-card" data-testid={hidden ? undefined : "benchmark-" + dataset} data-venue={env} data-dataset={dataset}>
      {body}
    </article>
  );
}

export function VenueBenchmark({ active, data, revision, onSelect }: {
  active: EnvironmentId;
  data: StageBenchmarkData;
  revision: number;
  onSelect: (id: EnvironmentId) => void;
}) {
  const sync = active + ":" + revision;
  const [choice, setChoice] = useState<{ sync: string; value: Selection }>({ sync, value: active });
  let selected = choice.value;
  if (choice.sync !== sync) {
    selected = active;
    setChoice({ sync, value: active });
  }

  const choose = (id: Selection) => {
    if (id === "harborview") {
      setChoice({ sync, value: "harborview" });
    } else {
      setChoice({ sync, value: id });
      if (id !== active) onSelect(id);
    }
  };

  return (
    <div className="vb-wrap" id="active-venue-benchmark" data-testid="active-venue-benchmark" data-active-venue={active} data-selected-data={selected}>
      <div className="b36-panel vb-panel">
        <div className="vb-selector" role="group" aria-label="Choose venue benchmark data">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              data-benchmark-select={o.id}
              aria-pressed={selected === o.id}
              onClick={() => choose(o.id)}
            >
              {o.label}
            </button>
          ))}
        </div>
        {/* Invisible copies reserve the same space for every dataset; only the selected one is visible. */}
        <div className="vb-stack">
          {options.map(({ id }) => {
            const visible = id === selected;
            return (
              <div key={id} className={"vb-slot" + (visible ? "" : " vb-slot-hidden")} aria-hidden={visible ? undefined : true} inert={!visible}>
                <Card env={id} multi={id === "harborview" ? undefined : data[id]} hidden={!visible} />
              </div>
            );
          })}
        </div>
        <SimulatedDataNotice />
      </div>
    </div>
  );
}
