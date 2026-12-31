import Link from "next/link";
import { getVisibleAudiences, type AudienceId } from "@/lib/siteConfig";

export function AudienceSwitchBar({ current }: { current: AudienceId }) {
  const audiences = getVisibleAudiences();
  return (
    <section className="rd-bottom-switch" aria-label="Switch audience">
      <div className="shell">
        <div className="rd-bottom-switch-inner">
          <span className="rd-bottom-switch-label">Explore another audience</span>
          <div className="rd-bottom-switch-links">
            {audiences.map((a) => (
              <Link
                key={a.id}
                href={a.href}
                className="rd-switch-pill"
                aria-current={a.id === current ? "page" : undefined}
              >
                {a.shortLabel}
              </Link>
            ))}
            <Link href="/demo" className="rd-switch-pill">
              Live 3D Demo
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
