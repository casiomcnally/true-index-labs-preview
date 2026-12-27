import type { SimFile } from "./types";

const cache = new Map<string, Promise<SimFile>>();

export function loadSim(file: string) {
  if (!cache.has(file)) {
    cache.set(
      file,
      fetch(`/data/${file}`).then((r) => {
        if (!r.ok) throw new Error("Unable to load simulation data");
        return r.json();
      }),
    );
  }
  return cache.get(file)!;
}
