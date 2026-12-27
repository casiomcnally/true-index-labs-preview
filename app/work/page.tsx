export default function WorkPage() {
  return (
    <section className="section">
      <div className="shell">
        <div className="kicker">Portfolio</div>
        <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>Approved work only</h1>
        <article className="panel panel-pad" style={{ marginTop: 20 }}>
          <span className="badge badge-cyan">Original concept</span>
          <h3 style={{ marginTop: 10 }}>Sample Street Café</h3>
          <p className="muted">A labeled before/after concept for a fictional café. This is not a client, partnership, or completed commercial project. No prospect names, logos, or photographs are shown.</p>
        </article>
      </div>
    </section>
  );
}
