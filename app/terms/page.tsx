import { DISCLAIMERS } from "@/lib/copy";

export default function TermsPage() {
  return (
    <section className="section">
      <div className="shell panel panel-pad">
        <h1 style={{ fontSize: "clamp(2.2rem, 5vw, 3.6rem)" }}>Terms</h1>
        <p>This site is a private preview for owner review. Simulations are labeled as illustrative operational simulations or anonymized benchmark and field-test data. They are not forecasts, client results, or guarantees of safety.</p>
        {DISCLAIMERS.map((d) => <p key={d}>{d}</p>)}
        <p>Patent pending does not mean that a patent has been issued. No third-party affiliation or endorsement is implied.</p>
      </div>
    </section>
  );
}
