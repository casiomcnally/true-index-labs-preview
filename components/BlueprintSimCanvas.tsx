"use client";

import type React from "react";
import { StableText } from "@/components/StableText";
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { getCommandState, useCommand } from "@/lib/commandUi";
import { BW, BH, DOORS, EXHIBITS, LAYER_META, NODES, ROOMS, drawBase, phoneGuidance, type Flow, type Info, type Layer, type Layers } from "@/lib/blueprint";
import { drawDynamic, hitTest, type Frame } from "@/lib/blueprintDynamic";
import { preloadMuseumSprites, type Sprites, type ExhibitEffect } from "@/lib/museumSprites";
import type { Scenario } from "@/lib/types";
import { sampleScenario } from "@/lib/playback";
import { loadSim } from "@/lib/load";
import { useSimClock } from "@/components/useSimClock";
import "@/app/blueprint.css";

export type BlueprintProps = {
  scenario: Scenario;
  time: number;
  showCep?: boolean;
  showRoutes?: boolean;
  onRoutesChange?: (show: boolean) => void;
  showHazards?: boolean;
  baseline?: boolean;
  constellation?: boolean;
  commandView?: boolean;
};

const DEFAULTS: Layers = { comms: false, plumbing: false, fire: false, power: false, animations: true, routes: true };
const SHELL: Layers = { comms: false, plumbing: false, fire: false, power: false, animations: false, routes: true };
const INTRO: Layer[] = ["comms", "plumbing", "fire", "power", "animations"];

function countLayer(id: Layer) {
  if (id === "animations") return 4;
  if (id === "routes") return 2;
  const base = NODES.filter(n => n.layer === id).length;
  return id === "fire" ? base + 50 : base;
}

