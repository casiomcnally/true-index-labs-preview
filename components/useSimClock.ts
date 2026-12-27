"use client";

import { useEffect, useRef, useState } from "react";

export function useSimClock(duration: number, loop = true) {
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
    let raf = 0;
    const tick = (now: number) => {
      if (last.current == null) last.current = now;
      const dt = (now - last.current) / 1000;
      last.current = now;
      if (playing && !document.hidden) {
        setTime((t) => {
          const next = t + dt * speed;
          if (next >= duration) return loop ? 0 : duration;
          return next;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration, loop, playing, speed]);

  return { time, setTime, playing, setPlaying, speed, setSpeed };
}
