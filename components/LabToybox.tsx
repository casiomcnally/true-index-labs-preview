"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clockText,
  durationText,
  setCommandState,
  useCommand,
  useLiveTelemetry,
  type ToyTab,
} from "@/lib/commandUi";

type CueId = "fire" | "vessel" | "hospital" | "pierce" | "ack";
type Note = { at: number; dur: number; freq: number; endFreq?: number; type: OscillatorType; gain: number };

function sequence(id: CueId): Note[] {
  const notes: Note[] = [];
  if (id === "fire") {
    for (let cycle = 0; cycle < 2; cycle++) {
      for (let i = 0; i < 3; i++) {
        const at = cycle * 4.5 + i;
        notes.push({ at, dur: 0.5, freq: 520, type: "sawtooth", gain: 0.075 });
        notes.push({ at, dur: 0.5, freq: 1040, type: "square", gain: 0.025 });
      }
    }
  } else if (id === "vessel") {
    for (let i = 0; i < 7; i++) {
      notes.push({ at: i * 0.65, dur: 0.32, freq: 220, type: "sawtooth", gain: 0.08 });
      notes.push({ at: i * 0.65, dur: 0.32, freq: 277, type: "square", gain: 0.025 });
    }
    notes.push({ at: 4.55, dur: 2.4, freq: 220, type: "sawtooth", gain: 0.08 });
    notes.push({ at: 4.55, dur: 2.4, freq: 277, type: "square", gain: 0.025 });
  } else if (id === "hospital") {
    [659.25, 523.25, 659.25, 523.25].forEach((freq, i) => {
      notes.push({ at: i * 0.48, dur: 0.9, freq, type: "sine", gain: 0.16 });
      notes.push({ at: i * 0.48, dur: 0.5, freq: freq * 2, type: "sine", gain: 0.025 });
    });
  } else if (id === "pierce") {
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      notes.push({ at: i * 0.12, dur: 1.6, freq, type: "sine", gain: 0.11 });
    });
    notes.push({ at: 0.36, dur: 1.3, freq: 1046.5, type: "sine", gain: 0.035 });
  } else {
    notes.push({ at: 0, dur: 0.13, freq: 880, type: "triangle", gain: 0.14 });
    notes.push({ at: 0.16, dur: 0.13, freq: 1174.66, type: "triangle", gain: 0.14 });
    notes.push({ at: 0.32, dur: 0.35, freq: 1318.51, type: "sine", gain: 0.13 });
  }
  return notes;
}

const CUES: { id: CueId; title: string; detail: string; group: string }[] = [
  { id: "fire", title: "High-Rise Temporal-3 Fire Horn", detail: "Three sharp pulses, a pause, then repeat.", group: "Legacy alarm" },
  { id: "vessel", title: "Vessel General Emergency (7 Short + 1 Long)", detail: "Seven short blasts followed by one sustained blast.", group: "Legacy alarm" },
  { id: "hospital", title: "Hospital Code Chime", detail: "An alternating four-note clinical chime.", group: "Facility cue" },
  { id: "pierce", title: "Pierce Calm Guidance Ping", detail: "A soft major triad that gently draws attention.", group: "Pierce" },
  { id: "ack", title: "Responder Dispatch Ack Tone", detail: "Three rising notes confirming a team is on the way.", group: "Pierce" },
];

