import { readFile } from "node:fs/promises";
import path from "node:path";
import type { SimFile } from "@/lib/types";

export async function loadServerSim(file: string): Promise<SimFile> {
  const data = await readFile(path.join(process.cwd(), "public", "data", file), "utf8");
  return JSON.parse(data) as SimFile;
}
