"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type DependencyList, type ReactNode } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Props = {
  children: ReactNode;
  snapshots: () => ReactNode[];
  deps: DependencyList;
  className?: string;
};

/** Reserve the largest height a live panel needs across its whole timeline. */
export function StablePanel({ children, snapshots, deps, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const latest = useRef(snapshots);
  latest.current = snapshots;
  const [request, setRequest] = useState(0);
  const [measured, setMeasured] = useState(0);
  const width = useRef(0);

  useIsoLayoutEffect(() => {
    setRequest((n) => n + 1);
    // The caller lists the scenario inputs that change the timeline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    const content = live.current;
    const host = measureRef.current;
    if (!el || !content || !host || request === measured) return;
    width.current = el.clientWidth;
    let max = content.getBoundingClientRect().height;
    for (const child of Array.from(host.children)) {
      max = Math.max(max, child.getBoundingClientRect().height);
    }
    if (max > 0) el.style.minHeight = Math.ceil(max) + "px";
    setMeasured(request);
  }, [request, measured]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    const content = live.current;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (w > 0 && w !== width.current) {
        width.current = w;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => setRequest((n) => n + 1), 120);
      } else if (content) {
        const h = content.getBoundingClientRect().height;
        const current = parseFloat(el.style.minHeight || "0");
        if (h > current + 0.5) el.style.minHeight = Math.ceil(h) + "px";
      }
    });
    ro.observe(el);
    if (content) ro.observe(content);
    const fonts = () => setRequest((n) => n + 1);
    document.fonts?.addEventListener("loadingdone", fonts);
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
      document.fonts?.removeEventListener("loadingdone", fonts);
    };
  }, []);

  const pending = request !== measured;
  const items = useMemo(() => pending ? latest.current() : [], [pending, request]);

  return (
    <div ref={ref} className={"stable-panel " + className}>
      <div ref={live} className="stable-panel-content">{children}</div>
      {pending ? (
        <div ref={measureRef} className="stable-panel-measure" aria-hidden="true" inert>
          {items.map((item, i) => <div className="stable-panel-content" key={i}>{item}</div>)}
        </div>
      ) : null}
    </div>
  );
}
