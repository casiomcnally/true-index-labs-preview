"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV } from "@/lib/copy";
import { ThemeToggle } from "@/components/CommandShell";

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
                <path d="M12 4.5v15" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" />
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
              <Link className="btn btn-primary" href="/contact">
                Contact for Pricing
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
          <Link href="/" onClick={() => setOpen(false)}>
            Home
          </Link>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link href="/pierce" onClick={() => setOpen(false)}>
            Pierce Overview
          </Link>
          <Link href="/pricing" onClick={() => setOpen(false)}>
            Pricing
          </Link>
          <Link href="/products" onClick={() => setOpen(false)}>
            Products
          </Link>
          <Link href="/studio" onClick={() => setOpen(false)}>
            Studio
          </Link>
          <Link href="/install" onClick={() => setOpen(false)}>
            Install App
          </Link>
          <Link href="/settings" onClick={() => setOpen(false)}>
            Settings
          </Link>
        </div>
      ) : null}
    </>
  );
}
