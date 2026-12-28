"use client";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";

import QRCode from "qrcode";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import {
  VENUES, CATEGORY_LABELS, blockedNodes, directions, eta, exitsOf, findRoute,
  floorLabel, makeGraph, makePin, positionAlong,
  type Category, type Graph, type Pin, type Route, type Venue,
} from "@/lib/pierceLive";
import { PierceLiveMap, pointInsideVenue, type MapMode, type Star } from "@/components/PierceLiveMap";
import { PierceBuild36Gallery, SimulatedDataNotice } from "@/components/PierceBuild36Gallery";
import "@/app/pierce-live.css";

type Tab = "map" | "group" | "meetup" | "pins" | "handoff" | "nearby";
type Target = { kind: "node"; id: string } | { kind: "star"; id: string };
type Receipt = { payload: string; child: string; from: string; to: string };
type Log = { id: number; time: string; text: string };
type State = {
  floor: number; you: string; target: Target; emergency: boolean; fire: string | null;
  pins: Pin[]; stars: Star[]; meeting: string; confirmedMeeting: string | null;
  meetupProgress: number; meetupRunning: boolean;
  custody: Record<string, string>; logs: Log[]; receipt: Receipt | null;
  progress: number; walking: boolean; arrived: boolean; checkedIn: boolean;
  sequence: number;
};

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "map", label: "Map", icon: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15" },
  { id: "group", label: "Constellation", icon: "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z" },
  { id: "meetup", label: "Meet-Up", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm9 0a3 3 0 1 0 0-6M2 20v-2a6 6 0 0 1 12 0v2m2-7a5 5 0 0 1 6 5v2" },
  { id: "pins", label: "Pins", icon: "M12 22s7-8 7-13a7 7 0 0 0-14 0c0 5 7 13 7 13zm0-10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" },
  { id: "handoff", label: "Handoff", icon: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM14 20h1M20 14h1" },
  { id: "nearby", label: "Nearby", icon: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2 5 5" },
];
const COLORS = ["#f9a8d4", "#fde047", "#86efac", "#c4b5fd", "#fdba74", "#67e8f9", "#fca5a5"];

function initialState(v: Venue): State {
  return {
    floor: 0, you: v.start, target: { kind: "node", id: v.defaultTarget },
    emergency: false, fire: null, pins: [],
    stars: [
      { id: "maya", name: "Maya", node: "0:r4", color: COLORS[0] },
      { id: "leo", name: "Leo", node: "1:r0", color: COLORS[1], child: true },
      { id: "sam", name: "Sam", node: "1:r1", color: COLORS[2] },
      { id: "grandpa", name: "Grandpa", node: "2:r0", color: COLORS[3] },
      { id: "nina", name: "Nina", node: "2:r1", color: COLORS[4], child: true },
    ],
    meeting: v.meetings[0], confirmedMeeting: null, meetupProgress: 0, meetupRunning: false,
    custody: { leo: "you", nina: "sam" }, logs: [], receipt: null,
    progress: 0, walking: false, arrived: false, checkedIn: false, sequence: 1,
  };
}

function activeRoute(g: Graph, s: State): Route | null {
  if (s.emergency) return findRoute(g, s.you, exitsOf(g), s.fire, true);
  const target = s.target.kind === "star" ? s.stars.find(st => st.id === s.target.id)?.node : s.target.id;
  return target ? findRoute(g, s.you, target) : null;
}

function settle(v: Venue, s: State): State {
  if (s.progress <= 0) return { ...s, walking: false };
  const g = makeGraph(v, s.pins);
  const r = activeRoute(g, s);
  const p = positionAlong(g, r, s.progress);
  let you = s.you;
  if (r && p) {
    const i = p.index;
    const a = g.nodes[r.nodes[i]], b = g.nodes[r.nodes[i + 1]];
    you = a.id;
    if (b && a.floor === b.floor && Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(p.x - a.x, p.y - a.y)) you = b.id;
    if (b && a.floor !== b.floor && p.floor === b.floor) you = b.id;
  }
  return { ...s, you, progress: 0, walking: false };
}

function personName(s: State, id: string) {
  return id === "you" ? "You" : s.stars.find(st => st.id === id)?.name || "Unavailable";
}

function timestamp() {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });
}

function Icon({ d }: { d: string }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}

function QR({ payload }: { payload: string }) {
  const qr = useMemo(() => {
    const code = QRCode.create(payload, { errorCorrectionLevel: "M" });
    let d = "";
    for (let y = 0; y < code.modules.size; y++) {
      for (let x = 0; x < code.modules.size; x++) {
        if (code.modules.data[y * code.modules.size + x]) d += `M${x + 4} ${y + 4}h1v1h-1z`;
      }
    }
    return { d, size: code.modules.size + 8 };
  }, [payload]);
  return (
    <svg className="ppl-qr" viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label="Offline custody transfer QR code" data-testid="ppl-qr" data-payload={payload} shapeRendering="crispEdges">
      <rect width={qr.size} height={qr.size} fill="#fff" />
      <path d={qr.d} fill="#06152b" />
    </svg>
  );
}