export function LiveReadout({ compact = false }: { compact?: boolean }) {
  const { t, fps } = useLiveTelemetry(true);
  if (!t) {
    return <div className="toy-empty">Open a 3D venue to see live simulation telemetry.</div>;
  }
  const max = Math.max(1, t.red, t.blue);
  return (
    <div className={"live-readout" + (compact ? " compact" : "")}>
      <div className="live-readout-head">
        <div>
          <span className="toy-kicker">Active scenario</span>
          <strong>{t.venue}</strong>
          <small>{t.scenario}</small>
        </div>
        <span className="toy-clock">{clockText(t.time)}</span>
      </div>
      <div className="toy-metrics">
        <div><span>Without Pierce</span><b className="c-red">{durationText(t.red)}</b></div>
        <div><span>With Pierce</span><b className="c-blue">{durationText(t.blue)}</b></div>
        <div><span>Time Saved</span><b className="c-green">{durationText(t.saved)}</b></div>
        <div><span>Event stack</span><b>{t.events} / 6</b></div>
        <div><span>Frame rate</span><b>{fps === null ? "Standby" : `${fps} fps`}</b></div>
        <div><span>Active floor</span><b>{t.floor}</b></div>
      </div>
      {!compact && (
        <>
          <div className="toy-bars">
            <div><span>Red route</span><div className="toy-track"><i className="fill-red" style={{ width: `${(t.red / max) * 100}%` }} /></div></div>
            <div><span>Blue route</span><div className="toy-track"><i className="fill-blue" style={{ width: `${(t.blue / max) * 100}%` }} /></div></div>
          </div>
          <p className="toy-note">
            {t.playing ? "Playing" : "Paused"} · {t.activeEvents} of {t.events} scheduled events reached · {t.alerts} assist {t.alerts === 1 ? "alert" : "alerts"} · {t.savedPct}% less time with Pierce. Interactive scenario times are illustrative.
          </p>
        </>
      )}
    </div>
  );
}

function BenchmarkLab() {
  const [incidents, setIncidents] = useState(100);
  const [hours, setHours] = useState(100);
  const [participant, setParticipant] = useState<"a" | "b">("a");
  const saved = incidents * (33.9 - 30.92);
  const improved = participant === "a" ? 99.6 : 99.7;
  return (
    <div className="toy-stack">
      <LiveReadout />
      <div className="toy-section-title">
        <h3>Benchmark calculator</h3>
        <span>Audited public results</span>
      </div>

      <article className="toy-card">
        <div className="toy-card-head"><strong>Museum evacuation simulation</strong><span>10,000 incidents</span></div>
        <div className="toy-compare">
          <div><span>Baseline mean</span><b className="c-red">33.9 min</b></div>
          <span aria-hidden="true">→</span>
          <div><span>Pierce mean</span><b className="c-blue">30.92 min</b></div>
        </div>
        <label className="toy-slider">
          <span>Number of illustrative incidents <b>{incidents.toLocaleString("en-US")}</b></span>
          <input type="range" min={1} max={1000} step={1} value={incidents} onChange={(e) => setIncidents(Number(e.target.value))} />
        </label>
        <div className="toy-result"><b className="c-green">{(saved / 60).toFixed(2)} hrs</b><span>projected difference, scaling the difference between reported means</span></div>
        <p className="toy-note">Illustrative extrapolation from simulation averages, not a prediction for a real incident.</p>
      </article>

      <article className="toy-card">
        <div className="toy-card-head"><strong>Six-venue positioning simulation</strong><span>60,000,000 scenarios</span></div>
        <div className="toy-compare two">
          <div><span>Mean CEP</span><b>4.00 m</b></div>
          <div><span>95th-percentile CEP</span><b>6.32 m</b></div>
        </div>
        <div className="cep-visual" aria-label="Relative size of mean and 95th-percentile circular error">
          <div className="cep-outer"><div className="cep-inner"><i /></div></div>
          <p><span><i className="dot-blue" />Mean: 4.00 m</span><span><i className="dot-neutral" />95th percentile: 6.32 m</span></p>
        </div>
      </article>

      <article className="toy-card">
        <div className="toy-card-head"><strong>7-Day Commercial Cruise Vessel Field Trial</strong><span>Dec 20–26, 2026</span></div>
        <div className="toy-compare two">
          <div><span>Final analysis sessions</span><b>14</b></div>
          <div><span>Summed recording time</span><b>69.59 hrs</b></div>
        </div>
        <div className="toy-segment" role="group" aria-label="Field trial participant">
          <button type="button" aria-pressed={participant === "a"} onClick={() => setParticipant("a")}>Participant A</button>
          <button type="button" aria-pressed={participant === "b"} onClick={() => setParticipant("b")}>Participant B</button>
        </div>
        <div className="toy-compare">
          <div><span>Earlier deck accuracy · A</span><b>77.8%</b></div>
          <span aria-hidden="true">→</span>
          <div><span>Improved deck accuracy · {participant.toUpperCase()}</span><b className="c-green">{improved}%</b></div>
        </div>
        <label className="toy-slider">
          <span>Illustrative number of readings <b>{hours.toLocaleString("en-US")}</b></span>
          <input type="range" min={100} max={10000} step={100} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
        </label>
        <div className="toy-result">
          <b>{Math.round(hours * 0.778).toLocaleString("en-US")} → {Math.round((hours * improved) / 100).toLocaleString("en-US")}</b>
          <span>illustrative correct deck readings at those rates</span>
        </div>
        <p className="toy-note">Offline research replay from Dec 24–25. The improved method was tuned and scored on the same day of data, so results are in-sample. The 14 sessions and 69.59 hours cover the final analysis batch only.</p>
      </article>

      <div className="toy-facts">
        <div><b>0 RF TX</b><span>Passive, receive-only counter-drone awareness</span></div>
        <div><b>7</b><span>USPTO provisional applications · Patent Pending</span></div>
      </div>
    </div>
  );
}

