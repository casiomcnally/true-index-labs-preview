"use client";
import { isMobileViewport } from "@/lib/scrollActivity";

export type WebGLSlot = {
  el: HTMLElement;
  near: boolean;
  active: boolean;
  used: number;
  set: (active: boolean) => void;
};

const slots = new Set<WebGLSlot>();

function distance(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  if (r.bottom < 0) return -r.bottom;
  if (r.top > window.innerHeight) return r.top - window.innerHeight;
  return 0;
}

export function reconcileWebGL(preferred?: WebGLSlot) {
  const limit = isMobileViewport() ? 2 : 3;
  const active = Array.from(slots).filter((s) => s.active);
  if (active.length <= limit) return;
  active.sort((a, b) => {
    if (a === preferred) return -1;
    if (b === preferred) return 1;
    if (a.near !== b.near) return a.near ? -1 : 1;
    const da = distance(a.el), db = distance(b.el);
    if (a.near && b.near && da !== db) return da - db;
    return b.used - a.used;
  });
  active.slice(limit).forEach((s) => {
    s.active = false;
    s.set(false);
  });
}

export function registerWebGL(slot: WebGLSlot) {
  slots.add(slot);
  reconcileWebGL(slot.active ? slot : undefined);
  return () => { slots.delete(slot); };
}

export function updateWebGL(slot: WebGLSlot, near: boolean, activate = near) {
  slot.near = near;
  if (near || activate) slot.used = performance.now();
  if (activate && !slot.active) {
    slot.active = true;
    slot.set(true);
  }
  reconcileWebGL(activate ? slot : undefined);
}
