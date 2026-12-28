"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { isPageScrolling } from "@/lib/scrollActivity";

export function useSimClock(duration: number, loop = true, container?: RefObject<HTMLElement | null>) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const last = useRef<number | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPlaying(false);
      return;
    }
    if (!playing) return;
    let raf = 0;
    let pending = 0;
    let published = 0;
    let visible = true;
    last.current = null;
    const el = container?.current;
    const observer = el && typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { rootMargin: "100px 0px" })
      : null;
    if (el && observer) observer.observe(el);

    const tick = (now: number) => {
      if (last.current == null) last.current = now;
      const dt = (now - last.current) / 1000;
      last.current = now;
      if (!document.hidden) {
        pending += dt * speed;
        const interval = !visible ? 1000 : isPageScrolling() ? 250 : 100;
        if (now - published >= interval) {
          const delta = pending;
          pending = 0;
          published = now;
          setTime((t) => {
            const next = t + delta;
            if (next >= duration) return loop ? 0 : duration;
            return next;
          });
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [duration, loop, playing, speed, container]);

  return { time, setTime, playing, setPlaying, speed, setSpeed };
}