export function PierceLiveSimulator() {
  const [venueIndex, setVenueIndex] = useState(0);
  const [states, setStates] = useState<State[]>(() => VENUES.map(initialState));
  const [tab, setTab] = useState<Tab>("map");
  const [view, setView] = useState<"2d" | "3d">("2d");
  const [mode, setMode] = useState<MapMode>("navigate");
  const [pinName, setPinName] = useState("Stroller Parked");
  const [newStar, setNewStar] = useState("");
  const [filter, setFilter] = useState<Category | "all">("all");
  const [childId, setChildId] = useState("leo");
  const [guardianId, setGuardianId] = useState("maya");
  const [groupPaused, setGroupPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const uid = useId();

  const v = VENUES[venueIndex];
  const s = states[venueIndex];
  const g = useMemo(() => makeGraph(v, s.pins), [v, s.pins]);
  const route = useMemo(() => activeRoute(g, s), [g, s.you, s.target, s.emergency, s.fire, s.stars]); // eslint-disable-line react-hooks/exhaustive-deps
  const baseline = useMemo(() => s.emergency ? findRoute(g, s.you, exitsOf(g)) : null, [g, s.emergency, s.you]);
  const steps = useMemo(() => directions(v, g, route), [v, g, route]);
  const position = positionAlong(g, route, s.progress) || g.nodes[s.you];
  const destination = route ? route.nodes[route.nodes.length - 1] : undefined;
  const targetStar = s.target.kind === "star" ? s.stars.find(st => st.id === s.target.id) : undefined;
  const destinationName = s.emergency
    ? (destination ? g.nodes[destination].name : "No safe exit")
    : targetStar ? targetStar.name : (g.nodes[s.target.id]?.name || "Choose a destination");

  function update(fn: (prev: State, venue: Venue) => State) {
    setStates(all => all.map((prev, i) => i === venueIndex ? fn(prev, VENUES[i]) : prev));
  }

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(entries => setVisible(entries[0].isIntersecting), { threshold: 0 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [tab, venueIndex]);

  useEffect(() => {
    if (!visible || !s.walking) return;
    let raf = 0;
    let last = performance.now();
    let accumulated = 0;
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      accumulated += dt;
      if (accumulated >= 32) {
        const delta = accumulated;
        accumulated = 0;
        setStates(all => all.map((prev, i) => {
          if (i !== venueIndex || !prev.walking) return prev;
          const venue = VENUES[i];
          const graph = makeGraph(venue, prev.pins);
          const r = activeRoute(graph, prev);
          if (!r) return { ...prev, walking: false, progress: 0 };
          const duration = Math.max(4000, Math.min(10000, r.distance * 28));
          const progress = Math.min(1, prev.progress + delta / duration);
          if (progress >= 1) {
            const end = r.nodes[r.nodes.length - 1];
            return { ...prev, you: end, floor: graph.nodes[end].floor, progress: 0, walking: false, arrived: true };
          }
          const p = positionAlong(graph, r, progress);
          return { ...prev, progress, floor: p ? p.floor : prev.floor };
        }));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible, s.walking, venueIndex]);

  useEffect(() => {
    if (!visible || groupPaused) return;
    const timer = window.setInterval(() => {
      setStates(all => all.map((prev, i) => {
        if (i !== venueIndex || prev.meetupRunning) return prev;
        const venue = VENUES[i];
        const graph = makeGraph(venue, prev.pins);
        const blocked = blockedNodes(graph, prev.emergency ? prev.fire : null);
        const rooms = Object.values(venue.nodes).filter(n => n.room && !blocked.has(n.id));
        let next = prev;
        const index = prev.sequence % Math.max(1, prev.stars.length);
        const star = prev.stars[index];
        if (!star) return prev;
        // Keep a tracked Star steady while Your Star is walking toward them.
        if ((prev.walking || prev.progress > 0) && !prev.emergency && prev.target.kind === "star" && prev.target.id === star.id) {
          return { ...prev, sequence: prev.sequence + 1 };
        }
        let target = star.target;
        if (!target || target === star.node || blocked.has(target)) {
          const local = rooms.filter(n => n.floor === graph.nodes[star.node]?.floor && n.id !== star.node);
          const choices = local.length ? local : rooms;
          target = choices[(prev.sequence * 3 + index) % choices.length]?.id;
        }
        const r = target ? findRoute(graph, star.node, target, prev.fire, prev.emergency) : null;
        if (r && r.nodes.length > 1) {
          // Move two graph steps to make the group's movement noticeable.
          const node = r.nodes[Math.min(2, r.nodes.length - 1)];
          if (prev.progress > 0 && !prev.emergency && prev.target.kind === "star" && prev.target.id === star.id) return prev;
          next = { ...prev, stars: prev.stars.map(st => st.id === star.id ? { ...st, node, target } : st) };
        }
        return { ...next, sequence: next.sequence + 1 };
      }));
    }, 3500);
    return () => window.clearInterval(timer);
  }, [visible, groupPaused, venueIndex]);

  useEffect(() => {
    if (!visible || !s.meetupRunning) return;
    const timer = window.setInterval(() => {
      setStates(all => all.map((prev, i) => {
        if (i !== venueIndex || !prev.meetupRunning) return prev;
        const p = Math.min(1, prev.meetupProgress + 0.05);
        return { ...prev, meetupProgress: p, meetupRunning: p < 1 };
      }));
    }, 250);
    return () => window.clearInterval(timer);
  }, [visible, s.meetupRunning, venueIndex]);

  function changeTab(next: Tab) {
    setTab(next);
    setMessage("");
    setMode(next === "pins" ? "pin" : next === "map" && s.emergency ? "fire" : "navigate");
  }

  function switchVenue(i: number) {
    setStates(all => all.map(prev => prev.walking ? { ...prev, walking: false } : prev));
    setVenueIndex(i);
    setMessage("");
    setFilter("all");
    const next = states[i];
    setMode(tab === "pins" ? "pin" : tab === "map" && next.emergency ? "fire" : "navigate");
  }

  function navigate(id: string, autoWalk = false) {
    update((prev, venue) => {
      const base = settle(venue, prev);
      return { ...base, emergency: false, fire: null, target: { kind: "node", id }, progress: 0, walking: autoWalk, arrived: false };
    });
    setTab("map");
    setMode("navigate");
    setMessage(s.emergency ? "Returned to Normal mode for destination routing." : "");
  }

  function routeToStar(id: string) {
    update((prev, venue) => ({
      ...settle(venue, prev), emergency: false, fire: null,
      target: { kind: "star", id }, arrived: false,
    }));
    setTab("map");
    setMode("navigate");
    setMessage("");
  }

  function setEmergency(on: boolean) {
    update((prev, venue) => {
      const base = settle(venue, prev);
      if (!on) return { ...base, emergency: false, fire: null, arrived: false };
      const graph = makeGraph(venue, base.pins);
      let fire = venue.defaultFire;
      const normal = findRoute(graph, base.you, exitsOf(graph));
      if (base.you !== venue.start && normal) {
        const middle = normal.nodes.slice(1, -1).filter(id => graph.nodes[id].floor === graph.nodes[base.you].floor && graph.nodes[id].category === "corridor");
        if (middle.length) fire = middle[Math.floor(middle.length / 2)];
      }
      if (fire === base.you) fire = venue.defaultFire;
      return { ...base, emergency: true, fire, floor: graph.nodes[fire].floor, arrived: false, checkedIn: false };
    });
    setTab("map");
    setMode(on ? "fire" : "navigate");
    setMessage("");
  }

  function moveFire(id: string) {
    update((prev, venue) => {
      const base = settle(venue, prev);
      return { ...base, emergency: true, fire: id, arrived: false };
    });
    setMessage("");
  }

  function dropPin(x: number, y: number, floor = s.floor) {
    if (!pointInsideVenue(v, x, y)) {
      setMessage("Tap inside the venue outline to drop a shared pin.");
      return;
    }
    if (s.pins.length >= 12) {
      setMessage("This demo supports up to 12 shared pins. Remove a pin to add another.");
      return;
    }
    update((prev, venue) => {
      let seq = prev.sequence;
      while (prev.pins.some(p => p.id === `pin-${seq}`)) seq++;
      const id = `pin-${seq}`;
      const pin = makePin(venue, id, pinName.trim() || "Shared pin", floor, Math.round(x * 10) / 10, Math.round(y * 10) / 10);
      return { ...prev, pins: [...prev.pins, pin], sequence: seq + 1 };
    });
    setMessage(`Shared pin “${pinName.trim() || "Shared pin"}” dropped.`);
  }

  function dropHere() {
    const p = position;
    dropPin(p.x, p.y, p.floor);
    update(prev => ({ ...prev, floor: p.floor }));
  }

  function removePin(id: string) {
    update((prev, venue) => {
      const pin = prev.pins.find(p => p.id === id);
      if (!pin) return prev;
      const base = settle(venue, prev);
      const fallback = pin.anchors[0]?.id || venue.start;
      return {
        ...base,
        you: base.you === id ? fallback : base.you,
        pins: base.pins.filter(p => p.id !== id),
        target: base.target.kind === "node" && base.target.id === id ? { kind: "node", id: venue.defaultTarget } : base.target,
        meeting: base.meeting === id ? venue.meetings[0] : base.meeting,
        confirmedMeeting: base.confirmedMeeting === id ? null : base.confirmedMeeting,
      };
    });
  }

  function addStar(e: FormEvent) {
    e.preventDefault();
    const name = newStar.trim();
    if (!name || s.stars.length >= 9) return;
    update((prev, venue) => {
      const id = `star-${prev.sequence}-${prev.stars.length}`;
      return {
        ...prev, sequence: prev.sequence + 1,
        stars: [...prev.stars, { id, name, node: prev.you.startsWith("pin-") ? venue.start : prev.you, color: COLORS[prev.stars.length % COLORS.length] }],
      };
    });
    setNewStar("");
  }

  function removeStar(id: string) {
    update((prev, venue) => {
      const base = settle(venue, prev);
      const custody = { ...base.custody };
      delete custody[id];
      for (const child of Object.keys(custody)) if (custody[child] === id) custody[child] = "you";
      return {
        ...base, stars: base.stars.filter(st => st.id !== id), custody, receipt: null,
        target: base.target.kind === "star" && base.target.id === id ? { kind: "node", id: venue.defaultTarget } : base.target,
      };
    });
  }

  function toggleWalk() {
    update((prev, venue) => {
      const graph = makeGraph(venue, prev.pins);
      const r = activeRoute(graph, prev);
      if (!r || r.nodes.length < 2) return prev;
      return { ...prev, walking: !prev.walking, arrived: false, floor: positionAlong(graph, r, prev.progress)?.floor ?? prev.floor };
    });
  }

  function reset() {
    update((_, venue) => initialState(venue));
    setTab("map"); setMode("navigate"); setView("2d"); setMessage("");
    setChildId("leo"); setGuardianId("maya");
  }

  const children = s.stars.filter(st => st.child);
  const guardians = [{ id: "you", name: "You" }, ...s.stars.filter(st => !st.child).map(st => ({ id: st.id, name: st.name }))];
  const child = children.find(c => c.id === childId) || children[0];
  const holder = child ? (s.custody[child.id] || "you") : "you";
  const eligible = guardians.filter(gd => gd.id !== holder);
  const receiver = eligible.find(gd => gd.id === guardianId) || eligible[0];

  function generateQR() {
    if (!child || !receiver) return;
    update(prev => {
      const seq = prev.sequence + 1;
      const from = prev.custody[child.id] || "you";
      const payload = `PIERCE-DEMO-CUSTODY:${v.id}:${encodeURIComponent(child.name)}:${encodeURIComponent(personName(prev, from))}->${encodeURIComponent(receiver.name)}:${seq}`;
      return { ...prev, sequence: seq, receipt: { payload, child: child.id, from, to: receiver.id } };
    });
  }

  function transfer() {
    update(prev => {
      const r = prev.receipt;
      if (!r || (prev.custody[r.child] || "you") !== r.from) return prev;
      const log = {
        id: prev.sequence + 1, time: timestamp(),
        text: `${personName(prev, r.child)} transferred from ${personName(prev, r.from)} to ${personName(prev, r.to)}. Verified offline.`,
      };
      return { ...prev, custody: { ...prev.custody, [r.child]: r.to }, receipt: null, logs: [log, ...prev.logs], sequence: prev.sequence + 1 };
    });
  }

  const meetingParticipants = [{ id: "you", name: "You", node: s.you, color: "#60A5FA" }, ...s.stars];
  const meetingRoutes = useMemo(() => {
    if (tab !== "meetup") return [];
    return [{ id: "you", name: "You", node: s.you, color: "#60A5FA" }, ...s.stars].map(p => ({
      ...p, route: findRoute(g, p.node, s.meeting, s.fire, s.emergency),
    }));
  }, [tab, g, s.you, s.stars, s.meeting, s.fire, s.emergency]);

  const nearby = useMemo(() => {
    if (tab !== "nearby") return [];
    return Object.values(g.nodes)
      .filter(n => n.room && (filter === "all" ? n.category !== "attraction" : n.category === filter))
      .map(n => ({ n, r: findRoute(g, s.you, n.id, s.fire, s.emergency) }))
      .sort((a, b) => (a.r?.distance ?? Infinity) - (b.r?.distance ?? Infinity));
  }, [tab, g, filter, s.you, s.fire, s.emergency]);

  function floorControls() {
    return (
      <div className="ppl-floors" role="group" aria-label="Choose floor or deck">
        {v.floors.map((f, i) => (
          <button type="button" key={f.short} aria-pressed={s.floor === i} data-testid={`ppl-floor-${i}`}
            onClick={() => update(prev => ({ ...prev, floor: i, walking: false }))}>
            <strong>{f.short}</strong><span>{f.name}</span>
          </button>
        ))}
      </div>
    );
  }

  const canWalk = !!route && route.nodes.length > 1;
  const fireNode = s.fire ? g.nodes[s.fire] : null;
  const baselineBlocked = !!(baseline && s.fire && baseline.nodes.some(id => blockedNodes(g, s.fire).has(id) || g.nodes[id].category === "elevator"));

  function mapNode(id: string) {
    if (mode === "fire" && s.emergency) moveFire(id);
    else navigate(id);
  }

  const mapProps = {
    venue: v, graph: g, floor: s.floor, view, route, baseline,
    you: position, stars: s.stars, pins: s.pins, fire: s.fire, emergency: s.emergency,
    mode, destination, onNode: mapNode, onPoint: (x: number, y: number) => dropPin(x, y), onStar: routeToStar,
  };

  return (
    <div className="ppl-layout" ref={root} data-testid="pierce-live-app" data-venue={v.id} data-tab={tab} data-emergency={s.emergency ? "true" : "false"}>
      <div className="ppl-phone">
        <div className="ppl-status">
          <span className="ppl-brand">Pierce Pass</span>
          <span>100% OFFLINE · ZERO MICROPHONES</span>
        </div>
        <div className="ppl-venues" role="group" aria-label="Choose a Universe">
          {VENUES.map((venue, i) => (
            <button type="button" key={venue.id} aria-pressed={venueIndex === i} aria-label={venue.name}
              data-testid={`ppl-venue-${venue.id}`} onClick={() => switchVenue(i)}>{venue.short}</button>
          ))}
        </div>
        <div className="ppl-header">
          <div>
            <h3>{v.name}</h3>
            <p>{v.category} · Universe</p>
          </div>
          <span className="ppl-offline"><i /> Offline-ready</span>
        </div>

        <div className="ppl-body" ref={body}>
          {tab === "map" && (
            <div className="ppl-map-screen">
              <div className="ppl-toolbar">
                <div className="ppl-segment" role="group" aria-label="Map view">
                  <button type="button" aria-pressed={view === "2d"} onClick={() => setView("2d")} data-testid="ppl-view-2d">2D Blueprint</button>
                  <button type="button" aria-pressed={view === "3d"} onClick={() => setView("3d")} data-testid="ppl-view-3d">3D Cutaway</button>
                </div>
                <button type="button" className={s.emergency ? "ppl-normal" : "ppl-emergency-btn"} onClick={() => setEmergency(!s.emergency)} data-testid="ppl-emergency">
                  {s.emergency ? "Return to Normal" : "Simulate Fire"}
                </button>
              </div>
              <div className={"ppl-banner" + (s.emergency ? " is-emergency" : "")} data-testid="ppl-banner">
                {s.emergency ? <strong>DEMO SIMULATION · Simulated Fire Demo</strong> : <span>Normal · Pierce Pass <span className="ppl-banner-sub">Tap a room to navigate</span></span>}
              </div>
              {floorControls()}
              <PierceLiveMap {...mapProps} />
              <div className="ppl-route-card">
                <div className="ppl-route-top">
                  <div className="ppl-route-title">
                    <span className="ppl-kicker">{s.emergency ? "PIERCE THRU · SAFE REROUTE" : "YOUR STAR → DESTINATION"}</span>
                    <strong data-testid="ppl-destination">{destinationName}</strong>
                  </div>
                  <button type="button" className="ppl-primary ppl-walk" onClick={toggleWalk} disabled={!canWalk} data-testid="ppl-walk">
                    {s.walking ? "Pause" : s.progress > 0 ? "Resume" : s.arrived ? "Arrived" : "Walk Route"}
                  </button>
                </div>
                <div className="ppl-metrics" data-testid="ppl-metrics">
                  <span>{route ? `${route.distance} ft` : "—"}</span>
                  <span>{route ? eta(route.seconds) : "Unavailable"}</span>
                  <span>{destination ? v.floors[g.nodes[destination].floor].short : ""}</span>
                </div>
                <div className="ppl-progress" aria-hidden="true"><i style={{ width: `${s.arrived ? 100 : s.progress * 100}%` }} /></div>
              </div>

              <div className="ppl-details">
                {s.emergency && (
                  <div className="ppl-alert" data-testid="ppl-alert">
                    <strong>Hazard avoided: {fireNode ? `${fireNode.name} · ${v.floors[fireNode.floor].short}` : "None"}</strong>
                    <p>{baselineBlocked ? "The previous evacuation route is blocked. " : ""}Elevators are disabled. Follow the blue route to the nearest safe exit or muster station.</p>
                    <div className="ppl-legend"><span><i className="blue" />Safe Pierce Thru route</span><span><i className="red" />Previous route</span></div>
                    <div className="ppl-compare" data-testid="ppl-compare">
                      <span>Previous: {baseline ? `${baseline.distance} ft to ${g.nodes[baseline.nodes[baseline.nodes.length - 1]].name}` : "—"}</span>
                      <span>Safe: {route ? `${route.distance} ft to ${destinationName}` : "No safe route"}</span>
                    </div>
                    <label className="ppl-field">Move simulated fire
                      <select value={s.fire || ""} onChange={e => {
                        const id = e.target.value;
                        moveFire(id);
                      }} aria-label="Move simulated fire">
                        {Object.values(v.nodes).filter(n => n.room || n.category === "corridor" || n.category === "stairs" || n.category === "elevator")
                          .filter((n, i, arr) => n.floor === s.floor || n.id === s.fire)
                          .map(n => <option key={n.id} value={n.id}>{v.floors[n.floor].short} · {n.name}{n.category === "corridor" ? ` (${n.x < 146 ? "west" : n.x > 252 ? "east" : "center"})` : ""}</option>)}
                      </select>
                    </label>
                    <div className="ppl-row-buttons">
                      <button type="button" aria-pressed={mode === "fire"} onClick={() => setMode("fire")}>Tap map to move fire</button>
                      <button type="button" aria-pressed={mode === "navigate"} onClick={() => setMode("navigate")}>Tap map to navigate</button>
                    </div>
                    <p className="ppl-small">In Navigate mode, selecting a destination returns to Normal.</p>
                    <CompactDisclaimer summary="Pending final Apple approval" title="Critical Alerts notice" action="Full notice"><p>Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb.</p></CompactDisclaimer>
                    <button type="button" onClick={() => update(prev => ({ ...prev, checkedIn: true }))} disabled={s.checkedIn}>
                      {s.checkedIn ? "Checked in · I'm OK" : "I'm OK · Check in"}
                    </button>
                    <p className="ppl-small">Super Sky: authorized responders receive this simulated check-in. Human-triggered only; never auto-dials 911. Follow official instructions.</p>
                  </div>
                )}
                <div className="ppl-section-head"><h4>Turn-by-turn directions</h4><span>{s.arrived ? "Arrived" : `${steps.length} steps`}</span></div>
                <ol className="ppl-directions" data-testid="ppl-directions">{steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
                <p className="ppl-small">Your Star: {g.nodes[s.you]?.name} · {floorLabel(v, g.nodes[s.you]?.floor ?? 0)}. Simulated route.</p>
              </div>
            </div>
          )}

          {tab === "group" && (
            <div className="ppl-panel">
              <div className="ppl-section-head"><div><span className="ppl-kicker">CONSTELLATION</span><h4 className="ppl-title">Your Constellation</h4></div>
                <button type="button" onClick={() => setGroupPaused(p => !p)}>{groupPaused ? "Resume" : "Pause"}</button>
              </div>
              <p className="ppl-small">{s.stars.length + 1} Stars sharing locations with consent. Universe → Sky → Constellation → Stars.</p>
              <div className="ppl-list">
                <div className="ppl-item">
                  <span className="ppl-avatar" style={{ background: "#60A5FA" }}>Y</span>
                  <div className="ppl-item-copy"><strong>You · Your Star</strong><span>{g.nodes[s.you].name} · {v.floors[g.nodes[s.you].floor].short}</span></div>
                </div>
                {s.stars.map(st => {
                  const n = g.nodes[st.node];
                  const r = findRoute(g, s.you, st.node, s.fire, s.emergency);
                  return (
                    <div className="ppl-item ppl-star" key={st.id} data-testid={`ppl-star-${st.id}`}>
                      <span className="ppl-avatar" style={{ background: st.color }}>{st.name.slice(0, 1).toUpperCase()}</span>
                      <div className="ppl-item-copy"><strong>{st.name}{st.child ? " · Child" : ""}</strong>
                        <span>{n.name} · {v.floors[n.floor].short}</span>
                        <span>{r ? `${r.distance} ft · ${eta(r.seconds)}` : "No safe route"}</span>
                      </div>
                      <button type="button" className="ppl-primary" onClick={() => routeToStar(st.id)} aria-label={`Route to ${st.name}`}>Route to {st.name}</button>
                      <button type="button" className="ppl-remove" onClick={() => removeStar(st.id)} aria-label={`Remove ${st.name}`}>×</button>
                    </div>
                  );
                })}
              </div>
              <form className="ppl-form" onSubmit={addStar}>
                <label className="ppl-field" htmlFor={`${uid}-star`}>Add a Star</label>
                <div><input id={`${uid}-star`} value={newStar} maxLength={24} onChange={e => setNewStar(e.target.value)} placeholder="Name" />
                  <button type="submit" disabled={!newStar.trim() || s.stars.length >= 9}>Add Star</button></div>
              </form>
              <p className="ppl-small">Sky includes participating venue guests only within their authorized sharing scope.</p>
            </div>
          )}

          {tab === "meetup" && (
            <div className="ppl-panel">
              <span className="ppl-kicker">CONSTELLATION · RALLY POINT</span>
              <h4 className="ppl-title">Meet-Up</h4>
              <label className="ppl-field">Meeting spot
                <select aria-label="Meeting spot" value={s.meeting} onChange={e => {
                  const id = e.target.value;
                  update(prev => ({ ...prev, meeting: id, confirmedMeeting: null, meetupProgress: 0, meetupRunning: false, floor: g.nodes[id].floor }));
                }}>
                  <optgroup label="Suggested meeting spots">{v.meetings.map(id => <option key={id} value={id}>{g.nodes[id].name} · {v.floors[g.nodes[id].floor].short}</option>)}</optgroup>
                  <optgroup label="All locations">{Object.values(v.nodes).filter(n => n.room && !v.meetings.includes(n.id)).map(n => <option key={n.id} value={n.id}>{n.name} · {v.floors[n.floor].short}</option>)}</optgroup>
                  {s.pins.length > 0 && <optgroup label="Shared pins">{s.pins.map(p => <option key={p.id} value={p.id}>{p.name} · {v.floors[p.floor].short}</option>)}</optgroup>}
                </select>
              </label>
              {floorControls()}
              <PierceLiveMap {...mapProps} compact view="2d" mode="navigate" route={null} baseline={null}
                destination={s.meeting}
                extraRoutes={meetingRoutes.map(p => ({ id: p.id, route: p.route, color: p.color }))}
                you={s.meetupProgress > 0 ? positionAlong(g, meetingRoutes[0]?.route || null, s.meetupProgress) : position}
                onNode={id => {
                  if (g.nodes[id]) update(prev => ({ ...prev, meeting: id, confirmedMeeting: null, meetupProgress: 0, meetupRunning: false }));
                }}
                onStar={() => {}} />
              <div className="ppl-meetup-actions">
                <button type="button" className="ppl-primary" data-testid="ppl-set-meetup"
                  disabled={!meetingRoutes.some(p => p.route) || (s.emergency && blockedNodes(g, s.fire).has(s.meeting))}
                  onClick={() => update(prev => ({ ...prev, confirmedMeeting: prev.meeting, meetupProgress: 0, meetupRunning: true }))}>
                  Set Meet-Up
                </button>
                <button type="button" onClick={() => navigate(s.meeting, true)}>Route me there</button>
              </div>
              <div className="ppl-confirmation" role="status" data-testid="ppl-meetup-status">
                {s.confirmedMeeting
                  ? `Meet-up confirmed at ${g.nodes[s.confirmedMeeting].name}. Shared with ${meetingParticipants.length} Stars.`
                  : "Previewing routes. Set Meet-Up to share this rally point."}
              </div>
              <div className="ppl-list">
                {meetingRoutes.map(p => (
                  <div className="ppl-item" key={p.id} data-testid="ppl-meetup-person">
                    <span className="ppl-avatar" style={{ background: p.color }}>{p.name.slice(0, 1)}</span>
                    <div className="ppl-item-copy"><strong>{p.name}</strong><span>{g.nodes[p.node].name} · {v.floors[g.nodes[p.node].floor].short}</span></div>
                    <div className="ppl-item-end"><strong>{p.route ? eta(Math.round(p.route.seconds * (1 - s.meetupProgress))) : "No safe route"}</strong><span>{p.route ? `${p.route.distance} ft` : ""}</span></div>
                  </div>
                ))}
              </div>
              <p className="ppl-small">Map shows routes on {floorLabel(v, s.floor)}. Switch floors to see connecting routes.</p>
            </div>
          )}

          {tab === "pins" && (
            <div className="ppl-panel">
              <span className="ppl-kicker">CONSTELLATION · SHARED PINS</span>
              <h4 className="ppl-title">Pin Drop</h4>
              <label className="ppl-field">Pin name
                <input aria-label="Pin name" value={pinName} maxLength={32} onChange={e => setPinName(e.target.value)} />
              </label>
              <div className="ppl-chips">
                {["Stroller Parked", "Table 4", "Locker #12"].map(name => <button type="button" key={name} aria-pressed={pinName === name} onClick={() => setPinName(name)}>{name}</button>)}
              </div>
              {floorControls()}
              <PierceLiveMap {...mapProps} mode="pin" route={null} baseline={null} />
              <p className="ppl-small">Tap anywhere inside the venue map to drop a named pin shared with your Constellation.</p>
              <button type="button" className="ppl-primary ppl-full" onClick={dropHere} data-testid="ppl-drop-here">Drop Pin Here</button>
              <div className="ppl-list">
                {s.pins.length === 0 && <p className="ppl-empty">No shared pins yet.</p>}
                {s.pins.map(p => {
                  const r = findRoute(g, s.you, p.id);
                  return <div className="ppl-item" key={p.id} data-testid="ppl-pin-item">
                    <span className="ppl-avatar" style={{ background: "#fbbf24" }}>◆</span>
                    <div className="ppl-item-copy"><strong>{p.name}</strong><span>{v.floors[p.floor].short} · {r ? `${r.distance} ft · ${eta(r.seconds)}` : "Unavailable"}</span></div>
                    <button type="button" className="ppl-primary" onClick={() => navigate(p.id, true)}>Route</button>
                    <button type="button" className="ppl-remove" onClick={() => removePin(p.id)} aria-label={`Remove pin ${p.name}`}>×</button>
                  </div>;
                })}
              </div>
            </div>
          )}

          {tab === "handoff" && (
            <div className="ppl-panel">
              <span className="ppl-kicker">CONSTELLATION · GUARDIAN HANDOFF</span>
              <h4 className="ppl-title">Football Handoff</h4>
              <p className="ppl-small">Transfer custody between guardians over the offline local mesh. Demonstration only.</p>
              {child ? <>
                <div className="ppl-two">
                  <label className="ppl-field">Child
                    <select aria-label="Child" value={child.id} onChange={e => { setChildId(e.target.value); update(prev => ({ ...prev, receipt: null })); }}>
                      {children.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                  <label className="ppl-field">Receiving guardian
                    <select aria-label="Receiving guardian" value={receiver?.id || ""} onChange={e => { setGuardianId(e.target.value); update(prev => ({ ...prev, receipt: null })); }}>
                      {eligible.map(gd => <option key={gd.id} value={gd.id}>{gd.name}</option>)}
                    </select>
                  </label>
                </div>
                <div className="ppl-custody" data-testid="ppl-custody">
                  <span>Current guardian for <strong>{child.name}</strong></span>
                  <strong>{personName(s, holder)}</strong>
                </div>
                <div className="ppl-qr-wrap">
                  {s.receipt ? <QR payload={s.receipt.payload} /> : <div className="ppl-qr-empty"><Icon d={TABS[4].icon} /><span>Generate a receipt to begin the handoff</span></div>}
                </div>
                {s.receipt && <code className="ppl-payload">{s.receipt.payload}</code>}
                <div className="ppl-stack">
                  <button type="button" onClick={generateQR} data-testid="ppl-generate-qr">{s.receipt ? "Regenerate QR Receipt" : "Generate QR Receipt"}</button>
                  <button type="button" className="ppl-primary" disabled={!s.receipt} onClick={transfer} data-testid="ppl-transfer">Simulate Scan &amp; Transfer</button>
                </div>
              </> : <p className="ppl-empty">No children remain in this Constellation. Reset the demo to restore the group.</p>}
              <div className="ppl-section-head"><h4>Custody log</h4><span>{s.logs.length} transfers</span></div>
              <ol className="ppl-log" data-testid="ppl-custody-log" aria-live="polite">
                {s.logs.map(l => <li key={l.id}><time>{l.time}</time><span>{l.text}</span></li>)}
                {s.logs.length === 0 && <li><span>No transfers yet.</span></li>}
              </ol>
            </div>
          )}

          {tab === "nearby" && (
            <div className="ppl-panel">
              <span className="ppl-kicker">UNIVERSE · DIRECTORY</span>
              <h4 className="ppl-title">Nearby Directory</h4>
              <p className="ppl-small">Sorted by walking distance from Your Star.{s.emergency ? " Showing routes that avoid the simulated hazard." : ""}</p>
              <div className="ppl-chips" role="group" aria-label="Filter nearby places">
                <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All</button>
                {(["restroom", "food", "aid", "exit", "services", "attraction"] as Category[]).map(c =>
                  <button type="button" key={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>{CATEGORY_LABELS[c]}</button>)}
              </div>
              <div className="ppl-list">
                {nearby.map(({ n, r }) => (
                  <div className="ppl-item" key={n.id} data-testid="ppl-nearby-item" data-category={n.category}>
                    <div className="ppl-item-copy"><strong>{n.name}</strong><span>{CATEGORY_LABELS[n.category]} · {floorLabel(v, n.floor)}</span>
                      <span>{r ? `${r.distance} ft · ${eta(r.seconds)}` : "Unavailable due to hazard"}</span></div>
                    <button type="button" className="ppl-primary" disabled={!r} onClick={() => navigate(n.id, true)} aria-label={`Route to ${n.name}, ${v.floors[n.floor].short}`}>Route</button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {message && <div className="ppl-message" role="status">{message}</div>}
        </div>

        <nav className="ppl-bottom" aria-label="Pierce Pass app">
          {TABS.map(t => <button type="button" key={t.id} aria-current={tab === t.id ? "page" : undefined} data-testid={`ppl-tab-${t.id}`} onClick={() => changeTab(t.id)}>
            <Icon d={t.icon} /><span>{t.label}</span>
          </button>)}
        </nav>
      </div>

      <aside className="ppl-companion" aria-label="Quick ways to try Pierce Pass">
        <div className="ppl-companion-head">
          <span className="ppl-kicker">INTERACTIVE DEMO · TRY IT YOURSELF</span>
          <h3>Your venue.<br />Your people.<br />One connected app.</h3>
          <p>Explore a working simulation of Pierce Pass. Switch Universes, find your way, and see how the same map responds in an emergency.</p>
        </div>
        <div className="ppl-quick" role="group" aria-label="Quick-try actions">
          <button type="button" onClick={() => { navigate(v.defaultTarget); update(prev => ({ ...prev, floor: g.nodes[v.defaultTarget].floor })); }}>
            <span className="ppl-quick-num">01</span><span><strong>Find a route</strong><small>Tap any room, then walk the route.</small></span><b aria-hidden="true">↗</b>
          </button>
          <button type="button" onClick={() => { setView(view === "2d" ? "3d" : "2d"); changeTab("map"); }}>
            <span className="ppl-quick-num">02</span><span><strong>{view === "2d" ? "Explore in 3D" : "View 2D blueprint"}</strong><small>Rotate the cutaway and change floors.</small></span><b aria-hidden="true">↗</b>
          </button>
          <button type="button" className="ppl-quick-fire" onClick={() => setEmergency(!s.emergency)}>
            <span className="ppl-quick-num">03</span><span><strong>{s.emergency ? "End simulated emergency" : "Simulate a fire"}</strong><small>See Pierce Thru reroute around danger.</small></span><b aria-hidden="true">↗</b>
          </button>
          <button type="button" onClick={() => changeTab("group")}>
            <span className="ppl-quick-num">04</span><span><strong>Locate your Constellation</strong><small>Find family and friends on every floor.</small></span><b aria-hidden="true">↗</b>
          </button>
          <button type="button" onClick={() => changeTab("meetup")}>
            <span className="ppl-quick-num">05</span><span><strong>Plan a meet-up</strong><small>Bring everyone to one rally point.</small></span><b aria-hidden="true">↗</b>
          </button>
          <button type="button" onClick={() => changeTab("handoff")}>
            <span className="ppl-quick-num">06</span><span><strong>Transfer child custody</strong><small>Try an offline guardian QR handoff.</small></span><b aria-hidden="true">↗</b>
          </button>
        </div>
        <div className="ppl-companion-foot">
          <div className="ppl-live-summary">
            <span className="ppl-kicker">LIVE DEMO STATUS</span>
            <strong>{v.name}</strong>
            <span>{floorLabel(v, s.floor)} · {s.emergency ? "Emergency · Pierce Thru" : "Normal · Pierce Pass"}</span>
            <span>{s.stars.length + 1} Stars · {s.pins.length} shared {s.pins.length === 1 ? "pin" : "pins"}</span>
          </div>
          <button type="button" onClick={reset} data-testid="ppl-reset">Reset demo</button>
        </div>
      </aside>
    </div>
  );
}

export function PierceLiveExperience({ variant = "overview" }: { variant?: "overview" | "full" }) {
  const [captures, setCaptures] = useState(false);
  const uid = useId();
  return (
    <div className="ppl-experience" data-testid="pierce-live-experience">
      <div className="ppl-experience-tabs" role="tablist" aria-label="Pierce Pass demonstration">
        <button type="button" role="tab" id={`${uid}-live`} aria-controls={`${uid}-live-panel`} aria-selected={!captures} onClick={() => setCaptures(false)}>Live App</button>
        <button type="button" role="tab" id={`${uid}-captures`} aria-controls={`${uid}-captures-panel`} aria-selected={captures} onClick={() => setCaptures(true)}>iOS Build 36 Captures (18)</button>
      </div>
      <div className="ppl-experience-stage">
        <div id={`${uid}-live-panel`} role="tabpanel" aria-labelledby={`${uid}-live`} hidden={captures} className="ppl-experience-panel">
          <PierceLiveSimulator />
        </div>
        <div id={`${uid}-captures-panel`} role="tabpanel" aria-labelledby={`${uid}-captures`} hidden={!captures} className="ppl-experience-panel ppl-captures">
          {captures && <PierceBuild36Gallery variant={variant} />}
        </div>
      </div>
      <SimulatedDataNotice />
    </div>
  );
}
