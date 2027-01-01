import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { DISCLAIMERS } from "@/lib/copy";
import "@/app/latest-field-test.css";

export function CurrentPierceBuild({ section = false }: { section?: boolean }) {
  const card = (
    <div className="lft-card current-build-card" data-testid="current-pierce-build">
      <div className="kicker">Pierce Pass · Build 61 · TestFlight / internal testing</div>
      <h2>The current Pierce Pass test build for iOS</h2>
      <p className="lft-intro">
        Pierce Pass Build 61 is available only for internal testing on iOS through TestFlight. It uses patent-pending offline multi-source positioning to show where participants may be and how certain those locations are. You can manually set and confirm your own position and share your location with your Constellation by consent.*
      </p>
      <CompactDisclaimer
        summary="About this test build"
        title="Pierce Pass test build"
        action="Read more"
        className="lft-disclaimer"
        testId="current-pierce-build-disclaimer"
      >
        <p>*Build 61 is an internal TestFlight test version and is not a public App Store release. Features may change during testing.</p>
        <p>Interactive website demos and app screenshots may show earlier demo versions. {DISCLAIMERS.join(" ")}</p>
      </CompactDisclaimer>
    </div>
  );
  if (!section) return <div style={{ marginTop: 24 }}>{card}</div>;
  return (
    <section className="lft-section" id="current-build" aria-label="Current Pierce Pass test build">
      <div className="shell">{card}</div>
    </section>
  );
}
