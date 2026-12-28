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
          <div>True Index Labs is a d/b/a of Joshua Carter Management LLC.</div>
        </div>
        <div className="controls-row">
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <Link href="/products">Products</Link>
          <Link href="/lab">Sim Lab</Link>
          <Link href="/studio">Studio</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/settings">Settings</Link>
        </div>
      </div>
    </footer>
  );
}
