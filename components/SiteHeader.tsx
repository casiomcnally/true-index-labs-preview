"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV } from "@/lib/copy";

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="chrome">
      <div className="preview-banner">Private preview · Owner review · Not a public launch</div>
      <header className="site-header">
        <div className="shell header-row">
          <Link href="/" className="brand" aria-label="True Index Labs home">
            <img src="/icons/icon-192.png" alt="" width={28} height={28} />
            <span>True Index Labs</span>
          </Link>
          <nav className="nav-desktop" aria-label="Primary">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link className="btn btn-ghost download-btn" href="/install">
              Download App
            </Link>
            <Link className="btn btn-primary" href="/contact">
              Start a project
            </Link>
            <button className="menu-btn" type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(true)}>
              Menu
            </button>
          </div>
        </div>
      </header>
      </div>
      {open ? (
        <div className="sheet" id="mobile-nav" role="dialog" aria-modal="true" aria-label="Site menu">
          <button className="btn" type="button" onClick={() => setOpen(false)}>
            Close
          </button>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link href="/lab" onClick={() => setOpen(false)}>
            Interactive Sim Lab
          </Link>
          <Link href="/install" onClick={() => setOpen(false)}>
            Download App
          </Link>
          <Link href="/settings" onClick={() => setOpen(false)}>
            Settings
          </Link>
        </div>
      ) : null}
    </>
  );
}
