import portfolio from "@/public/data/portfolio.json";

export function PatentStrip() {
  const p = portfolio.patent_portfolio;
  return (
    <section className="section band-dark">
      <div className="shell">
        <div className="section-head">
          <div className="kicker">Patent pending portfolio</div>
          <h2>Seven filed U.S. provisional applications</h2>
          <p className="lede">{p.summary} {p.note}</p>
        </div>
        <div className="patent-strip">
          {p.applications.map((app) => (
            <article className="patent" key={app.application_number}>
              <div className="num">{app.application_number}</div>
              <strong>{app.label}</strong>
              <div className="muted">{app.type}</div>
              <div className="muted">Filed {app.filing_date}</div>
              <span className="badge badge-amber">{app.badge}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
