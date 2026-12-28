"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "@/app/compact-disclaimer.css";

export function CompactDisclaimer({
  summary,
  title = "Disclaimer",
  children,
  className = "",
  label,
  testId,
  action = "Full disclaimer",
  asteriskOnly = false,
}: {
  summary: string;
  title?: string;
  children: ReactNode;
  className?: string;
  label?: string;
  testId?: string;
  action?: string;
  asteriskOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const downOnBackdrop = useRef(false);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const d = dialog.current;
    if (!d) return;
    const previous = trigger.current;
    const root = document.documentElement;
    const oldOverflow = root.style.overflow;
    const oldGutter = root.style.scrollbarGutter;
    const y = window.scrollY;
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    if (!d.open) d.showModal();
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      if (d.open) d.close();
      root.style.overflow = oldOverflow;
      root.style.scrollbarGutter = oldGutter;
      previous?.focus({ preventScroll: true });
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: "instant" });
    };
  }, [open]);

  const close = () => setOpen(false);

  const Wrapper = asteriskOnly ? "span" : "div";
  return (
    <Wrapper className={"compact-disclaimer" + (className ? " " + className : "")} data-testid={testId} role={asteriskOnly ? undefined : "note"} aria-label={asteriskOnly ? undefined : (label ?? title)}>
      <button
        ref={trigger}
        type="button"
        className="compact-disclaimer-trigger"
        aria-haspopup="dialog"
        aria-label={asteriskOnly ? (label ?? title) : undefined}
        title={asteriskOnly ? (label ?? title) : undefined}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(true)}
      >
        <span className="compact-disclaimer-star" aria-hidden="true">*</span>
        {!asteriskOnly && <>
          <span className="compact-disclaimer-summary">{summary}</span>
          <span className="compact-disclaimer-action">{action}</span>
        </>}
      </button>
      {open && createPortal(
        <dialog
          ref={dialog}
          id={id}
          className="compact-disclaimer-dialog"
          aria-modal="true"
          aria-labelledby={id + "-title"}
          aria-describedby={id + "-body"}
          onCancel={(e) => { e.preventDefault(); close(); }}
          onClose={() => { if (dialog.current && !dialog.current.open) close(); }}
          onPointerDown={(e) => {
            downOnBackdrop.current = e.target === e.currentTarget;
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget && downOnBackdrop.current) close();
            downOnBackdrop.current = false;
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Escape") {
              e.preventDefault();
              close();
            } else if (e.key === "Tab") {
              const focusable = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]'));
              if (!focusable.length) return;
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus({ preventScroll: true });
              } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus({ preventScroll: true });
              }
            }
          }}
        >
          <div className="compact-disclaimer-card">
            <div className="compact-disclaimer-head">
              <h2 id={id + "-title"}>{title}</h2>
              <button ref={closeButton} type="button" className="compact-disclaimer-close" aria-label="Close disclaimer" onClick={close}>×</button>
            </div>
            <div id={id + "-body"} className="compact-disclaimer-body" tabIndex={0}>
              {typeof children === "string" ? <p>{children}</p> : children}
            </div>
          </div>
        </dialog>,
        document.body
      )}
    </Wrapper>
  );
}
