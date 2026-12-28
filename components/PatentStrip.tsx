import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import portfolio from "@/public/data/portfolio.json";

export function PatentStrip() {
  const p = portfolio.patent_portfolio;
  return (
    <section className="til-minimal-proof" aria-label="Patent pending status" data-testid="patent-strip-compact">
      <div className="shell til-minimal-proof-inner">
        <CompactDisclaimer
          summary="7 patents pending"
          title="True Index Labs · Patent Pending Portfolio"
          action="View filings"
          testId="patent-pending-trigger"
        >
          <p><strong>True Index Labs</strong> — {p.summary}</p>
          <ul>
            {p.applications.map((app) => (
              <li key={app.application_number}>
                <strong>{app.application_number}</strong> — {app.label} ({app.type}, filed {app.filing_date})
              </li>
            ))}
          </ul>
          <p>{p.note} No third-party affiliation or endorsement is implied.</p>
        </CompactDisclaimer>
      </div>
    </section>
  );
}
