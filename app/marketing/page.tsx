import { QrKit } from "@/components/StudioPanels";

export default function MarketingPage() {
  return (
    <section className="section">
      <div className="shell">
        <div className="kicker">QR marketing</div>
        <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>No additional ad spend.</h1>
        <div style={{ marginTop: 20 }}>
          <QrKit />
        </div>
      </div>
    </section>
  );
}
