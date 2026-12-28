import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { PierceLab } from "@/components/PierceLab";
import { DISCLAIMERS } from "@/lib/copy";

export default function LabPage() {
  return (
    <section className="section">
      <div className="shell">
        <div className="section-head">
          <div className="kicker">Interactive Sim Lab</div>
          <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>Pierce, running on sourced data.</h1>
          <p className="lede">Scrub each timeline, compare routes, and inspect the reported metrics. Illustrative playback is labeled separately from anonymized field-test data and simulation benchmarks.</p>
        </div>
        <PierceLab />
        <CompactDisclaimer summary="Advisory simulation · Not a replacement for 911" title="Safety and simulation disclaimer"><p>{DISCLAIMERS.join(" ")}</p></CompactDisclaimer>
      </div>
    </section>
  );
}
