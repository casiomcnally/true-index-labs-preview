import { PricingEstimator, QrKit } from "@/components/StudioPanels";

export default function StudioPage() {
  return (
    <section className="section">
      <div className="shell">
        <div className="section-head">
          <div className="kicker">Client Web & App Studio</div>
          <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>A different site for every business.</h1>
          <p className="lede">True Index Labs designs and builds distinctive websites, installable PWAs, and interactive tools for local and growth businesses. Showcase copy here is original. No third-party client logos or photographs are used.</p>
        </div>
        <div className="cards-3">
          {[
            ["Websites", "New sites and updates to existing sites, with a distinct identity for each business."],
            ["Installable PWAs", "Home-screen apps with hours, catalogs, inquiries, and offline-friendly shells."],
            ["QR marketing kits", "Business cards, table tents, receipts, email signatures, and flyers that point to the app you already have."],
            ["Back office", "Owner tools for weekly flyers, current deals, and inquiry handling."],
            ["Interactive models", "Simulations and dashboards that let a visitor operate the idea instead of reading a claim."],
            ["Cross-device engineering", "Layouts, touch targets, and motion that hold up on phones, tablets, and desktops."],
          ].map(([t, c]) => (
            <article className="panel panel-pad" key={t}>
              <h3>{t}</h3>
              <p className="muted">{c}</p>
            </article>
          ))}
        </div>
        <div className="panel panel-pad" style={{ marginTop: 16 }}>
          <h3>Before / after concept</h3>
          <p className="muted">Sample Street Café is an original concept, not a client project. The “before” state is a generic listing with hours buried in a social profile. The “after” state is a distinct installable site with a menu, inquiry path, and QR card.</p>
          <div className="cards-2">
            <div className="stat"><div className="label">Before · concept</div><div className="value" style={{ fontSize: "1.1rem" }}>Hours live only on a social page</div></div>
            <div className="stat"><div className="label">After · concept</div><div className="value" style={{ fontSize: "1.1rem" }}>Installable café site with QR card</div></div>
          </div>
        </div>
        <div className="cards-2" style={{ marginTop: 16 }}>
          <QrKit />
          <PricingEstimator />
        </div>
      </div>
    </section>
  );
}
