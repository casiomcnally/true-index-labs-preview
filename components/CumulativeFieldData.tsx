import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { DISCLAIMERS } from "@/lib/copy";
import "@/app/latest-field-test.css";

export function CumulativeFieldData() {
  return (
    <CompactDisclaimer
      summary="About the cumulative field-testing hours"
      title="Cumulative field-testing hours"
      action="Read more"
      className="lft-disclaimer cumulative-field-data"
      testId="cumulative-field-data-disclaimer"
    >
      <p><strong>Real-world multi-device field data (land &amp; sea):</strong> Over 152 hours of non-overlapping multi-device recordings collected through January 1, 2027, summed across phones. The earlier recordings, through December 27, 2026, included 69.59 summed hours / 24.94M sample epochs across 4 phones in the final sea-to-port batch and 14+ hours / 5.06M sample epochs across multi-phone land and port trials. Those earlier recordings provided over 30 million 100 Hz motion sample epochs plus 107,199 Pierce Pass field-log rows. Subsequent recordings added 37+ hours across four iPhones on December 29, 2026, and 31+ hours of app recordings across five iPhones during the New Year's Eve test (December 31, 2026 to January 1, 2027), excluding gaps longer than one minute.</p>
      <p>Anonymized field data. Hours are summed across phones; overlapping recordings from the same phone are not counted twice. {DISCLAIMERS.join(" ")}</p>
    </CompactDisclaimer>
  );
}
