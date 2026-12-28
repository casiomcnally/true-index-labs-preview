export const EMERGENCY_FUNCTIONS = [
  { id: "fire", label: "Fire & Smoke" },
  { id: "medical", label: "Medical Emergency" },
  { id: "missing", label: "Missing Child / Custody Alert" },
  { id: "blocked", label: "Blocked Exit / Structural Hazard" },
  { id: "security", label: "Active Security Threat" },
  { id: "shelter", label: "Severe Weather / Shelter-in-Place" },
] as const;
export type EmergencyFunction = typeof EMERGENCY_FUNCTIONS[number]["id"];
