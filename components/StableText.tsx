import type { ReactNode } from "react";

/** Stack invisible alternatives in the same grid cell to reserve a constant size. */
export function StableText({ children, alternatives }: { children: ReactNode; alternatives: ReactNode[] }) {
  const unique: ReactNode[] = [];
  const seen = new Set<string>();
  alternatives.forEach((a, i) => {
    const key = typeof a === "string" || typeof a === "number" ? String(a) : "node-" + i;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(a);
    }
  });
  return (
    <span className="stable-text">
      <span>{children}</span>
      {unique.map((a, i) => (
        <span key={i} className="stable-text-reserve" aria-hidden="true">{a}</span>
      ))}
    </span>
  );
}
