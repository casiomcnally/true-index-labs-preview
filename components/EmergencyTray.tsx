"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { EnvironmentId } from "@/lib/buildingGraph";
import { EMERGENCY_ICONS, venueEmergencies, type EmergencyIconId } from "@/lib/emergencyCatalog";
import "@/app/emergency-tray.css";

export type EmergencyDropTarget = { nodeId: string; label: string; level: number };
export type ActiveTrayItem = { kind: EmergencyIconId; nodeId: string; label: string };

const PATHS: Record<EmergencyIconId, string[]> = {
  fire: [
    "M12 2.5c.7 3.5 4.9 5.5 6.2 9.3 1.8 5.2-1.5 9.7-6.2 9.7s-7.8-3.8-6.5-8.5c.5-1.9 1.8-3.5 3.2-4.7.1 2 .8 3.1 1.8 3.6C10.2 8.4 10.5 5.3 12 2.5Z",
    "M12 13.5c.2 1.7 2.5 2.5 2.5 4.6a2.5 2.5 0 0 1-5 0c0-1.5 1.2-2.8 2.5-4.6Z",
  ],
  explosion: [
    "m12 2 2.1 5.1 5.2-2.7-1.5 5.5 4.7 2.1-4.7 2.2 1.6 5.4-5.3-2.6L12 22l-2.2-5-5.2 2.6 1.5-5.4L1.5 12l4.7-2.1-1.5-5.5 5.2 2.7L12 2Z",
    "m12 8.5 1.2 2.3 2.5.2-1.9 1.7.5 2.5-2.3-1.3-2.3 1.3.5-2.5-1.9-1.7 2.5-.2L12 8.5Z",
  ],
  missing: [
    "M10 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
    "M4.5 11.5 10 10l4.5 1.5",
    "M10 10v6l-2.5 5M10 16l2 2",
    "M17 12.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM19.5 18.5 22 21",
  ],
  medical: [
    "M20.5 5.8a5 5 0 0 0-7.1 0L12 7.2l-1.4-1.4a5 5 0 0 0-7.1 7.1L12 21l8.5-8.1a5 5 0 0 0 0-7.1Z",
    "M3.5 12h4l2-3.5 3.5 7 2.2-3.5h5.3",
  ],
  security: [
    "M12 2.5 20 6v5.5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3.5Z",
    "M12 7.5v5.5M12 16.5v.2",
  ],
  blocked: [
    "M5 21V3h11v18M3 21h18",
    "M16 7h3v14M12.5 12v.2",
    "m3 10 18 5M3 15l18-5",
  ],
  shelter: [
    "M6.5 16.5H6a4 4 0 0 1-.7-7.9A6.5 6.5 0 0 1 17.8 8a4.3 4.3 0 0 1 .7 8.5H17",
    "m13 12-3 5h4l-3 5",
  ],
  earthquake: [
    "M3 21V8l5-3v16M8 21V3h9v18M17 21v-9h4v9M2 21h20",
    "m13 3-2 5 3 3-3 4 2 6M5.5 11h.1M5.5 15h.1",
  ],
  flood: [
    "M12 2.5S6.5 8.5 6.5 12a5.5 5.5 0 0 0 11 0c0-3.5-5.5-9.5-5.5-9.5Z",
    "M2 19c2.5-2 4.2 2 6.7 0s4.2 2 6.6 0 4.2 2 6.7 0",
  ],
  gas: [
    "M9 3h6v3H9zM8 6h8l2 4v11H6V10l2-4Z",
    "M12 11v4M12 18v.2M2 9c2-1 2-3 0-4M22 9c-2-1-2-3 0-4",
  ],
  power: [
    "M12 2.5v9",
    "M6.4 6.2a8 8 0 1 0 11.2 0",
    "m13 10-3 5h4l-3 4",
  ],
  fall: [
    "M16.5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
    "m14 9-4 4 4 3-1 5M14 9l4 3 3-1M14 9l-5-1-3 3M10 13l-4 3-3-1",
  ],
  chemical: [
    "M9 2.5h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2.5h13.4A1.5 1.5 0 0 0 20 19l-6-10V3",
    "M7 15h10M10 18h.1M14 17.5h.1",
  ],
  structural: [
    "M3 21V10l5-3v4l4-7 3 5 3-2 3 14H3Z",
    "m12 10-1 4 3 2-2 5M3 21h18",
  ],
};

