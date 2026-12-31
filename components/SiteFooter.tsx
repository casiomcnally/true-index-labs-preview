import Link from "next/link";
import { PierceLegalDisclaimer } from "@/components/PierceLegalDisclaimer";
import { EMAIL, FOOTER } from "@/lib/copy";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <PierceLegalDisclaimer site />
      <div className="shell footer-row">
        <div>
          <div>{FOOTER}</div>
        </div>
        <div className="controls-row">
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <Link href="/pierce">Pierce</Link>
          <Link href="/demo">3D Demo</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/products">Products</Link>
          <Link href="/studio">Studio</Link>
          <Link href="/work">Work</Link>
          <Link href="/install">Install</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/settings">Settings</Link>
        </div>
      </div>
    </footer>
  );
}
