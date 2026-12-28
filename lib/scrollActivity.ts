"use client";

let installed = false;
let lastScroll = -Infinity;

function install() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const mark = (e: Event) => {
    // Ignore scrolling inside a device, timeline, or other nested panel.
    if (e.type === "scroll" && e.target !== document && e.target !== window) return;
    lastScroll = performance.now();
  };
  window.addEventListener("scroll", mark, { passive: true, capture: true });
  window.addEventListener("wheel", mark, { passive: true });
}

export function isPageScrolling() {
  install();
  return typeof window !== "undefined" && performance.now() - lastScroll < 140;
}

export function isMobileViewport() {
  return typeof window !== "undefined" &&
    (window.innerWidth < 800 || window.matchMedia("(pointer: coarse)").matches);
}
