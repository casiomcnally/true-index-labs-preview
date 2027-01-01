import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import benchmark from "@/lib/pierce-build36-benchmark.json";
import field from "@/lib/pierce-build36-field.json";
import { SimulatedDataNotice } from "@/components/PierceBuild36Gallery";
import { AdditionalBenchmarkData } from "@/components/AdditionalBenchmarkData";

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 10 });
const venues = Object.entries(benchmark.venues);
const buckets = benchmark.lookup_buckets as Record<string, number>;

export function FieldTestingCompact() {
  return (
    <section className="til-minimal-proof" id="field-testing" aria-label="Real-world field testing" data-testid="field-testing-compact">
      <div className="shell til-minimal-proof-inner">
        <p className="til-minimal-proof-line">
          <strong>Real-life tested across multiple devices on land and at sea</strong> — 152+ hours of real-world data and 30M+ data points powering 120M+ simulations.{" "}
          <CompactDisclaimer
            summary="Verified land & sea field-test breakdown"
            title="Real-World Multi-Device Field Data & Simulations"
            asteriskOnly
            label="Real-world field-test data details"
            testId="field-testing-trigger"
          >
            <p>
              <strong>Real-world multi-device field data (land &amp; sea):</strong> Over 152 hours of non-overlapping multi-device recordings collected through January 1, 2027, summed across phones. The earlier recordings, through December 27, 2026, included 69.59 summed hours / 24.94M sample epochs across 4 phones in the final sea-to-port batch and 14+ hours / 5.06M sample epochs across multi-phone land and port trials. Those earlier recordings provided over 30 million 100 Hz motion sample epochs plus 107,199 Pierce Pass field-log rows. Subsequent recordings added 37+ hours across four iPhones on December 29, 2026, and 31+ hours of app recordings across five iPhones during the New Year's Eve test (December 31, 2026 to January 1, 2027), excluding gaps longer than one minute.
            </p>
            <p>
              <strong>Simulation suite:</strong> 120,000,000 audited 3D venue Monte Carlo trials (20,000,000 per venue across 6 venue models) informing precomputed route responses.
            </p>
            <p>
              Anonymized independent field-test data, separate from simulated benchmarks. {field.anonymization} Pierce is designed to assist responders and operators; results do not predict or assure the outcome of any real incident.
            </p>
            <ul>{[...field.final_limitations, ...field.replay_limitations].map((l) => <li key={l}>{l}</li>)}</ul>
          </CompactDisclaimer>
        </p>
      </div>
    </section>
  );
}

export function PierceBuild36Validation() {
  return (
    <>
      <section className="section b36-section vb-lower" id="monte-carlo-benchmark" aria-label="Additional simulation data">
        <div className="shell">
          <AdditionalBenchmarkData
            venues={venues.map(([id, v]) => ({ id, name: v.name, count: buckets[id] }))}
            total={benchmark.lookup_total}
            summary={"Explore " + fmt(benchmark.lookup_total) + " precomputed routes and benchmark notes"}
          >
              <div className="b36-stats b36-stats-4">
                <div><div className="b36-value">{fmt(benchmark.total_scenarios)}</div><div className="b36-label">Total simulated scenarios</div></div>
                <div><div className="b36-value">{fmt(benchmark.scenarios_per_venue)}</div><div className="b36-label">Scenarios per venue</div></div>
                <div><div className="b36-value">{fmt(benchmark.wall_clock_sec)} s</div><div className="b36-label">Total benchmark time on {benchmark.threads} threads</div></div>
                <div><div className="b36-value">{fmt(benchmark.lookup_total)}</div><div className="b36-label">Precomputed response buckets</div></div>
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
              <SimulatedDataNotice />
          </AdditionalBenchmarkData>
        </div>
      </section>

      <section className="til-minimal-proof" id="field-testing" aria-label="Real-world field testing" data-testid="field-testing-compact">
        <div className="shell til-minimal-proof-inner">
          <p className="til-minimal-proof-line">
            <strong>Real-life tested across multiple devices on land and at sea</strong> — 152+ hours of real-world data and 30M+ data points powering 120M+ simulations.{" "}
            <CompactDisclaimer
              summary="Verified land & sea field-test breakdown"
              title="Real-World Multi-Device Field Data & Simulations"
              asteriskOnly
              label="Real-world field-test data details"
              testId="field-testing-trigger"
            >
              <p>
                <strong>Real-world multi-device field data (land &amp; sea):</strong> Over 152 hours of non-overlapping multi-device recordings collected through January 1, 2027, summed across phones. The earlier recordings, through December 27, 2026, included 69.59 summed hours / 24.94M sample epochs across 4 phones in the final sea-to-port batch and 14+ hours / 5.06M sample epochs across multi-phone land and port trials. Those earlier recordings provided over 30 million 100 Hz motion sample epochs plus 107,199 Pierce Pass field-log rows. Subsequent recordings added 37+ hours across four iPhones on December 29, 2026, and 31+ hours of app recordings across five iPhones during the New Year's Eve test (December 31, 2026 to January 1, 2027), excluding gaps longer than one minute.
              </p>
              <p>
                <strong>Simulation suite:</strong> 120,000,000 audited 3D venue Monte Carlo trials (20,000,000 per venue across 6 venue models) informing precomputed route responses.
              </p>
              <p>
                Anonymized independent field-test data, separate from simulated benchmarks. {field.anonymization} Pierce is designed to assist responders and operators; results do not predict or assure the outcome of any real incident.
              </p>
              <ul>{[...field.final_limitations, ...field.replay_limitations].map((l) => <li key={l}>{l}</li>)}</ul>
            </CompactDisclaimer>
          </p>
        </div>
      </section>
    </>
  );
}
