import benchmark from "@/lib/pierce-build36-benchmark.json";
import field from "@/lib/pierce-build36-field.json";
import { SimulatedDataNotice } from "@/components/PierceBuild36Gallery";
import { PierceBuild36Lookup } from "@/components/PierceBuild36Lookup";

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 10 });
const venues = Object.entries(benchmark.venues);
const buckets = benchmark.lookup_buckets as Record<string, number>;

export function PierceBuild36Validation() {
  return (
    <>
      <section className="section b36-section" id="monte-carlo-benchmark" aria-labelledby="monte-carlo-heading">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">Anonymized simulation benchmark data</div>
            <h2 id="monte-carlo-heading">{fmt(benchmark.total_scenarios)} simulated scenarios. Four synthetic venues.</h2>
            <p className="lede">A Monte Carlo benchmark comparing baseline routing with Pierce Thru. Both strategies use the same sampled scenarios.</p>
          </div>
          <div className="b36-stats b36-stats-4">
            <div><div className="b36-value">{fmt(benchmark.total_scenarios)}</div><div className="b36-label">Total simulated scenarios</div></div>
            <div><div className="b36-value">{fmt(benchmark.scenarios_per_venue)}</div><div className="b36-label">Scenarios per venue</div></div>
            <div><div className="b36-value">{fmt(benchmark.wall_clock_sec)} s</div><div className="b36-label">Total benchmark time on {benchmark.threads} threads</div></div>
            <div><div className="b36-value">{fmt(benchmark.lookup_total)}</div><div className="b36-label">Precomputed response buckets</div></div>
          </div>

          <div className="b36-benchmark-grid">
            {venues.map(([id, v]) => (
              <article className="b36-panel b36-bench-card" key={id} data-testid={"benchmark-" + id}>
                <h3>{v.name}</h3>
                <p className="b36-small">{fmt(v.scenarios)} scenarios · {fmt(v.simulated_stars)} simulated Stars</p>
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
              </article>
            ))}
          </div>

          <details className="b36-details">
            <summary>Benchmark definitions and measurement notes</summary>
            <dl>
              <div><dt>Clearance time</dt><dd>{benchmark.definitions.clearance_time}</dd></div>
              <div><dt>Percentiles</dt><dd>{benchmark.definitions.percentiles}</dd></div>
              <div><dt>Hazard exposure</dt><dd>{benchmark.definitions.hazard_exposure}</dd></div>
              <div><dt>Hazard exposure reduction</dt><dd>{benchmark.definitions.hazard_avoided_pct}</dd></div>
              <div><dt>Bottleneck saturation</dt><dd>{benchmark.definitions.bottleneck_saturation}</dd></div>
              <div><dt>Life signs</dt><dd>{benchmark.definitions.life_signs}</dd></div>
              <div><dt>Benchmark time</dt><dd>{benchmark.definitions.wall_clock} Scenario execution time: {fmt(benchmark.simulation_wall_clock_sec)} s.</dd></div>
            </dl>
          </details>
          <p className="b36-small b36-detection-note">{benchmark.definitions.life_signs}</p>
          <SimulatedDataNotice />
          <PierceBuild36Lookup venues={venues.map(([id, v]) => ({ id, name: v.name, count: buckets[id] }))} total={benchmark.lookup_total} />
        </div>
      </section>

      <section className="section b36-section" id="field-testing" aria-labelledby="field-testing-heading">
        <div className="shell">
          <div className="section-head">
            <div className="kicker">{field.display_label} · December 2026</div>
            <h2 id="field-testing-heading">{field.title}</h2>
            <p className="lede">An independent research trial aboard a commercial cruise vessel. {field.anonymization}</p>
          </div>
          <div className="b36-field-grid">
            <article className="b36-panel b36-field-card">
              <div className="kicker">Final analysis batch · December 25–27, 2026</div>
              <h3>Recordings from the vessel</h3>
              <div className="b36-field-stats">
                <div><div className="b36-value">{fmt(field.sessions)}</div><div className="b36-label">Recording sessions</div></div>
                <div><div className="b36-value">{fmt(field.hours)}</div><div className="b36-label">Summed recording hours across phones</div></div>
                <div><div className="b36-value">{fmt(field.phones)}</div><div className="b36-label">Phones</div></div>
              </div>
              <ul>{field.final_limitations.map((l) => <li key={l}>{l}</li>)}</ul>
            </article>
            <article className="b36-panel b36-field-card">
              <div className="kicker">Offline replay · December 24–25, 2026</div>
              <h3>Deck accuracy, tuned on the same data</h3>
              <div className="b36-field-stats">
                <div><div className="b36-value">{fmt(field.baseline_a)}%</div><div className="b36-label">Earlier accuracy · Participant A</div></div>
                <div><div className="b36-value">{fmt(field.improved_a)}%</div><div className="b36-label">Improved accuracy · Participant A</div></div>
                <div><div className="b36-value">{fmt(field.improved_b)}%</div><div className="b36-label">Improved accuracy · Participant B</div></div>
              </div>
              <ul>{field.replay_limitations.map((l) => <li key={l}>{l}</li>)}</ul>
            </article>
          </div>
          <details className="b36-details">
            <summary>Additional replay results</summary>
            <div className="b36-table-wrap">
              <table>
                <thead><tr><th scope="col">Daytime deck changes</th><th scope="col">Earlier</th><th scope="col">Improved</th><th scope="col">Total changes</th></tr></thead>
                <tbody>
                  {field.changes.map((c) => (
                    <tr key={c.participant}><th scope="row">Participant {c.participant}</th><td>{fmt(c.earlier)}</td><td>{fmt(c.improved)}</td><td>{fmt(c.total)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="b36-small">False deck changes in improved replay: {fmt(field.false_changes)}.</p>
          </details>
          <p className="b36-small b36-detection-note">Anonymized field-test data, separate from the simulated benchmarks above. Pierce is designed to assist responders and operators. Field-test results do not predict or assure the outcome of any real incident. No third-party affiliation or endorsement is implied. Always follow the vessel crew and the vessel&apos;s official emergency instructions.</p>
        </div>
      </section>
    </>
  );
}
