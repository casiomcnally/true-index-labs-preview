import type { StageBenchmarkData } from "@/components/VenueBenchmark";
import venue from "@/public/data/venue-cep-evac.json";

export function getStageBenchmarks(): StageBenchmarkData {
  const multi = venue.benchmarks.multi_venue;
  const multiData = (
    key: "stadium" | "hospital_unseen_venue_with_additional_stress" | "six_venue_aggregate",
    note: string,
  ) => {
    const v = multi.venues[key];
    return {
      label: v.label,
      totalScenarios: multi.total_scenarios.value,
      configuration: multi.default_configuration,
      metrics: Object.entries(v.configurations.v5).map(([k, m]) => ({
        key: k,
        label: m.label,
        value: m.value,
        unit: m.unit,
      })),
      note,
    };
  };

  return {
    building: multiData(
      "six_venue_aggregate",
      "No dedicated High-Rise benchmark is available. These general reference results aggregate all six venues in this separate simulation and are not High-Rise results.",
    ),
    arena: multiData(
      "stadium",
      multi.metadata.limitations[0] + " CEP: " + multi.metadata.definitions.cep,
    ),
    hospital: multiData(
      "hospital_unseen_venue_with_additional_stress",
      multi.metadata.limitations[0] +
        " " +
        multi.metadata.limitations[1] +
        " CEP: " +
        multi.metadata.definitions.cep,
    ),
  };
}