export function EmergencyIcon({ kind }: { kind: EmergencyIconId }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[kind].map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

type Props = {
  envId: EnvironmentId;
  mount: RefObject<HTMLDivElement | null>;
  active: ActiveTrayItem[];
  mode: "replace" | "stack";
  onMode: (mode: "replace" | "stack") => void;
  pick: (clientX: number, clientY: number) => EmergencyDropTarget | null;
  preview: (target: EmergencyDropTarget | null, color?: string) => void;
  onPlace: (kind: EmergencyIconId, target: EmergencyDropTarget | null) => void;
  onRemove: (index: number) => void;
  onReset: () => void;
  basementTarget: (level: number) => EmergencyDropTarget | null;
};

type Gesture = {
  kind: EmergencyIconId;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  dragging: boolean;
  fromMenu: boolean;
  cleanup: () => void;
  resolved?: { x: number; y: number; target: EmergencyDropTarget | null };
};

export function EmergencyTray(props: Props) {
  const { envId, mount, active, mode } = props;
  const latest = useRef(props);
  latest.current = props;
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState<"up" | "down">("down");
  const [dragKind, setDragKind] = useState<EmergencyIconId | null>(null);
  const [target, setTarget] = useState<EmergencyDropTarget | null>(null);
  const [stageEl, setStageEl] = useState<HTMLElement | null>(null);
  const tray = useRef<HTMLDivElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const menuId = useId();
  const { primary, more } = venueEmergencies(envId);

  useEffect(() => {
    setStageEl(mount.current?.closest<HTMLElement>(".cam-viewport") ?? null);
    return () => {
      gesture.current?.cleanup();
      gesture.current = null;
      latest.current.preview(null);
      mount.current?.closest(".command-stage")?.removeAttribute("data-emergency-drag");
    };
  }, [mount]);

  useLayoutEffect(() => {
    if (!open || !tray.current || !popover.current) return;
    const r = tray.current.getBoundingClientRect();
    const h = popover.current.getBoundingClientRect().height;
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 76;
    setDirection(below >= h || below >= above ? "down" : "up");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (gesture.current) return;
      if (tray.current && !tray.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !gesture.current) {
        setOpen(false);
        moreButton.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const positionGhost = (x: number, y: number) => {
    const g = ghost.current;
    if (!g) return;
    const w = g.offsetWidth || 180;
    const h = g.offsetHeight || 54;
    let left = x + 16;
    let top = y - h - 16;
    if (left + w > window.innerWidth - 8) left = x - w - 16;
    if (top < 8) top = y + 22;
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    top = Math.max(8, Math.min(top, window.innerHeight - h - 8));
    g.style.transform = "translate3d(" + Math.round(left) + "px," + Math.round(top) + "px,0)";
  };

  useLayoutEffect(() => {
    if (dragKind && gesture.current) positionGhost(gesture.current.x, gesture.current.y);
  }, [dragKind, target]);

  const resolveTarget = (x: number, y: number): EmergencyDropTarget | null => {
    const p = latest.current;
    const el = p.mount.current;
    if (!el) return null;
    const stage = el.closest<HTMLElement>(".command-stage") ?? el;
    const r = el.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    for (const b of Array.from(stage.querySelectorAll<HTMLElement>("[data-basement-drop]"))) {
      const br = b.getBoundingClientRect();
      if (x >= br.left && x <= br.right && y >= br.top && y <= br.bottom) {
        return p.basementTarget(Number(b.dataset.basementDrop));
      }
    }
    return p.pick(x, y);
  };

  const start = (e: ReactPointerEvent<HTMLButtonElement>, kind: EmergencyIconId, fromMenu: boolean) => {
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    gesture.current?.cleanup();
    suppressClick.current = false;
    const source = e.currentTarget;
    let frame = 0;
    let lastKey = "";

    const update = () => {
      frame = 0;
      const g = gesture.current;
      if (!g || !g.dragging) return;
      positionGhost(g.x, g.y);
      const next = resolveTarget(g.x, g.y);
      g.resolved = { x: g.x, y: g.y, target: next };
      const stage = latest.current.mount.current?.closest<HTMLElement>(".command-stage");
      if (stage) {
        stage.dataset.emergencyDrag = next ? "over" : "active";
        stage.style.setProperty("--et-color", EMERGENCY_ICONS[g.kind].color);
        stage.querySelectorAll<HTMLElement>("[data-basement-drop]").forEach((b) => {
          const br = b.getBoundingClientRect();
          b.dataset.over = String(g.x >= br.left && g.x <= br.right && g.y >= br.top && g.y <= br.bottom);
        });
      }
      latest.current.preview(next, EMERGENCY_ICONS[g.kind].color);
      const key = next ? next.nodeId : "";
      if (key !== lastKey || (!next && lastKey !== "none")) {
        lastKey = next ? key : "none";
        setTarget(next);
      }
    };

    const move = (ev: PointerEvent) => {
      const g = gesture.current;
      if (!g || ev.pointerId !== g.pointerId) return;
      g.x = ev.clientX;
      g.y = ev.clientY;
      if (!g.dragging) {
        if (Math.hypot(g.x - g.startX, g.y - g.startY) < 7) return;
        g.dragging = true;
        suppressClick.current = true;
        setDragKind(g.kind);
        if (g.fromMenu && popover.current) {
          popover.current.style.visibility = "hidden";
          popover.current.style.pointerEvents = "none";
        }
      }
      if (ev.cancelable) ev.preventDefault();
      positionGhost(g.x, g.y);
      if (!frame) frame = requestAnimationFrame(update);
    };

    const finish = (commit: boolean, ev?: PointerEvent) => {
      const g = gesture.current;
      if (!g) return;
      const dragged = g.dragging;
      const endX = ev?.clientX ?? g.x;
      const endY = ev?.clientY ?? g.y;
      // Commit the target the user saw, even if the venue rotated slightly before release.
      const shown = g.resolved;
      const next = !commit || !dragged ? null :
        shown && Math.hypot(endX - shown.x, endY - shown.y) <= 2 ? shown.target : resolveTarget(endX, endY);
      g.cleanup();
      gesture.current = null;
      setDragKind(null);
      setTarget(null);
      latest.current.preview(null);
      const stage = latest.current.mount.current?.closest<HTMLElement>(".command-stage");
      stage?.removeAttribute("data-emergency-drag");
      if (dragged) {
        suppressClick.current = true;
        setOpen(false);
        if (next) latest.current.onPlace(g.kind, next);
      }
    };

    const up = (ev: PointerEvent) => {
      if (ev.pointerId === gesture.current?.pointerId) finish(true, ev);
    };
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId === gesture.current?.pointerId) finish(false);
    };
    const key = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") finish(false);
    };
    const blur = () => finish(false);
    const touchMove = (ev: TouchEvent) => {
      if (gesture.current?.dragging && ev.cancelable) ev.preventDefault();
    };

    let scrollFrame = 0;
    const autoScroll = () => {
      const g = gesture.current;
      if (g?.dragging) {
        let dy = 0;
        if (g.y < 54) dy = -Math.ceil((54 - g.y) / 6);
        else if (g.y > window.innerHeight - 54) dy = Math.ceil((g.y - (window.innerHeight - 54)) / 6);
        if (dy) {
          const before = window.scrollY;
          window.scrollBy({ top: Math.max(-12, Math.min(12, dy)), behavior: "instant" });
          if (window.scrollY !== before && !frame) frame = requestAnimationFrame(update);
        }
      }
      scrollFrame = requestAnimationFrame(autoScroll);
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", blur);
      window.removeEventListener("touchmove", touchMove);
      if (frame) cancelAnimationFrame(frame);
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      try {
        if (source.hasPointerCapture(e.pointerId)) source.releasePointerCapture(e.pointerId);
      } catch {
        // The source may already have been removed.
      }
    };

    gesture.current = { kind, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, dragging: false, fromMenu, cleanup };
    try { source.setPointerCapture(e.pointerId); } catch { /* Window listeners still track the gesture. */ }
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    window.addEventListener("blur", blur);
    window.addEventListener("touchmove", touchMove, { passive: false });
    scrollFrame = requestAnimationFrame(autoScroll);
  };

  const item = (kind: EmergencyIconId, fromMenu: boolean) => {
    const def = EMERGENCY_ICONS[kind];
    const selected = active.some((a) => a.kind === kind);
    return (
      <button
        key={kind}
        type="button"
        className={fromMenu ? "et-item et-menu-item" : "et-item"}
        data-emergency-icon={kind}
        data-testid={(fromMenu ? "emergency-more-" : "emergency-") + kind}
        aria-pressed={selected}
        aria-label={def.label + " — drag onto the 3D venue or tap to run"}
        title={def.label + " — drag onto the 3D venue or tap to run"}
        draggable={false}
        style={{ "--et-color": def.color } as React.CSSProperties}
        onPointerDown={(e) => start(e, kind, fromMenu)}
        onDragStart={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          if (suppressClick.current && e.detail !== 0) {
            suppressClick.current = false;
            e.preventDefault();
            return;
          }
          suppressClick.current = false;
          setOpen(false);
          latest.current.onPlace(kind, null);
        }}
      >
        <span className="et-icon"><EmergencyIcon kind={kind} /></span>
        <span className="et-label">{fromMenu ? def.label : def.short}</span>
        {fromMenu && <span className="et-grip" aria-hidden="true"><svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor">{[4, 9, 14].map((y) => <g key={y}><circle cx="3.5" cy={y} r="1.2" /><circle cx="8.5" cy={y} r="1.2" /></g>)}</svg></span>}
      </button>
    );
  };

  return (
    <div className="emergency-tray" ref={tray} data-testid="emergency-tray" role="region" aria-label="Place an emergency">
      <div className="et-main">
        <div className="et-primary" role="group" aria-label="Primary emergencies">
          {primary.map((kind) => item(kind, false))}
        </div>
        <button
          ref={moreButton}
          type="button"
          className="et-more"
          data-testid="emergency-more"
          aria-expanded={open && !dragKind}
          aria-controls={menuId}
          aria-label={"More emergencies (" + more.length + ")"}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="et-more-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><path d="M17.5 14v7M14 17.5h7" /></svg>
          </span>
          <span>More ({more.length})</span>
          <svg className="et-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>

      <div className="et-footer">
        <div className="et-status" aria-live="polite" data-testid="emergency-tray-status">
          {active.length === 0 ? (
            <span className="et-hint">Drag an emergency onto the 3D venue, or tap to run</span>
          ) : active.map((a, i) => (
            <span className="et-chip" key={a.kind} style={{ "--et-color": EMERGENCY_ICONS[a.kind].color } as React.CSSProperties} title={EMERGENCY_ICONS[a.kind].label + " · " + a.label}>
              <i aria-hidden="true" />
              <span><strong>{EMERGENCY_ICONS[a.kind].label}</strong> · {a.label}</span>
              {active.length > 1 && <button type="button" onClick={() => props.onRemove(i)} aria-label={"Remove " + EMERGENCY_ICONS[a.kind].label}>×</button>}
            </span>
          ))}
        </div>
        <div className="et-actions">
          <div className="et-mode" role="group" aria-label="When adding another emergency">
            <button type="button" data-testid="emergency-mode-replace" aria-pressed={mode === "replace"} onClick={() => props.onMode("replace")} title="Replace the current emergency">Replace</button>
            <button type="button" data-testid="emergency-mode-stack" aria-pressed={mode === "stack"} onClick={() => props.onMode("stack")} title="Add another emergency to the current scenario">Stack</button>
          </div>
          <button type="button" className="et-reset" data-testid="emergency-reset" onClick={() => { setOpen(false); props.onReset(); }} disabled={active.length === 0}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
            Reset
          </button>
        </div>
      </div>

      {open && (
        <div id={menuId} ref={popover} className={"et-popover et-" + direction + (dragKind ? " is-dragging" : "")} data-testid="emergency-dropdown" role="group" aria-label="More emergencies">
          <div className="et-popover-head">
            <strong>More emergencies</strong>
            <span>Drag onto the venue or tap to run</span>
          </div>
          <div className="et-menu-grid">{more.map((kind) => item(kind, true))}</div>
        </div>
      )}

      {dragKind && typeof document !== "undefined" && createPortal(
        <div ref={ghost} className="et-ghost" data-testid="emergency-drag-ghost" aria-hidden="true" style={{ "--et-color": EMERGENCY_ICONS[dragKind].color } as React.CSSProperties}>
          <span className="et-icon"><EmergencyIcon kind={dragKind} /></span>
          <span className="et-ghost-text">
            <strong>{EMERGENCY_ICONS[dragKind].label}</strong>
            <span data-testid="emergency-drop-target" data-node={target?.nodeId ?? ""} data-level={target?.level ?? ""}>{target ? "Drop on " + target.label : "Move onto the 3D venue"}</span>
          </span>
        </div>,
        document.body,
      )}

      {dragKind && envId === "building" && stageEl && createPortal(
        <div className="et-basements" aria-hidden="true" data-testid="emergency-basement-targets">
          {[-1, -2, -3].map((lv) => <span key={lv} data-basement-drop={lv}>B{Math.abs(lv)}</span>)}
        </div>,
        stageEl,
      )}
    </div>
  );
}
