import Link from "next/link";

export default function ProductsPage() {
  return (
    <section className="section">
      <div className="shell">
        <div className="kicker">Products</div>
        <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>Original True Index Labs work</h1>
        <div className="cards-2" style={{ marginTop: 20 }}>
          <article className="panel panel-pad">
            <span className="badge badge-amber">Patent pending · private preview</span>
            <h3 style={{ marginTop: 10 }}>Pierce</h3>
            <p className="muted">Safety and positioning systems designed to assist responders and operators.</p>
            <Link className="btn" href="/pierce">Open Pierce</Link>
          </article>
          <article className="panel panel-pad vorlan-card">
            <span className="badge badge-amber">In Preview / TestFlight</span>
            <h3 style={{ marginTop: 10 }}>Vorlan Rising</h3>
            <p className="muted">Internal testing preview. No public store listing.</p>
            <Link className="btn" href="/vorlan">View preview</Link>
          </article>
        </div>
      </div>
    </section>
  );
}