export function BlueprintSimCanvas({
  scenario, time, showCep = true, showRoutes = true, onRoutesChange,
  showHazards = true, baseline = false, constellation = false, commandView = false,
}: BlueprintProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [layers, setLayers] = useState<Layers>({ ...SHELL });
  const [introRun, setIntroRun] = useState(0);
  const [introLayer, setIntroLayer] = useState<Layer | "shell" | null>(null);
  const introTimers = useRef<number[]>([]);
  const introActive = useRef(false);
  const [flow, setFlow] = useState<Flow>("evacuation");
  const [selected, setSelected] = useState<Info | null>(null);
  const [hovered, setHovered] = useState<Info | null>(null);
  const [zoom, setZoom] = useState(1);
  const command = useCommand();
  const spritesRef = useRef<Sprites>({});
  const effectsRef = useRef<ExhibitEffect[]>([]);
  const uid = useId();

  const cancelIntro = () => {
    introTimers.current.forEach(id => window.clearTimeout(id));
    introTimers.current = [];
    introActive.current = false;
    setIntroLayer(null);
  };

  const startIntro = () => {
    cancelIntro();
    setSelected(null);
    setHovered(null);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLayers({ ...DEFAULTS });
      return;
    }
    introActive.current = true;
    setLayers({ ...SHELL });
    setIntroLayer("shell");
    const step = (i: number) => {
      introTimers.current = [];
      if (i < INTRO.length) {
        const id = INTRO[i];
        setLayers({ ...SHELL, [id]: true });
        setIntroLayer(id);
        introTimers.current.push(window.setTimeout(() => step(i + 1), 820));
      } else {
        setLayers({ ...DEFAULTS });
        introActive.current = false;
        setIntroLayer(null);
      }
    };
    introTimers.current.push(window.setTimeout(() => step(0), 450));
  };

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let started = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started) {
        started = true;
        observer.disconnect();
        startIntro();
      }
    }, { threshold: .2 });
    observer.observe(stage);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => {
      if (motion.matches && introActive.current) {
        cancelIntro();
        setLayers({ ...DEFAULTS });
      }
    };
    motion.addEventListener("change", changed);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", changed);
      introTimers.current.forEach(id => window.clearTimeout(id));
      introTimers.current = [];
      introActive.current = false;
    };
  }, []);

  useEffect(() => {
    if (introRun > 0) startIntro();
  }, [introRun]);

  useEffect(() => {
    if (!showRoutes) onRoutesChange?.(true);
  }, [showRoutes, onRoutesChange]);

  const frameRef = useRef<Frame | null>(null);
  frameRef.current = {
    layers, time, anim: 0, flow, rainbow: command.rainbow,
    hazards: showHazards, uncertainty: showCep, baseline, constellation,
    command: commandView, mobile: false, compact: false,
    selected: hovered || selected,
    sprites: spritesRef.current, effects: effectsRef.current, now: 0, reduced: false,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const base = document.createElement("canvas");
    const bctx = base.getContext("2d");
    if (!bctx) return;
    let raf = 0, visible = true, last = 0, dirty = true;
    const opacity: Record<Layer, number> = { comms: 0, plumbing: 0, fire: 0, power: 0, animations: 0, routes: 1 };
    let width = 0, height = 0, dpr = 1;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const resize = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const nextW = canvas.clientWidth;
      const nextH = canvas.clientHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 800 ? 1.5 : 2);
      if (width === nextW && height === nextH && dpr === nextDpr) return;
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      base.width = canvas.width;
      base.height = canvas.height;
      dirty = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(canvas);
    let alive = true;
    canvas.dataset.sprites = "loading";
    preloadMuseumSprites().then(sprites => {
      if (!alive) return;
      spritesRef.current = sprites;
      canvas.dataset.sprites = String(Object.keys(sprites).length);
    });
    const fontsReady = () => { dirty = true; };
    document.fonts?.ready.then(fontsReady);

    const sync = () => {
      if (visible && !document.hidden) {
        if (!raf) raf = requestAnimationFrame(draw);
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const draw = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(draw);
      const mobile = window.innerWidth < 800;
      if (mobile && now - last < 1000 / 30) return;
      last = now;
      const f = frameRef.current;
      if (!f) return;
      const scale = width / BW;
      const compact = width < 650;
      if (dirty) {
        bctx.setTransform(dpr * scale, 0, 0, dpr * (height / BH), 0, 0);
        drawBase(bctx, compact);
        dirty = false;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr * scale, 0, 0, dpr * (height / BH), 0, 0);
      const anim = now / 1000;
      for (const id of Object.keys(opacity) as Layer[]) {
        const target = id === "routes" || f.layers[id] ? 1 : 0;
        opacity[id] = motion.matches ? target : opacity[id] + (target - opacity[id]) * .16;
        if (Math.abs(target - opacity[id]) < .005) opacity[id] = target;
      }
      drawDynamic(ctx, { ...f, anim, opacity, mobile, compact, rainbow: getCommandState().rainbow, sprites: spritesRef.current, effects: effectsRef.current, now: now / 1000, reduced: motion.matches });
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const toggle = (id: Layer) => {
    if (id === "routes") return;
    const next = !layers[id];
    const wasIntro = introActive.current;
    cancelIntro();
    setLayers(prev => ({ ...(wasIntro ? DEFAULTS : prev), [id]: next, routes: true }));
    if (!next) {
      setSelected(prev => prev?.layer === id ? null : prev);
      setHovered(null);
    }
  };

  const pick = (e: PointerEvent<HTMLCanvasElement>): Info | null => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * BW;
    const y = (e.clientY - r.top) / r.height * BH;
    const tolerance = Math.max(16, 14 * BW / r.width);
    const node = hitTest(x, y, layers, tolerance);
    if (node) return node;
    if (layers.animations) {
      const ex = EXHIBITS.find(ex => Math.abs(ex.x - x) < 145 && Math.abs(ex.y - y) < 105);
      if (ex) return ex;
    }
    const room = ROOMS.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (room) return {
      id: room.id,
      title: room.id === "d" ? "Hall D · Sprout Discovery Zone" : room.name + (room.area ? " · " + room.area : ""),
      detail: room.detail,
      x: room.x + room.w / 2,
      y: room.y + room.h / 2,
    };
    const exit = DOORS.find(d => d.exit && Math.hypot((d.axis === "h" ? d.c : d.fixed) - x, (d.axis === "h" ? d.fixed : d.c) - y) < 45);
    if (exit) return {
      id: exit.exit!, title: exit.exit!,
      detail: "Building entrance or emergency exit. We request every exterior door, its accessible clearance, and the outdoor assembly point.",
      x, y,
    };
    return null;
  };

  const changeZoom = (next: number) => {
    const stage = stageRef.current;
    const cx = stage ? (stage.scrollLeft + stage.clientWidth / 2) / Math.max(1, stage.scrollWidth) : .5;
    const cy = stage ? (stage.scrollTop + stage.clientHeight / 2) / Math.max(1, stage.scrollHeight) : .5;
    setZoom(next);
    requestAnimationFrame(() => {
      if (!stage) return;
      stage.scrollLeft = cx * stage.scrollWidth - stage.clientWidth / 2;
      stage.scrollTop = cy * stage.scrollHeight - stage.clientHeight / 2;
    });
  };

  const focusHall = (id: string) => {
    const stage = stageRef.current;
    const room = ROOMS.find(r => r.id === id);
    if (!stage || !room) return;
    setZoom(2);
    setSelected({ id: room.id, title: room.name + (room.area ? " · " + room.area : ""), detail: room.detail, x: room.x + room.w / 2, y: room.y + room.h / 2 });
    setHovered(null);
    requestAnimationFrame(() => {
      stage.scrollLeft = (room.x + room.w / 2) / BW * stage.scrollWidth - stage.clientWidth / 2;
      stage.scrollTop = (room.y + room.h / 2) / BH * stage.scrollHeight - stage.clientHeight / 2;
    });
  };

  const inspected = hovered || selected;
  const activeCount = LAYER_META.filter(l => layers[l.id]).length;
  const sample = sampleScenario(scenario, time);
  const status = flow === "meetup"
    ? "Family meet-up · Grand Atrium"
    : flow === "crowd"
      ? "Crowd flow · distributing visitors toward open exits"
      : sample.discrete.title;

  return (
    <div className="bp-card" data-blueprint="horizon" data-intro={introLayer || "rest"}>
      <div className="bp-toolbar">
        <div className="bp-toolbar-head">
          <div>
            <strong>Horizon Science Museum</strong>
            <span>Interactive building blueprint</span>
          </div>
        </div>
        <div className="bp-layer-controls">
        <div className="bp-pills" role="group" aria-label="Blueprint layers">
          {LAYER_META.map(l => l.id === "routes" ? (
            <span key={l.id} className="bp-live-routes"><i aria-hidden="true" />Live Routes · Always On</span>
          ) : (
            <button
              key={l.id}
              type="button"
              className={"bp-pill" + (introLayer === l.id ? " bp-intro" : "")}
              data-layer={l.id}
              aria-pressed={layers[l.id]}
              onClick={() => toggle(l.id)}
              style={{ "--bp-color": l.color } as React.CSSProperties}
            >
              <i aria-hidden="true" />
              <span>{l.label}</span>
              <b aria-label={layers[l.id] ? countLayer(l.id) + " active" : "off"}>{layers[l.id] ? countLayer(l.id) : "Off"}</b>
            </button>
          ))}
        </div>
        <div className="bp-toolbar-actions" role="group" aria-label="Blueprint layer actions">
          <button type="button" onClick={() => setIntroRun(n => n + 1)}><span aria-hidden="true">↻ </span>Replay Build</button>
          <div className="bp-all-control" role="group" aria-label="All optional layers">
            <button type="button" onClick={() => {
              cancelIntro();
              setLayers({ comms: true, plumbing: true, fire: true, power: true, animations: true, routes: true });
            }}>All On</button>
            <button type="button" onClick={() => {
              cancelIntro();
              setLayers({ ...SHELL });
              setSelected(null); setHovered(null);
            }}>All Off</button>
          </div>
        </div>
        </div>
        <div className="bp-build-status">
          <StableText alternatives={[
            "Building your museum view…",
            ...LAYER_META.map(l => "Showing " + l.label + " · Tap any layer to take control"),
            "Choose which building layers to show. Live routes and phone guidance always stay on.",
          ]}>
          {introLayer ? (
            <>{introLayer === "shell" ? "Building your museum view…" : "Showing " + LAYER_META.find(l => l.id === introLayer)?.label + " · Tap any layer to take control"}</>
          ) : "Choose which building layers to show. Live routes and phone guidance always stay on."}
          </StableText>
        </div>
      </div>

      <div className="bp-stage" ref={stageRef} data-zoomed={zoom > 1 ? "true" : "false"}>
        <canvas
          ref={canvasRef}
          role="img"
          tabIndex={0}
          aria-label="Horizon Science Museum architectural blueprint with building systems, animated exhibits, and evacuation routes"
          aria-describedby={uid + "-help"}
          style={{ width: `${zoom * 100}%` }}
          data-rainbow={command.rainbow ? "true" : "false"}
          onPointerMove={e => {
            if (e.pointerType !== "mouse") return;
            const hit = pick(e);
            setHovered(prev => prev?.id === hit?.id ? prev : hit);
            e.currentTarget.style.cursor = hit ? "pointer" : "default";
          }}
          onPointerLeave={() => setHovered(null)}
          onClick={e => {
            const hit = pick(e as unknown as PointerEvent<HTMLCanvasElement>);
            setSelected(hit);
            setHovered(null);
            if (layers.animations && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              const r = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - r.left) / r.width * BW;
              const y = (e.clientY - r.top) / r.height * BH;
              const room = ROOMS.find(room => ["a", "b", "c", "d"].includes(room.id) && x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h);
              if (room) {
                effectsRef.current = [...effectsRef.current.filter(effect => effect.hall !== room.id), { hall: room.id, start: performance.now() / 1000, x, y }];
                e.currentTarget.dataset.lastEffect = room.id;
              }
            }
          }}
          onKeyDown={e => { if (e.key === "Escape") { setSelected(null); setHovered(null); } }}
        />
      </div>

      <div className="bp-mobile-focus" role="group" aria-label="Blueprint close-up views">
        <button type="button" aria-pressed={zoom === 1} onClick={() => changeZoom(1)}>Full plan</button>
        {["a", "b", "c", "d"].map(id => (
          <button type="button" key={id} onClick={() => focusHall(id)}>Hall {id.toUpperCase()}</button>
        ))}
      </div>

      <PhoneReadout flow={flow} time={time} />

      <div className="bp-inspector" aria-live="polite">
        {inspected ? (
          <div className="bp-inspect-content">
            <span className="bp-inspect-dot" />
            <div><strong>{inspected.title}</strong><p>{inspected.detail}</p></div>
            <button type="button" className="bp-close" aria-label="Close blueprint inspector" onClick={() => { setSelected(null); setHovered(null); }}>×</button>
          </div>
        ) : (
          <p id={uid + "-help"} className="bp-help">Hover or tap a room, exhibit, or equipment symbol to explore the building.</p>
        )}
        {inspected ? <span id={uid + "-help"} hidden>Press Escape to clear the selection.</span> : null}
      </div>

      <div className="bp-footer">
        <div className="bp-flow" role="group" aria-label="Blueprint simulation">
          {([
            ["evacuation", "Evacuation"],
            ["meetup", "Meet-up"],
            ["crowd", "Crowd flow"],
          ] as [Flow, string][]).map(([id, name]) => (
            <button type="button" key={id} aria-pressed={flow === id} onClick={() => setFlow(id)}>{name}</button>
          ))}
        </div>
        <div className="bp-legend">
          {<>
            <span><i className="bp-red" />Baseline</span>
            <span><i className={command.rainbow ? "bp-rainbow" : "bp-blue"} />{command.rainbow ? "Rainbow Pierce route" : "Pierce guided"}</span>
          </>}
          <span className="bp-status"><StableText alternatives={[
                ...scenario.keyframes.map(k => k.title),
                "Family meet-up · Grand Atrium",
                "Crowd flow · distributing visitors toward open exits",
              ].map(t => t + " · 5/5 optional layers")}>{status} · {activeCount - 1}/5 optional layers</StableText></span>
        </div>
        <div className="bp-explore">
          <label className="bp-sr" htmlFor={uid + "-select"}>Inspect blueprint item</label>
          <select id={uid + "-select"} value={selected?.id || ""} onChange={e => {
            const id = e.target.value;
            const room = ROOMS.find(r => r.id === id);
            const item = [...NODES, ...EXHIBITS].find(n => n.id === id);
            setHovered(null);
            setSelected(item || (room ? { id: room.id, title: room.name, detail: room.detail, x: room.x + room.w / 2, y: room.y + room.h / 2 } : null));
          }}>
            <option value="">Explore items…</option>
            <optgroup label="Rooms">
              {ROOMS.map(r => <option key={r.id} value={r.id}>{r.name}{r.id === "entry" ? " · SOUTH ENTRY" : ""}</option>)}
            </optgroup>
            {layers.animations && <optgroup label="Exhibits">{EXHIBITS.map(n => <option key={n.id} value={n.id}>{n.title}</option>)}</optgroup>}
            <optgroup label="Active equipment">
              {NODES.filter(n => n.layer && layers[n.layer]).map(n => <option key={n.id} value={n.id}>{n.title}</option>)}
            </optgroup>
          </select>
          <div className="bp-zoom" role="group" aria-label="Blueprint zoom">
            <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => changeZoom(Math.max(1, zoom - .5))}>−</button>
            <button type="button" aria-label="Fit entire blueprint" onClick={() => changeZoom(1)}>{zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}</button>
            <button type="button" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => changeZoom(Math.min(3, zoom + .5))}>+</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PhoneReadout({ flow, time }: { flow: Flow; time: number }) {
  const [packet, setPacket] = useState(1);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setPacket(n => n + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const g = phoneGuidance(flow, time);
  const alternatives = useMemo(() => {
    const instruction = new Set<string>(), zone = new Set<string>(), status = new Set<string>(), destination = new Set<string>();
    for (let t = 0; t <= 22; t += .25) {
      const v = phoneGuidance(flow, t);
      instruction.add(v.instruction); zone.add(v.zone); status.add(v.status); destination.add(v.destination);
    }
    return { instruction: [...instruction], zone: [...zone], status: [...status], destination: [...destination] };
  }, [flow]);
  return (
    <section className="bp-phone" aria-label="Sent to Your Phone" data-phone-time={time.toFixed(1)}>
      <div className="bp-phone-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="2.5" width="12" height="19" rx="3" />
          <path d="M10.5 5.5h3M12 17h.01" />
        </svg>
      </div>
      <div className="bp-phone-main">
        <div className="bp-phone-top">
          <strong>Sent to Your Phone</strong>
          <span className="bp-phone-live"><i />Live</span>
        </div>
        <p className="bp-phone-instruction"><StableText alternatives={alternatives.instruction}>{g.instruction}</StableText></p>
        <div className="bp-phone-progress" aria-hidden="true"><span style={{ width: Math.round(g.progress * 100) + "%" }} /></div>
      </div>
      <div className="bp-phone-metrics">
        <div><span>ETA</span><strong>{g.eta}s</strong></div>
        <div><span>Distance</span><strong>{g.feet} ft</strong></div>
        <div className="bp-phone-zone"><span>Current zone</span><strong><StableText alternatives={alternatives.zone}>{g.zone}</StableText></strong></div>
      </div>
      <div className={"bp-phone-alert" + (g.alert ? " is-alert" : "")}>
        <strong><StableText alternatives={alternatives.status}>{g.status}</StableText></strong>
        <span><StableText alternatives={alternatives.destination.map(d => "Destination: " + d + " · Update 999")}>{"Destination: " + g.destination + " · Update " + packet}</StableText></span>
      </div>
    </section>
  );
}

export function BlueprintShowcase({ initialScenario = null }: { initialScenario?: Scenario | null }) {
  const [scenario, setScenario] = useState<Scenario | null>(initialScenario);
  const showcaseRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (initialScenario) return;
    let alive = true;
    loadSim("venue-cep-evac.json").then(d => { if (alive) setScenario(d.scenario); }).catch(() => undefined);
    return () => { alive = false; };
  }, [initialScenario]);
  const clock = useSimClock(scenario?.playback.duration_s ?? 22, true, showcaseRef);
  if (!scenario) return <div className="panel panel-pad muted">Loading museum blueprint…</div>;
  return (
    <section className="section" id="museum-blueprint" ref={showcaseRef}>
      <div className="shell">
        <div className="section-head">
          <div className="kicker">Pierce reference venue</div>
          <h2>Every layer of the building.</h2>
          <p className="lede">Explore a fictional museum and the building information we use to plan a Pierce installation.</p>
        </div>
        <div className="panel bp-showcase">
          <BlueprintSimCanvas scenario={scenario} time={clock.time} />
          <div className="sim-hud">
            <button className="btn" type="button" onClick={() => clock.setPlaying(!clock.playing)}>{clock.playing ? "Pause" : "Play"}</button>
            <button className="btn" type="button" onClick={() => clock.setTime(0)}>Reset</button>
            <label className="muted" style={{ flex: 1, minWidth: 140 }}>
              Timeline
              <input className="range" type="range" min={0} max={scenario.playback.duration_s} step={.05} value={clock.time}
                onChange={e => { clock.setPlaying(false); clock.setTime(Number(e.target.value)); }} />
            </label>
            <span className="mono">{clock.time.toFixed(1)}s</span>
          </div>
        </div>
      </div>
    </section>
  );
}