function Soundboard() {
  const [enabled, setEnabled] = useState(false);
  const [active, setActive] = useState<CueId | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const nodesRef = useRef<OscillatorNode[]>([]);
  const timerRef = useRef<number | null>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const enabledRef = useRef(false);

  const stop = useCallback(() => {
    nodesRef.current.forEach((n) => {
      try { n.stop(); } catch { /* already stopped */ }
      try { n.disconnect(); } catch { /* already disconnected */ }
    });
    nodesRef.current = [];
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setActive(null);
  }, []);

  useEffect(() => {
    return () => {
      nodesRef.current.forEach((n) => {
        try { n.stop(); } catch { /* already stopped */ }
      });
      nodesRef.current = [];
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (ctxRef.current) void ctxRef.current.close();
      ctxRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const notes = sequence(active);
    const start = performance.now();
    const data = new Uint8Array(64);
    const draw = () => {
      const elapsed = (performance.now() - start) / 1000;
      const bars = barsRef.current?.children;
      if (bars) {
        const analyser = analyserRef.current;
        if (enabledRef.current && analyser) analyser.getByteFrequencyData(data);
        for (let i = 0; i < bars.length; i++) {
          let level = 0;
          if (enabledRef.current && analyser) {
            level = data[1 + ((i * 2) % 40)] / 255;
          } else {
            const on = notes.some((n) => elapsed >= n.at && elapsed < n.at + n.dur);
            level = on ? 0.3 + 0.55 * Math.abs(Math.sin(elapsed * 9 + i * 0.73)) : 0;
          }
          (bars[i] as HTMLElement).style.transform = `scaleY(${Math.max(0.08, level)})`;
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      const bars = barsRef.current?.children;
      if (bars) Array.from(bars).forEach((b) => ((b as HTMLElement).style.transform = "scaleY(0.08)"));
    };
  }, [active]);

  const enable = () => {
    try {
      if (!ctxRef.current) {
        const ctx = new AudioContext();
        const master = ctx.createGain();
        master.gain.value = 0.8;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        master.connect(analyser);
        analyser.connect(ctx.destination);
        ctxRef.current = ctx;
        masterRef.current = master;
        analyserRef.current = analyser;
      }
      void ctxRef.current.resume();
      if (masterRef.current) masterRef.current.gain.value = 0.8;
      enabledRef.current = true;
      setEnabled(true);
    } catch {
      enabledRef.current = false;
      setEnabled(false);
    }
  };

  const mute = () => {
    stop();
    enabledRef.current = false;
    setEnabled(false);
    if (masterRef.current) masterRef.current.gain.value = 0;
  };

  const play = (id: CueId) => {
    stop();
    const notes = sequence(id);
    const total = Math.max(...notes.map((n) => n.at + n.dur));
    const ctx = ctxRef.current;
    if (enabledRef.current && ctx && masterRef.current) {
      void ctx.resume();
      const start = ctx.currentTime + 0.03;
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = n.type;
        osc.frequency.setValueAtTime(n.freq, start + n.at);
        const t0 = start + n.at;
        const t1 = t0 + n.dur;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(n.gain, t0 + 0.015);
        if (id === "pierce" || id === "hospital") {
          gain.gain.exponentialRampToValueAtTime(0.0001, t1);
        } else {
          gain.gain.setValueAtTime(n.gain, Math.max(t0 + 0.016, t1 - 0.035));
          gain.gain.exponentialRampToValueAtTime(0.0001, t1);
        }
        osc.connect(gain);
        gain.connect(masterRef.current);
        osc.start(t0);
        osc.stop(t1 + 0.02);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        nodesRef.current.push(osc);
      }
    }
    setActive(id);
    timerRef.current = window.setTimeout(() => {
      setActive(null);
      nodesRef.current = [];
      timerRef.current = null;
    }, total * 1000 + 80);
  };

  return (
    <div className="toy-stack">
      <div className="sound-stage">
        <div className="toy-card-head">
          <strong>{active ? CUES.find((c) => c.id === active)?.title : "Acoustic alert soundboard"}</strong>
          <span>{enabled ? "Sound on" : "Muted"}</span>
        </div>
        <div className="sound-wave" ref={barsRef} aria-hidden="true">
          {Array.from({ length: 32 }, (_, i) => <i key={i} />)}
        </div>
        <div className="sound-controls">
          <button type="button" className="toy-btn primary" aria-pressed={enabled} onClick={enabled ? mute : enable}>
            {enabled ? "Sound enabled" : "Enable sound"}
          </button>
          <button type="button" className="toy-btn" onClick={mute}>Mute / Stop</button>
        </div>
        <p className="toy-note">{enabled ? "Synthesized in your browser. Playback only; no microphone access." : "Sound starts muted. Tap a pad to preview its waveform silently, or enable sound to listen."}</p>
      </div>
      <div className="sound-pads">
        {CUES.map((c, i) => (
          <button
            type="button"
            key={c.id}
            className={"sound-pad" + (active === c.id ? " active" : "") + (c.group === "Pierce" ? " calm" : "")}
            aria-pressed={active === c.id}
            onClick={() => play(c.id)}
          >
            <span className="sound-pad-top"><span>0{i + 1}</span><span>{c.group}</span></span>
            <strong>{c.title}</strong>
            <small>{c.detail}</small>
          </button>
        ))}
      </div>
      <p className="toy-note">Legacy alarms are designed to interrupt. Pierce guidance uses softer tones to help people stay calm. These are demonstrations, not certified alarm signals; always follow official emergency instructions.</p>
    </div>
  );
}

const QUESTIONS = [
  {
    venue: "High-Rise",
    q: "Floor 42 smoke enters Stairwell A. What should you do?",
    options: ["Continue through the smoke", "Follow the alternate clear route and staff instructions", "Wait in the stairwell to film it"],
    answer: 1,
    why: "Use a clear alternate route and follow the building's emergency instructions.",
  },
  {
    venue: "Ship",
    q: "Your family is separated on Deck 8 with zero cell service. What's the best move?",
    options: ["Use offline guidance to reach the agreed muster point", "Split up further to search every deck", "Assume responders already know where everyone is"],
    answer: 0,
    why: "Offline guidance and an agreed meeting point help families reunite without cellular service.",
  },
  {
    venue: "High-Rise",
    q: "Someone falls and twists an ankle on the stairs. How do you get help fastest?",
    options: ["Leave without telling anyone", "Type a long message while walking away", "Tap Alert Responders to share the location and situation"],
    answer: 2,
    why: "A single alert gives responders the location and the type of assistance needed.",
  },
  {
    venue: "Daycare",
    q: "A child is separated from their group during an evacuation. Who should receive the child's location?",
    options: ["Everyone nearby", "Authorized staff and guardians with consent", "A public social feed"],
    answer: 1,
    why: "Location sharing should be visible, consent-based, and limited to authorized participants.",
  },
];

function Challenge() {
  const [phase, setPhase] = useState<"ready" | "playing" | "done">("ready");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [answers, setAnswers] = useState<{ correct: boolean; ms: number; points: number }[]>([]);
  const startRef = useRef(0);

  useEffect(() => {
    if (phase !== "playing" || picked !== null) return;
    let raf = 0;
    const tick = () => {
      setElapsed(performance.now() - startRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, picked, index]);

  const start = () => {
    setIndex(0);
    setPicked(null);
    setAnswers([]);
    setElapsed(0);
    startRef.current = performance.now();
    setPhase("playing");
  };

  const choose = (i: number) => {
    if (picked !== null) return;
    const ms = performance.now() - startRef.current;
    const correct = i === QUESTIONS[index].answer;
    const points = correct ? 100 + Math.max(0, Math.round(100 - ms / 100)) : 0;
    setElapsed(ms);
    setPicked(i);
    setAnswers((a) => [...a, { correct, ms, points }]);
  };

  const next = () => {
    if (index === QUESTIONS.length - 1) {
      setPhase("done");
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
    setElapsed(0);
    startRef.current = performance.now();
  };

  const score = answers.reduce((s, a) => s + a.points, 0);
  const correctCount = answers.filter((a) => a.correct).length;
  const avg = answers.length ? answers.reduce((s, a) => s + a.ms, 0) / answers.length : 0;

  if (phase === "ready") {
    return (
      <div className="quiz-intro">
        <div className="quiz-big">4</div>
        <h3>Beat the clock.</h3>
        <p>Four situations. One right answer each. Correct answers earn 100 points, plus up to 100 bonus points for speed.</p>
        <button type="button" className="toy-btn primary" onClick={start}>Start speed run →</button>
        <small>A playful demo. In a real emergency, follow official instructions.</small>
      </div>
    );
  }

  if (phase === "done") {
    const rank =
      correctCount === 4 && avg < 4000 ? "Super Sky Architect" :
      correctCount === 4 ? "Constellation Navigator" :
      correctCount >= 2 ? "Sky Lobby Scout" : "Ground Floor Explorer";
    return (
      <div className="quiz-intro">
        <div className="quiz-rank">{rank}</div>
        <h3>{score} / 800 points</h3>
        <div className="toy-metrics quiz-results">
          <div><span>Correct</span><b>{correctCount} / 4</b></div>
          <div><span>Avg. reaction</span><b>{Math.round(avg)} ms</b></div>
          <div><span>Total time</span><b>{(answers.reduce((s, a) => s + a.ms, 0) / 1000).toFixed(3)} s</b></div>
        </div>
        <button type="button" className="toy-btn primary" onClick={start}>Run it again →</button>
      </div>
    );
  }

  const q = QUESTIONS[index];
  return (
    <div className="toy-stack">
      <div className="quiz-progress" aria-hidden="true">
        {QUESTIONS.map((_, i) => <i key={i} className={i < index || (i === index && picked !== null) ? "done" : i === index ? "current" : ""} />)}
      </div>
      <div className="quiz-status">
        <span>Question {index + 1} of 4</span>
        <b className="quiz-timer" aria-label="Reaction timer">{Math.floor(elapsed).toLocaleString("en-US")} ms</b>
        <span>{score} pts</span>
      </div>
      <div className="toy-card quiz-card">
        <span className="toy-kicker">{q.venue}</span>
        <h3>{q.q}</h3>
        <div className="quiz-options">
          {q.options.map((o, i) => (
            <button
              type="button"
              key={o}
              disabled={picked !== null}
              className={picked === null ? "" : i === q.answer ? "correct" : i === picked ? "wrong" : ""}
              onClick={() => choose(i)}
            >
              <span>{String.fromCharCode(65 + i)}</span>{o}
            </button>
          ))}
        </div>
      </div>
      {picked !== null && (
        <div className="quiz-feedback" role="status">
          <strong>{picked === q.answer ? `Correct · +${answers[answers.length - 1]?.points ?? 0} points` : "Not quite."}</strong>
          <p>{q.why}</p>
          <button type="button" className="toy-btn primary" onClick={next}>{index === 3 ? "See my rank" : "Next question →"}</button>
        </div>
      )}
    </div>
  );
}

const TABS: { id: ToyTab; label: string }[] = [
  { id: "rainbow", label: "Rainbow Route" },
  { id: "telemetry", label: "Telemetry Lab" },
  { id: "sound", label: "Soundboard" },
  { id: "challenge", label: "Challenge" },
];

export function LabToybox() {
  const cmd = useCommand();
  const drawer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cmd.toybox) return;
    const previous = document.activeElement as HTMLElement | null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawer.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCommandState({ toybox: false });
        return;
      }
      if (e.key !== "Tab" || !drawer.current) return;
      const items = Array.from(
        drawer.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]'),
      ).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === drawer.current)) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!e.shiftKey && (document.activeElement === last || document.activeElement === drawer.current)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [cmd.toybox]);

  if (!cmd.toybox) return null;
  const close = () => setCommandState({ toybox: false });

  return (
    <div className="toybox-layer">
      <div className="toybox-backdrop" onClick={close} aria-hidden="true" />
      <div className="toybox-drawer" role="dialog" aria-modal="true" aria-labelledby="toybox-title" tabIndex={-1} ref={drawer}>
        <div className="toybox-head">
          <div>
            <span className="toy-kicker">True Index Labs · After hours</span>
            <h2 id="toybox-title">Lab Toybox</h2>
            <p>A little room to play. Same serious safety.</p>
          </div>
          <button type="button" className="toy-close" onClick={close} aria-label="Close Lab Toybox">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="toybox-tabs" role="tablist" aria-label="Lab Toybox">
          {TABS.map((t) => (
            <button
              type="button"
              role="tab"
              key={t.id}
              id={`toy-tab-${t.id}`}
              aria-controls="toybox-panel"
              aria-selected={cmd.toyTab === t.id}
              onClick={() => setCommandState({ toyTab: t.id })}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="toybox-body" id="toybox-panel" role="tabpanel" aria-labelledby={`toy-tab-${cmd.toyTab}`}>
          {cmd.toyTab === "rainbow" && (
            <div className="toy-stack">
              <div className={"rainbow-preview" + (cmd.rainbow ? " on" : "")}>
                <svg viewBox="0 0 440 220" aria-hidden="true">
                  <defs>
                    <linearGradient id="toy-rainbow-gradient" x1="0" x2="1">
                      <stop offset="0" stopColor="#ef4444" />
                      <stop offset=".2" stopColor="#f59e0b" />
                      <stop offset=".4" stopColor="#22c55e" />
                      <stop offset=".6" stopColor="#06b6d4" />
                      <stop offset=".8" stopColor="#3b82f6" />
                      <stop offset="1" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                  <path d="M45 170 C120 170 105 55 190 55 S265 165 325 125 S365 55 400 55" fill="none" stroke={cmd.rainbow ? "url(#toy-rainbow-gradient)" : "#2563eb"} strokeWidth="12" strokeLinecap="round" />
                  <circle cx="45" cy="170" r="10" className="rainbow-end" />
                  <circle cx="400" cy="55" r="10" className="rainbow-end" />
                </svg>
                <span className="rainbow-preview-badge">{cmd.rainbow ? "Rainbow Route Active" : "Safety Blue"}</span>
              </div>
              <div className="toy-card rainbow-control">
                <div>
                  <strong>Rainbow Route Mode</strong>
                  <p>Turn every Pierce route across the 3D venues into a flowing spectrum. Hazard routes stay red.</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cmd.rainbow}
                  aria-label="Rainbow Route Mode"
                  className="toy-switch"
                  onClick={() => setCommandState({ rainbow: !cmd.rainbow })}
                ><i /></button>
              </div>
              <button type="button" className="toy-btn primary wide" onClick={close}>
                {cmd.rainbow ? "View Rainbow Route in 3D" : "Back to the 3D view"}
              </button>
              <div className="toy-explore">
                <button type="button" onClick={() => setCommandState({ toyTab: "telemetry" })}><b>01</b><strong>Telemetry Lab</strong><span>Live numbers and benchmark calculators</span></button>
                <button type="button" onClick={() => setCommandState({ toyTab: "sound" })}><b>02</b><strong>Soundboard</strong><span>Five synthesized safety cues</span></button>
                <button type="button" onClick={() => setCommandState({ toyTab: "challenge" })}><b>03</b><strong>Beat the Clock</strong><span>Four questions. Earn your rank.</span></button>
              </div>
            </div>
          )}
          {cmd.toyTab === "telemetry" && <BenchmarkLab />}
          {cmd.toyTab === "sound" && <Soundboard />}
          {cmd.toyTab === "challenge" && <Challenge />}
        </div>
      </div>
    </div>
  );
}
