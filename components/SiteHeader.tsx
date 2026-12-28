"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV } from "@/lib/copy";
import { ThemeToggle } from "@/components/CommandShell";
import { openToybox } from "@/lib/commandUi";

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
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="1.5" y="1.5" width="21" height="21" rx="5" stroke="currentColor" strokeWidth="1.75" />
                <path d="M7 6.5v11M17 6.5v11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                <path d="M12 4.5v15" stroke="#D96B27" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
              <span>True Index Labs</span>
            </Link>
            <nav className="nav-desktop" aria-label="Primary">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={path === item.href ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="header-actions">
              <ThemeToggle />
              <Link className="btn btn-ghost download-btn" href="/install">
                Download App
              </Link>
              <Link className="btn btn-warm" href="/contact">
                License Pierce
              </Link>
              <button
                className="menu-btn"
                type="button"
                aria-expanded={open}
                aria-controls="mobile-nav"
                onClick={() => setOpen(true)}
              >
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
          <Link href="/products" onClick={() => setOpen(false)}>
            Products
          </Link>
          <Link href="/lab" onClick={() => setOpen(false)}>
            Interactive Sim Lab
          </Link>
          <Link href="/studio" onClick={() => setOpen(false)}>
            Client Web &amp; App Studio
          </Link>
          <Link href="/install" onClick={() => setOpen(false)}>
            Download App
          </Link>
          <button type="button" className="btn btn-ghost" onClick={() => { setOpen(false); openToybox(); }}>
            Lab Toybox
          </button>
          <Link href="/settings" onClick={() => setOpen(false)}>
            Settings
          </Link>
        </div>
      ) : null}
    </>
  );
}
