import Link from "next/link";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import "@/app/latest-field-test.css";

const observations = [
  {
    label: "Group spacing",
    value: "2.7 m",
    text: "Two phones in a seated group showed a median spacing of 2.7 m in the recorded data.",
  },
  {
    label: "Floor changes",
    value: "About +5 m",
    text: "The recorded data showed a one-floor change, matching our written field log to the minute.",
  },
  {
    label: "Shared climb",
    value: "About 3 levels",
    text: "The recorded data showed a climb of roughly three parking-garage levels on all four phones at the same time.",
  },
  {
    label: "Split and rejoin",
    value: "About 11–12 m",
    text: "During a short store stop, the recorded data showed two phones about 11–12 m apart on the same floor; they were back together about 13 minutes after the split began.",
  },
];

export function LatestFieldTest({ variant = "compact" }: { variant?: "compact" | "full" }) {
  if (variant === "full") {
    return (
      <section className="lft-section" id="latest-field-test" aria-labelledby="latest-field-test-heading" data-testid="latest-field-test">
        <div className="shell">
          <div className="lft-card lft-full">
            <div className="kicker">Latest field test · Dec 2026</div>
            <h2 id="latest-field-test-heading">A field dataset from a full family park day</h2>
            <p className="lft-intro">
              Four family test phones, all iPhones, recorded a field dataset that we analyzed afterward and use to guide tuning of Pierce. The recording window covered about 9.5 hours, from 12:05 PM to 9:34 PM ET, for a total of about 37 phone-hours. All four phones’ clocks were aligned to within 1 second.*
            </p>
            <div className="lft-grid">
              {observations.map((item) => (
                <article className="lft-item" key={item.label}>
                  <h3>{item.label}</h3>
                  <div className="lft-value">{item.value}</div>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
            <NewYearFieldTest /><FieldDisclaimer />
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="lft-card lft-compact" data-testid="latest-field-test">
      <div className="lft-copy">
        <div className="kicker">Latest field test · Dec 2026</div>
        <p className="lft-intro">
          Four family test phones, all iPhones, recorded a field dataset during a theme-park day, covering a window of about 9.5 hours with all phones’ clocks aligned. This dataset guides tuning of Pierce.*
        </p>
        <Link href="/families#latest-field-test" className="lft-link">
          See the field dataset <span aria-hidden="true">→</span>
        </Link>
      </div>
      <NewYearFieldTest /><FieldDisclaimer />
    </div>
  );
}

function NewYearFieldTest() {
  return (
<p className="lft-intro lft-nye" data-testid="nye-field-test">
  <strong>New Year's Eve field test · Dec 31, 2026:</strong> Five iPhones took part in a 6-hour evening park test. While some phones were together outdoors, the recorded data showed them a median of about 2–3 m apart; when the group split up later, one phone was about 41 m from three others.*
</p>
  );
}

function FieldDisclaimer() {
  return (
    <CompactDisclaimer
      summary="About this field data"
      title="Field data disclaimer"
      action="Read more"
      className="lft-disclaimer"
      testId="latest-field-test-disclaimer"
    >
      <p>*Internal field data from test devices on individual days; results vary. Not a safety guarantee.</p>
      <p>These observations come from analyzing recorded test-device data after each day and are not results detected by the Pierce app. The earlier field tests shown here were recorded before the current TestFlight build.</p>
    </CompactDisclaimer>
  );
}

export function LatestFieldTestSection() {
  return (
    <section className="lft-section" aria-label="Latest field test">
      <div className="shell">
        <LatestFieldTest />
      </div>
    </section>
  );
}
