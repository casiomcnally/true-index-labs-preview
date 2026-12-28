"use client";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";

import { useEffect, useState } from "react";

const HAS_DAYCARE_MEDIA = true;

type ScenarioKey = "daycare" | "resort" | "ship";

type ZoneStatus = "OCCUPIED" | "EVACUATING" | "OCCUPANT FLAGGED" | "PASSIVE SWEEP CLEAR" | "VERIFIED";

type RoomState = {
  name: string;
  count: string;
  status: ZoneStatus;
};

type PhonePayload = {
  statusPill: string;
  statusTone: "normal" | "warn" | "critical" | "verified";
  headline: string;
  subline: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  routeLine: string;
  bullets: string[];
  badgeText?: string;
};

type PhaseSpec = {
  code: string;
  label: string;
  commandSummary: string;
  normalAlarmNote: string;
  pierceCommandNote: string;
  rooms: RoomState[];
  parentPhone: PhonePayload;
  staffPhone: PhonePayload;
  responderPhone: PhonePayload;
};

type ScenarioSpec = {
  id: ScenarioKey;
  label: string;
  venueTag: string;
  parentRole: string;
  staffRole: string;
  responderRole: string;
  phases: [PhaseSpec, PhaseSpec, PhaseSpec, PhaseSpec];
};

const SCENARIOS: ScenarioSpec[] = [
  {
    id: "daycare",
    label: "Starlight Daycare — Hallway Smoke & Custody",
    venueTag: "Starlight Youth Center · 100% Offline Local Mesh",
    parentRole: "Parent / Guardian Phone",
    staffRole: "Teacher / Classroom Phone",
    responderRole: "Responder Phone (Super Sky)",
    phases: [
      {
        code: "T+00:00",
        label: "Normal Check-In",
        commandSummary: "All 6 classrooms checked in on local mesh. Cryptographic Pierce Pass guardian bindings active.",
        normalAlarmNote: "No active alarm. Paper sign-in clipboard at front desk; parents have no live room status.",
        pierceCommandNote: "Super Sky shows 42 children & 8 staff accounted for across 6 rooms. Zero microphones, zero facial recognition.",
        rooms: [
          { name: "Infant Room W", count: "6 / 6", status: "OCCUPIED" },
          { name: "Toddler Nap Room", count: "8 / 8", status: "OCCUPIED" },
          { name: "Pre-K Room E", count: "12 / 12", status: "OCCUPIED" },
          { name: "Central Activity Hall", count: "10 / 10", status: "OCCUPIED" },
          { name: "Art & Reading Nook", count: "6 / 6", status: "OCCUPIED" },
          { name: "North Pickup Gate", count: "Standby", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "CHECKED IN · OFFLINE MESH",
          statusTone: "normal",
          headline: "Maya R. checked in · Pre-K East",
          subline: "Authorized guardian Pierce Pass active on device.",
          primaryMetricLabel: "Custody Token",
          primaryMetricValue: "PP-8842 · READY",
          routeLine: "Pickup Gate: North Courtyard Gate (Normal Ops)",
          bullets: [
            "Zero microphones & zero facial recognition",
            "Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb.",
          ],
        },
        staffPhone: {
          statusPill: "ROSTER SYNCED",
          statusTone: "normal",
          headline: "Pre-K Room E · 12 / 12 Present",
          subline: "Local mesh heartbeat synced with Super Sky Command.",
          primaryMetricLabel: "Accountability",
          primaryMetricValue: "12 / 12 IN ROOM",
          routeLine: "Primary & Secondary exit routes pre-cached offline",
          bullets: [
            "1-tap emergency roll call ready",
            "Offline Pierce Pass guardian scanner active",
          ],
        },
        responderPhone: {
          statusPill: "SUPER SKY STANDBY",
          statusTone: "normal",
          headline: "Starlight Youth Center · Nominal",
          subline: "6 zones monitored with passive life-signs sweep (no camera / no mic).",
          primaryMetricLabel: "Facility Status",
          primaryMetricValue: "42 YOUTH · NOMINAL",
          routeLine: "All corridors & gates clear",
          bullets: [
            "Strictly offline local-first mesh",
            "Never auto-dials 911 — operator & responder assist tool",
          ],
        },
      },
      {
        code: "T+00:18",
        label: "Emergency + Passive Sweep",
        commandSummary: "Smoke detected in Central Activity Hall. Blue Line immediately reroutes classes away from central corridor; passive life-signs sweep flags 1 occupant still inside Toddler Nap Room.",
        normalAlarmNote: "Generic fire horn & strobes sound. No corridor blockage info; staff cannot see who may still be asleep in the nap room.",
        pierceCommandNote: "Super Sky locks out Central Activity Hall, pushes calm offline alerts to parents, and flags Toddler Nap Room for responder verification.",
        rooms: [
          { name: "Infant Room W", count: "6 / 6", status: "EVACUATING" },
          { name: "Toddler Nap Room", count: "1 Flagged", status: "OCCUPANT FLAGGED" },
          { name: "Pre-K Room E", count: "12 / 12", status: "EVACUATING" },
          { name: "Central Activity Hall", count: "BLOCKED", status: "OCCUPANT FLAGGED" },
          { name: "Art & Reading Nook", count: "6 / 6", status: "EVACUATING" },
          { name: "North Pickup Gate", count: "Staging", status: "EVACUATING" },
        ],
        parentPhone: {
          statusPill: "CALM ALERT · HAZARD AVOIDED",
          statusTone: "warn",
          headline: "Precautionary Evacuation — Pre-K East Moving",
          subline: "Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb.",
          primaryMetricLabel: "Class Status",
          primaryMetricValue: "12 / 12 MOVING",
          routeLine: "Blue Line: Proceed to North Safe Pickup Gate (avoid Lobby)",
          bullets: [
            "Smoke isolated to Central Activity Hall — Pre-K class routed via East Courtyard door",
            "Never auto-dials 911; follow on-site staff instructions",
          ],
        },
        staffPhone: {
          statusPill: "BLUE LINE ACTIVE",
          statusTone: "critical",
          headline: "Evacuate via East Courtyard Door",
          subline: "Central Activity Hall blocked — DO NOT enter center corridor.",
          primaryMetricLabel: "Live Roster",
          primaryMetricValue: "12 / 12 ACCOUNTED",
          routeLine: "Turn-by-turn: Exit East Door → Courtyard → North Safe Gate (140 ft)",
          bullets: [
            "Zero crowd-flood bottleneck at central hallway",
            "Offline roll-call synced to Super Sky Command",
          ],
        },
        responderPhone: {
          statusPill: "LIFE-SIGNS FLAG · PRIORITY",
          statusTone: "critical",
          headline: "Toddler Nap Room — 1 Occupant Flagged",
          subline: "Passive life-signs sweep · No Camera / No Mic.",
          primaryMetricLabel: "Intercept ETA",
          primaryMetricValue: "00:22 · WEST DOOR",
          routeLine: "Fastest clear entry: West Exterior Door → Toddler Nap Room (85 ft)",
          bullets: [
            "Avoids smoke-filled Central Activity Hall",
            "Room sweep updates automatically as responder clears space",
          ],
        },
      },
      {
        code: "T+01:15",
        label: "Blue Line Reroute & Sweep",
        commandSummary: "Responder clears Toddler Nap Room and escorts child to North Gate. All classrooms arrive at North Safe Pickup Gate with zero bottleneck.",
        normalAlarmNote: "Parents crowd front lobby doors searching for children; cellular network congests with simultaneous calls.",
        pierceCommandNote: "Responder marks Toddler Nap Room clear. Super Sky opens offline Pierce Pass guardian release queue at North Safe Pickup Gate.",
        rooms: [
          { name: "Infant Room W", count: "0 in room", status: "PASSIVE SWEEP CLEAR" },
          { name: "Toddler Nap Room", count: "0 in room", status: "PASSIVE SWEEP CLEAR" },
          { name: "Pre-K Room E", count: "0 in room", status: "PASSIVE SWEEP CLEAR" },
          { name: "Central Activity Hall", count: "Isolated", status: "PASSIVE SWEEP CLEAR" },
          { name: "Art & Reading Nook", count: "0 in room", status: "PASSIVE SWEEP CLEAR" },
          { name: "North Pickup Gate", count: "42 / 42", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "ARRIVED AT PICKUP GATE",
          statusTone: "normal",
          headline: "Maya R. Safe at North Pickup Gate",
          subline: "Present your offline Pierce Pass QR/token to teacher for verified release.",
          primaryMetricLabel: "Gate Wait",
          primaryMetricValue: "READY FOR RELEASE",
          routeLine: "Blue Line: North Perimeter Walk → North Safe Pickup Gate",
          bullets: [
            "100% offline — works even if cell towers saturate",
            "Zero facial recognition; cryptographic guardian match only",
          ],
        },
        staffPhone: {
          statusPill: "AT MUSTER · CUSTODY MODE",
          statusTone: "normal",
          headline: "12 / 12 Accounted For at North Gate",
          subline: "Tap guardian phone to verify offline Pierce Pass custody release.",
          primaryMetricLabel: "Custody Queue",
          primaryMetricValue: "1-TAP OFFLINE VERIFY",
          routeLine: "All 6 classrooms staged cleanly outside perimeter",
          bullets: [
            "Instant cryptographic match against authorized guardians",
            "Every release logged locally with timestamp",
          ],
        },
        responderPhone: {
          statusPill: "INTERCEPT COMPLETE",
          statusTone: "verified",
          headline: "Toddler Nap Room Cleared · Child Escorted",
          subline: "Secondary passive sweep confirms 0 occupants across all 6 zones.",
          primaryMetricLabel: "Sweep Status",
          primaryMetricValue: "6 / 6 ZONES CLEAR",
          routeLine: "Holding perimeter outside Central Activity Hall",
          bullets: [
            "Passive life-signs sweep · No Camera / No Mic",
            "Full facility accountability synced to Super Sky",
          ],
        },
      },
      {
        code: "T+03:40",
        label: "Verified Custody Resolution",
        commandSummary: "All 6 rooms confirmed 100% clear. Offline Pierce Pass custody handoffs complete with auditable cryptographic timestamps.",
        normalAlarmNote: "Manual clipboard reconciliation typically takes 15–30+ minutes while parents wait anxiously without confirmation.",
        pierceCommandNote: "Incident closed in modeled 3m 40s: 100% passive room clearance + 100% verified guardian custody release.",
        rooms: [
          { name: "Infant Room W", count: "Clear", status: "VERIFIED" },
          { name: "Toddler Nap Room", count: "Clear", status: "VERIFIED" },
          { name: "Pre-K Room E", count: "Clear", status: "VERIFIED" },
          { name: "Central Activity Hall", count: "Clear", status: "VERIFIED" },
          { name: "Art & Reading Nook", count: "Clear", status: "VERIFIED" },
          { name: "North Pickup Gate", count: "42 / 42 Released", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "CUSTODY VERIFIED · OFFLINE",
          statusTone: "verified",
          headline: "Verified Custody Release Complete",
          subline: "Maya R. released to Authorized Guardian · Cryptographic Receipt #PP-8842.",
          primaryMetricLabel: "Resolution Time",
          primaryMetricValue: "03:40 MODELED",
          routeLine: "Zero Facial Recognition · Local-First Mesh",
          bullets: [
            "Offline signed custody receipt stored on guardian device",
            "Illustrative modeled scenario — not a safety guarantee",
          ],
          badgeText: "PIERCE PASS CUSTODY VERIFIED",
        },
        staffPhone: {
          statusPill: "ALL CLEAR · LOGGED",
          statusTone: "verified",
          headline: "12 / 12 Custody Releases Verified",
          subline: "Complete offline audit log synced with Super Sky Command.",
          primaryMetricLabel: "Unaccounted",
          primaryMetricValue: "0 REMAINING",
          routeLine: "No paper clipboards · Zero cellular dependency",
          bullets: [
            "Every child matched to authorized guardian offline",
            "Ready for facility all-clear report",
          ],
          badgeText: "100% ROSTER VERIFIED",
        },
        responderPhone: {
          statusPill: "ALL ROOMS 100% CLEAR",
          statusTone: "verified",
          headline: "ALL ROOMS 100% CLEAR",
          subline: "Passive life-signs sweep verified across all 6 classrooms & corridors.",
          primaryMetricLabel: "Accountability",
          primaryMetricValue: "50 / 50 ACCOUNTED",
          routeLine: "Super Sky Command ready for stand-down",
          bullets: [
            "Zero Microphones · Zero Facial Recognition",
            "Designed to assist responders and operators",
          ],
          badgeText: "ALL ROOMS 100% CLEAR",
        },
      },
    ],
  },
  {
    id: "resort",
    label: "Resort-Casino Tower — L3 Podium Fire",
    venueTag: "High-Rise Resort & Garage · 100% Offline Local Mesh",
    parentRole: "Guest / Family Phone",
    staffRole: "Floor Warden / Staff Phone",
    responderRole: "Responder Phone (Super Sky)",
    phases: [
      {
        code: "T+00:00",
        label: "Normal Check-In",
        commandSummary: "Resort tower, casino podium, embedded clinic & daycare, and 4-deck parking garage active on local mesh.",
        normalAlarmNote: "No active alarm. Static exit maps posted inside hotel room doors only.",
        pierceCommandNote: "Super Sky tracks zone readiness and pre-caches all 4 pressurized stair cores offline.",
        rooms: [
          { name: "Tower L16–L100", count: "Active", status: "OCCUPIED" },
          { name: "L3 Resort Podium", count: "Active", status: "OCCUPIED" },
          { name: "L2 Daycare Wing", count: "18 / 18", status: "OCCUPIED" },
          { name: "L1 Casino & Theater", count: "Active", status: "OCCUPIED" },
          { name: "L2 Glass Skybridge", count: "Open", status: "VERIFIED" },
          { name: "North Valet Muster", count: "Standby", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "CONSTELLATION SYNCED",
          statusTone: "normal",
          headline: "Family Constellation · 4 / 4 In Venue",
          subline: "Offline indoor positioning active across Tower & Garage.",
          primaryMetricLabel: "Meet Up Point",
          primaryMetricValue: "L1 ATRIUM",
          routeLine: "Normal offline wayfinding active",
          bullets: [
            "Zero Microphones · 100% Offline-Capable",
            "Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb.",
          ],
        },
        staffPhone: {
          statusPill: "WARDEN READY",
          statusTone: "normal",
          headline: "Podium & L2 Wing · Nominal",
          subline: "All 4 stair cores & skybridge open.",
          primaryMetricLabel: "Zone Load",
          primaryMetricValue: "BALANCED",
          routeLine: "Super Sky mesh heartbeat active",
          bullets: [
            "Instant stairwell load-balancing ready",
            "Never auto-dials 911",
          ],
        },
        responderPhone: {
          statusPill: "SUPER SKY STANDBY",
          statusTone: "normal",
          headline: "Resort-Casino Complex · Nominal",
          subline: "Tower, Podium, Clinic, Daycare & Parking Garage linked.",
          primaryMetricLabel: "Stair Cores",
          primaryMetricValue: "4 / 4 CLEAR",
          routeLine: "Fire lane & porte-cochère unobstructed",
          bullets: [
            "Strictly offline local-first mesh",
            "Passive room-sweep telemetry ready",
          ],
        },
      },
      {
        code: "T+00:18",
        label: "L3 Fire + Stair Rebalance",
        commandSummary: "Fire & smoke detected at L3 Resort Podium. NW & NE stairs blocked at L3; Super Sky routes tower guests to SW/SE clear cores and auto-shifts Meet Up to North Valet Plaza.",
        normalAlarmNote: "High-rise fire alarm sounds; upper-floor guests flood NW/NE stairs and hit a 4m+ crowd-flood bottleneck at L3.",
        pierceCommandNote: "Blue Line diverts upper floors to SW/SE clear stairs before departure and flags L3 Podium Lounge for responder sweep.",
        rooms: [
          { name: "Tower L16–L100", count: "Diverted SW/SE", status: "EVACUATING" },
          { name: "L3 Resort Podium", count: "1 Flagged", status: "OCCUPANT FLAGGED" },
          { name: "L2 Daycare Wing", count: "18 / 18", status: "EVACUATING" },
          { name: "L1 Casino & Theater", count: "Clearing", status: "EVACUATING" },
          { name: "L2 Glass Skybridge", count: "Clear Bypass", status: "VERIFIED" },
          { name: "North Valet Muster", count: "Staging", status: "EVACUATING" },
        ],
        parentPhone: {
          statusPill: "REROUTED · AVOID L3",
          statusTone: "critical",
          headline: "Fire Alert — Use SE Pressurized Stair",
          subline: "Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb.",
          primaryMetricLabel: "Meet Up Auto-Shift",
          primaryMetricValue: "NORTH VALET",
          routeLine: "Blue Line: SE Stair → L1 Porte-Cochère → North Valet Muster",
          bullets: [
            "Avoids L3 smoke & NW stairwell crowd-flood bottleneck",
            "Elevators disabled automatically on route",
          ],
        },
        staffPhone: {
          statusPill: "BALANCING CORES",
          statusTone: "warn",
          headline: "Direct Guests Away from NW/NE Stairs",
          subline: "L2 Daycare Wing moving cleanly via L2 Glass Skybridge to Garage Muster.",
          primaryMetricLabel: "Wing Roster",
          primaryMetricValue: "18 / 18 MOVING",
          routeLine: "Hold L3 Podium doors sealed; guide flow to SE & SW cores",
          bullets: [
            "Zero stairwell convergence delay",
            "Offline mesh keeps working if cell networks drop",
          ],
        },
        responderPhone: {
          statusPill: "LIFE-SIGNS FLAG · L3",
          statusTone: "critical",
          headline: "L3 Podium Lounge — 1 Occupant Flagged",
          subline: "Passive life-signs sweep · No Camera / No Mic.",
          primaryMetricLabel: "Intercept Route",
          primaryMetricValue: "SW SERVICE STAIR",
          routeLine: "Fastest clear approach: Rear Loading Dock → SW Service Core → L3",
          bullets: [
            "Keeps guest evacuation cores completely separate",
            "Real-time zone status updates on Super Sky",
          ],
        },
      },
      {
        code: "T+01:15",
        label: "Skybridge Bypass & Sweep",
        commandSummary: "L2 Daycare clears via Skybridge; responder sweeps L3 Podium Lounge clear; upper-tower guests descend balanced SW/SE cores without stall.",
        normalAlarmNote: "Evacuees in NW stair are still stalled in crowd compression and backtracking to find alternate corridors.",
        pierceCommandNote: "All podium zones report passive sweep clear; Constellation groups auto-reunite at North Valet Plaza.",
        rooms: [
          { name: "Tower L16–L100", count: "Flowing Clear", status: "EVACUATING" },
          { name: "L3 Resort Podium", count: "0 in zone", status: "PASSIVE SWEEP CLEAR" },
          { name: "L2 Daycare Wing", count: "0 in wing", status: "PASSIVE SWEEP CLEAR" },
          { name: "L1 Casino & Theater", count: "0 in zone", status: "PASSIVE SWEEP CLEAR" },
          { name: "L2 Glass Skybridge", count: "Clear", status: "VERIFIED" },
          { name: "North Valet Muster", count: "Reuniting", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "GROUP REUNITING",
          statusTone: "normal",
          headline: "3 / 4 Family Members at North Valet",
          subline: "Blue Line remaining: 90 ft to North Valet Plaza Muster.",
          primaryMetricLabel: "Est. Time Saved",
          primaryMetricValue: "−42% VS NORMAL",
          routeLine: "Bypassed L3 blockage & crowd-flood bottleneck completely",
          bullets: [
            "100% offline Constellation status ring",
            "Zero microphones & zero facial recognition",
          ],
        },
        staffPhone: {
          statusPill: "WING CLEAR",
          statusTone: "verified",
          headline: "L2 Daycare & Clinic Cleared via Skybridge",
          subline: "18 / 18 youth accounted for at South Garage Muster.",
          primaryMetricLabel: "Custody Mode",
          primaryMetricValue: "PIERCE PASS READY",
          routeLine: "Offline guardian verification open at South Muster",
          bullets: [
            "Zero exposure to L3 smoke perimeter",
            "Synced live with Super Sky Command",
          ],
        },
        responderPhone: {
          statusPill: "L3 SWEEP CLEAR",
          statusTone: "verified",
          headline: "L3 Podium Lounge Cleared",
          subline: "Guest escorted to L1 Clinic triage; passive sweep confirms 0 remaining.",
          primaryMetricLabel: "Podium Status",
          primaryMetricValue: "ALL ZONES CLEAR",
          routeLine: "Fire suppression staging unobstructed at porte-cochère",
          bullets: [
            "Passive life-signs sweep · No Camera / No Mic",
            "Zero interference with guest egress stairs",
          ],
        },
      },
      {
        code: "T+03:40",
        label: "Verified Muster Resolution",
        commandSummary: "All podium & tower muster stations verified. Families reunited via Constellation Meet Up; daycare custody verified offline.",
        normalAlarmNote: "Hundreds of separated guests still searching exterior plazas and waiting on congested cell lines.",
        pierceCommandNote: "Super Sky logs full zone accountability and offline Pierce Pass check-ins across North Valet & Garage Muster.",
        rooms: [
          { name: "Tower L16–L100", count: "Verified", status: "VERIFIED" },
          { name: "L3 Resort Podium", count: "Clear", status: "VERIFIED" },
          { name: "L2 Daycare Wing", count: "Clear", status: "VERIFIED" },
          { name: "L1 Casino & Theater", count: "Clear", status: "VERIFIED" },
          { name: "L2 Glass Skybridge", count: "Clear", status: "VERIFIED" },
          { name: "North Valet Muster", count: "100% Accounted", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "CONSTELLATION COMPLETE",
          statusTone: "verified",
          headline: "4 / 4 Family Verified at North Valet",
          subline: "Offline Pierce Pass muster check-in confirmed.",
          primaryMetricLabel: "Muster Status",
          primaryMetricValue: "ALL ACCOUNTED",
          routeLine: "Zero Microphones · 100% Offline-Capable",
          bullets: [
            "Zero cellular dependency during peak congestion",
            "Illustrative modeled scenario — not a safety guarantee",
          ],
          badgeText: "FAMILY REUNITED · VERIFIED",
        },
        staffPhone: {
          statusPill: "MUSTER VERIFIED",
          statusTone: "verified",
          headline: "All Wing Guests & Youth Verified",
          subline: "Offline audit log synced to Super Sky Command.",
          primaryMetricLabel: "Unaccounted",
          primaryMetricValue: "0 REMAINING",
          routeLine: "Ready for incident debrief",
          bullets: [
            "Complete offline muster & custody accountability",
            "Zero facial recognition",
          ],
          badgeText: "100% ACCOUNTABILITY",
        },
        responderPhone: {
          statusPill: "ALL ROOMS 100% CLEAR",
          statusTone: "verified",
          headline: "ALL ROOMS 100% CLEAR",
          subline: "Podium, Daycare, Clinic & Tower cores confirmed clear.",
          primaryMetricLabel: "Sweep Confirmation",
          primaryMetricValue: "6 / 6 ZONES CLEAR",
          routeLine: "Super Sky Command standing by for all-clear",
          bullets: [
            "Designed to assist responders and operators",
            "Not a replacement for 911 or certified dispatch",
          ],
          badgeText: "ALL ROOMS 100% CLEAR",
        },
      },
    ],
  },
  {
    id: "ship",
    label: "Ocean Voyager — Deck 5 Compartment Alert",
    venueTag: "Synthetic 11-Deck Vessel + Port Dock · 100% Offline Mesh",
    parentRole: "Passenger Phone",
    staffRole: "Crew Muster Leader Phone",
    responderRole: "Bridge / Safety Team (Super Sky)",
    phases: [
      {
        code: "T+00:00",
        label: "Normal Embarkation",
        commandSummary: "Ocean Voyager docked at Harbor Gate Terminal. Passengers & crew synced on offline shipboard mesh.",
        normalAlarmNote: "Standard cabin muster card on stateroom door; no live deck-by-deck routing.",
        pierceCommandNote: "Super Sky tracks On board / Ashore status across all 11 synthetic decks and shore terminal.",
        rooms: [
          { name: "Decks 8–11 Lido", count: "On board", status: "OCCUPIED" },
          { name: "Deck 7 Muster Deck", count: "Standby", status: "VERIFIED" },
          { name: "Deck 5 Mid Atrium", count: "Active", status: "OCCUPIED" },
          { name: "Decks 3–4 Cabins", count: "On board", status: "OCCUPIED" },
          { name: "Articulated Gangway", count: "Open", status: "VERIFIED" },
          { name: "Shoreline Muster", count: "Standby", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "ON BOARD · DECK 9",
          statusTone: "normal",
          headline: "Ocean Voyager · Family 4 / 4 On Board",
          subline: "Offline CEP positioning active across Decks 1–11.",
          primaryMetricLabel: "Assigned Muster",
          primaryMetricValue: "STATION A · D7",
          routeLine: "Harbor Gate Terminal · Gangway Open",
          bullets: [
            "100% synthetic demonstration vessel — zero third-party IP",
            "Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb.",
          ],
        },
        staffPhone: {
          statusPill: "CREW READY",
          statusTone: "normal",
          headline: "Deck 7 Muster Station A · Ready",
          subline: "Offline Pierce Pass boarding & muster roster synced.",
          primaryMetricLabel: "On Board Count",
          primaryMetricValue: "SYNCED OFFLINE",
          routeLine: "Aft, Mid & Forward companionways clear",
          bullets: [
            "Not a replacement for SOLAS-mandated safety equipment",
            "Zero microphones & zero facial recognition",
          ],
        },
        responderPhone: {
          statusPill: "SUPER SKY BRIDGE",
          statusTone: "normal",
          headline: "Ocean Voyager · All Compartments Nominal",
          subline: "Ship-to-shore local mesh active across vessel & terminal.",
          primaryMetricLabel: "Compartments",
          primaryMetricValue: "NOMINAL",
          routeLine: "All stair cores & articulated gangway clear",
          bullets: [
            "Designed to assist crew and safety responders",
            "Never auto-dials 911",
          ],
        },
      },
      {
        code: "T+00:18",
        label: "Deck 5 Alert + Reroute",
        commandSummary: "Compartment smoke alert at Deck 5 Midship Atrium. Midship stair core closed; Super Sky routes passengers to Aft & Forward cores and flags 1 cabin occupant on Deck 5.",
        normalAlarmNote: "General Emergency Signal (7 short + 1 prolonged blast) sounds; generic PA does not specify that Midship Deck 5 is blocked.",
        pierceCommandNote: "Blue Line immediately balances Deck 8–11 flow to Aft & Forward companionways while Bridge team intercepts Deck 5.",
        rooms: [
          { name: "Decks 8–11 Lido", count: "Aft/Fwd Flow", status: "EVACUATING" },
          { name: "Deck 7 Muster Deck", count: "Staging", status: "EVACUATING" },
          { name: "Deck 5 Mid Atrium", count: "1 Flagged", status: "OCCUPANT FLAGGED" },
          { name: "Decks 3–4 Cabins", count: "Clearing", status: "EVACUATING" },
          { name: "Articulated Gangway", count: "Clear", status: "VERIFIED" },
          { name: "Shoreline Muster", count: "Open", status: "EVACUATING" },
        ],
        parentPhone: {
          statusPill: "DECK 5 AVOIDED · BLUE LINE",
          statusTone: "critical",
          headline: "Proceed via Aft Companionway to Deck 7",
          subline: "Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb.",
          primaryMetricLabel: "Muster Target",
          primaryMetricValue: "STATION A · AFT",
          routeLine: "Blue Line: Aft Stair Core down 2 decks → Muster Station A",
          bullets: [
            "Avoids Deck 5 Midship smoke & companionway bottleneck",
            "Lifts excluded automatically; 100% offline guidance",
          ],
        },
        staffPhone: {
          statusPill: "MUSTER ACTIVE",
          statusTone: "warn",
          headline: "Balance Flow to Aft & Forward Cores",
          subline: "Midship Atrium doors sealed; Pierce Pass check-in active at Deck 7.",
          primaryMetricLabel: "Checked In",
          primaryMetricValue: "SCANNING OFFLINE",
          routeLine: "Guide guests cleanly to Station A (Aft) & Station B (Fwd)",
          bullets: [
            "Zero cellular dependency inside steel hull",
            "Instant family group visibility",
          ],
        },
        responderPhone: {
          statusPill: "PASSIVE SWEEP FLAG",
          statusTone: "critical",
          headline: "Deck 5 Cabin 514 — 1 Occupant Flagged",
          subline: "Passive life-signs sweep · No Camera / No Mic.",
          primaryMetricLabel: "Intercept ETA",
          primaryMetricValue: "00:28 · FWD CORE",
          routeLine: "Fastest clear approach: Forward Crew Stair → Deck 5 Port Corridor",
          bullets: [
            "Avoids passenger muster flow on Aft stair",
            "Updates Super Sky Bridge board live",
          ],
        },
      },
      {
        code: "T+01:15",
        label: "Muster Check-In & Sweep",
        commandSummary: "Safety team clears Deck 5 Cabin 514. Passengers check in offline at Deck 7 Muster Stations or exit via Articulated Gangway to Shoreline Muster.",
        normalAlarmNote: "Midship stair congestion still delaying passengers who tried to descend through Deck 5.",
        pierceCommandNote: "All cabin decks report passive sweep clear; offline Pierce Pass muster tally reaches 98%.",
        rooms: [
          { name: "Decks 8–11 Lido", count: "0 in zone", status: "PASSIVE SWEEP CLEAR" },
          { name: "Deck 7 Muster Deck", count: "Checking In", status: "VERIFIED" },
          { name: "Deck 5 Mid Atrium", count: "0 in zone", status: "PASSIVE SWEEP CLEAR" },
          { name: "Decks 3–4 Cabins", count: "0 in zone", status: "PASSIVE SWEEP CLEAR" },
          { name: "Articulated Gangway", count: "Clear Flow", status: "VERIFIED" },
          { name: "Shoreline Muster", count: "Staging", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "AT MUSTER STATION A",
          statusTone: "normal",
          headline: "4 / 4 Family Checked In · Deck 7 Aft",
          subline: "Present offline Pierce Pass badge to Crew Muster Leader.",
          primaryMetricLabel: "On Board Status",
          primaryMetricValue: "4 / 4 ACCOUNTED",
          routeLine: "Optional shore egress open via Deck 2 Articulated Gangway",
          bullets: [
            "Zero microphones & zero facial recognition",
            "Works 100% offline inside steel bulkheads",
          ],
        },
        staffPhone: {
          statusPill: "TALLYING OFFLINE",
          statusTone: "normal",
          headline: "Station A Roster · 98% Accounted",
          subline: "1-tap offline Pierce Pass verification active.",
          primaryMetricLabel: "Check-In Rate",
          primaryMetricValue: "1-TAP OFFLINE",
          routeLine: "Synced to Super Sky Bridge over local mesh",
          bullets: [
            "Eliminates manual paper cabin call-outs",
            "Real-time On board / Ashore reconciliation",
          ],
        },
        responderPhone: {
          statusPill: "CABIN 514 CLEARED",
          statusTone: "verified",
          headline: "Deck 5 Cleared · Guest Escorted to Muster",
          subline: "Passive life-signs sweep confirms 0 occupants in Decks 3–11 cabins.",
          primaryMetricLabel: "Deck Sweep",
          primaryMetricValue: "ALL CABINS CLEAR",
          routeLine: "Compartment isolated; boundary cooling clear",
          bullets: [
            "Passive life-signs sweep · No Camera / No Mic",
            "Bridge Super Sky updated automatically",
          ],
        },
      },
      {
        code: "T+03:40",
        label: "Verified Muster Resolution",
        commandSummary: "All 11 synthetic decks confirmed 100% clear. Full passenger & crew accountability verified offline.",
        normalAlarmNote: "Manual cabin-by-cabin muster roll call typically takes 20–35+ minutes on large vessels.",
        pierceCommandNote: "Super Sky confirms 100% compartment sweep and verified offline Pierce Pass muster resolution.",
        rooms: [
          { name: "Decks 8–11 Lido", count: "Clear", status: "VERIFIED" },
          { name: "Deck 7 Muster Deck", count: "100% Verified", status: "VERIFIED" },
          { name: "Deck 5 Mid Atrium", count: "Clear", status: "VERIFIED" },
          { name: "Decks 3–4 Cabins", count: "Clear", status: "VERIFIED" },
          { name: "Articulated Gangway", count: "Clear", status: "VERIFIED" },
          { name: "Shoreline Muster", count: "Verified", status: "VERIFIED" },
        ],
        parentPhone: {
          statusPill: "MUSTER VERIFIED · OFFLINE",
          statusTone: "verified",
          headline: "All 4 Family Members Verified",
          subline: "Offline Pierce Pass muster confirmation logged.",
          primaryMetricLabel: "Resolution Time",
          primaryMetricValue: "03:40 MODELED",
          routeLine: "Zero Microphones · 100% Offline-Capable",
          bullets: [
            "Illustrative modeled scenario — not a safety guarantee",
            "Not a replacement for SOLAS-mandated safety equipment",
          ],
          badgeText: "MUSTER CHECK-IN VERIFIED",
        },
        staffPhone: {
          statusPill: "STATION A COMPLETE",
          statusTone: "verified",
          headline: "100% Muster Accountability Verified",
          subline: "Complete offline manifest synced with Bridge Super Sky.",
          primaryMetricLabel: "Unaccounted",
          primaryMetricValue: "0 REMAINING",
          routeLine: "Ready for Bridge stand-down order",
          bullets: [
            "Zero cellular or satellite dependency",
            "Zero facial recognition",
          ],
          badgeText: "100% MUSTER VERIFIED",
        },
        responderPhone: {
          statusPill: "ALL ROOMS 100% CLEAR",
          statusTone: "verified",
          headline: "ALL ROOMS 100% CLEAR",
          subline: "All decks & compartments confirmed clear on Super Sky.",
          primaryMetricLabel: "Vessel Status",
          primaryMetricValue: "100% ACCOUNTED",
          routeLine: "Bridge Super Sky ready for all-clear",
          bullets: [
            "Designed to assist responders and crew",
            "Zero Microphones · Local-First Mesh",
          ],
          badgeText: "ALL ROOMS 100% CLEAR",
        },
      },
    ],
  },
];

function statusClass(status: ZoneStatus): string {
  if (status === "VERIFIED" || status === "PASSIVE SWEEP CLEAR") return "cmd-zone-ok";
  if (status === "OCCUPANT FLAGGED") return "cmd-zone-flag";
  if (status === "EVACUATING") return "cmd-zone-warn";
  return "cmd-zone-idle";
}

function SyncedPhoneCard({
  role,
  payload,
  phaseCode,
}: {
  role: string;
  payload: PhonePayload;
  phaseCode: string;
}) {
  return (
    <div className="cmd-phone">
      <div className="cmd-phone-bar">
        <span className="cmd-phone-role">{role}</span>
        <span className="mono cmd-phone-time">{phaseCode}</span>
      </div>
      <div className={"cmd-phone-pill cmd-pill-" + payload.statusTone + " mono"}>
        {payload.statusPill}
      </div>
      <div className="cmd-phone-head">{payload.headline}</div>
      <div className="cmd-phone-sub">{payload.subline}</div>

      <div className="cmd-phone-metric">
        <span>{payload.primaryMetricLabel}</span>
        <strong className="mono">{payload.primaryMetricValue}</strong>
      </div>

      <div className="cmd-phone-route">
        <span className="cmd-route-dot" />
        <span>{payload.routeLine}</span>
      </div>

      <ul className="cmd-phone-list">
        {payload.bullets.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>

      {payload.badgeText ? (
        <div className="cmd-phone-verified mono">{payload.badgeText}</div>
      ) : null}
    </div>
  );
}

export function CommandMultiPhoneDemo() {
  const [scenarioId, setScenarioId] = useState<ScenarioKey>("daycare");
  const [phaseIdx, setPhaseIdx] = useState<number>(1);
  const [playing, setPlaying] = useState<boolean>(false);
  const [mobilePhoneTab, setMobilePhoneTab] = useState<0 | 1 | 2>(0);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const phase = scenario.phases[phaseIdx];

  useEffect(() => {
    if (!playing) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const id = window.setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % 4);
    }, 4200);
    return () => window.clearInterval(id);
  }, [playing]);

  const handleScenarioChange = (next: ScenarioKey) => {
    setScenarioId(next);
    setPhaseIdx(1);
    setPlaying(false);
  };

  const phones = [
    { role: scenario.parentRole, payload: phase.parentPhone },
    { role: scenario.staffRole, payload: phase.staffPhone },
    { role: scenario.responderRole, payload: phase.responderPhone },
  ];

  return (
    <section className="section cmd-section" aria-label="Super Sky Incident Command and 3 Synced Phones">
      <div className="shell">
        <div className="section-head">
          <div className="kicker">Super Sky Incident Command + 3 Synced Live Phones</div>
          <h2>See how Pierce coordinates Command and every phone in real time.</h2>
          <p className="lede">
            Step through an illustrative modeled incident to see how Super Sky Command, a Parent/Guest phone, a Teacher/Staff phone, and a Responder phone stay synchronized 100% offline.
          </p>
        </div>

        <div className="panel cmd-shell">
          {/* Scenario Selector + Scrubber Controls */}
          <div className="cmd-toolbar">
            <div className="tabs" role="tablist" aria-label="Incident Command Scenario">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={scenarioId === sc.id}
                  onClick={() => handleScenarioChange(sc.id)}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <div className="cmd-transport">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "Pause Sequence" : "▶ Play Sequence"}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setPlaying(false);
                  setPhaseIdx((p) => (p + 1) % 4);
                }}
              >
                Next Phase →
              </button>
            </div>
          </div>

          {/* 4-Phase Interactive Scrubber */}
          <div className="cmd-scrubber" role="tablist" aria-label="Incident Timeline Phase">
            {scenario.phases.map((ph, idx) => (
              <button
                key={ph.code}
                type="button"
                role="tab"
                aria-selected={phaseIdx === idx}
                className={"cmd-phase-btn" + (phaseIdx === idx ? " active" : "")}
                onClick={() => {
                  setPlaying(false);
                  setPhaseIdx(idx);
                }}
              >
                <span className="mono cmd-phase-code">{ph.code}</span>
                <span className="cmd-phase-label">{ph.label}</span>
              </button>
            ))}
          </div>

          {/* Split View: Left Super Sky Board | Right 3 Synced Phones */}
          <div className="cmd-split">
            <div className="cmd-board">
              <div className="cmd-board-head">
                <div>
                  <div className="cmd-kicker mono">SUPER SKY INCIDENT COMMAND</div>
                  <div className="cmd-venue-tag">{scenario.venueTag}</div>
                </div>
                <span className="badge badge-cyan mono">{phase.code} · {phase.label}</span>
              </div>

              <p className="cmd-summary">{phase.commandSummary}</p>

              <div className="cmd-grid-label mono">LIVE ROOM / ZONE ACCOUNTABILITY GRID</div>
              <div className="cmd-zone-grid">
                {phase.rooms.map((rm) => (
                  <div key={rm.name} className={"cmd-zone-card " + statusClass(rm.status)}>
                    <div className="cmd-zone-name">{rm.name}</div>
                    <div className="cmd-zone-meta">
                      <span className="mono cmd-zone-count">{rm.count}</span>
                      <span className="mono cmd-zone-status">{rm.status}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="cmd-log-pair">
                <div className="cmd-log cmd-log-normal">
                  <div className="cmd-log-kicker mono">UNDER NORMAL CIRCUMSTANCES</div>
                  <div>{phase.normalAlarmNote}</div>
                </div>
                <div className="cmd-log cmd-log-pierce">
                  <div className="cmd-log-kicker mono">WITH PIERCE SUPER SKY</div>
                  <div>{phase.pierceCommandNote}</div>
                </div>
              </div>
            </div>

            <div className="cmd-phones-col">
              <div className="cmd-phones-head">
                <span className="cmd-kicker mono">3 SYNCED LIVE VIRTUAL PHONES</span>
                <span className="muted" style={{ fontSize: 12 }}>
                  All three roles update simultaneously at {phase.code}
                </span>
              </div>

              {/* Mobile Phone Selector Tabs (<1080px) */}
              <div className="cmd-mobile-tabs" role="tablist" aria-label="Select Role Phone">
                {phones.map((p, idx) => (
                  <button
                    key={p.role}
                    type="button"
                    role="tab"
                    aria-selected={mobilePhoneTab === idx}
                    className={"cmd-mob-tab" + (mobilePhoneTab === idx ? " active" : "")}
                    onClick={() => setMobilePhoneTab(idx as 0 | 1 | 2)}
                  >
                    {idx === 0 ? "Parent / Guest" : idx === 1 ? "Teacher / Staff" : "Responder"}
                  </button>
                ))}
              </div>

              {/* Desktop 3-Up Grid (and Mobile Active Tab) */}
              <div className="cmd-phones-grid">
                {phones.map((p, idx) => (
                  <div
                    key={p.role}
                    className={
                      "cmd-phone-slot" + (mobilePhoneTab === idx ? " cmd-phone-slot-active" : "")
                    }
                  >
                    <SyncedPhoneCard role={p.role} payload={p.payload} phaseCode={phase.code} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Daycare Hardware & Film Preview Slot (gated by HAS_DAYCARE_MEDIA) */}
          <div className="cmd-media-slot">
            {HAS_DAYCARE_MEDIA ? (
              <div className="cmd-media-ready">
                <figure className="cmd-media-card">
                  <div className="cmd-kicker mono">DAYCARE PASSIVE LIFE-SIGNS DETECTOR &middot; HARDWARE RENDER</div>
                  <div className="cmd-media-frame">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/daycare-life-signs-detector.png"
                      alt="Ceiling-mounted passive daycare life-signs detector: low-profile matte white and brushed aluminum enclosure with a single status LED, no camera lenses and no microphone grilles"
                      width={1280}
                      height={720}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <figcaption className="cmd-media-note">
                    Ceiling-mount passive life-signs sensor. No Camera &middot; No Microphone &middot; Zero Facial Recognition &middot; Local-First Mesh.
                  </figcaption>
                </figure>
                <figure className="cmd-media-card">
                  <div className="cmd-kicker mono">4-ACT DAYCARE EMERGENCY &amp; CUSTODY DEMO &middot; 56 SEC</div>
                  <div className="cmd-media-frame">
                    <video
                      src="/media/daycare-custody-demo.mp4"
                      controls
                      playsInline
                      preload="metadata"
                      poster="/images/daycare-life-signs-detector.png"
                      aria-label="4-Act Daycare Emergency and Custody Resolution demo video"
                    />
                  </div>
                  <figcaption className="cmd-media-note">
                    Drop-off check-in, hallway smoke incident with baseline alarms, Super Sky Command Red vs. Blue with synced phones, and offline Pierce Pass custody handoff.
                  </figcaption>
                </figure>
              </div>
            ) : (
              <div className="cmd-media-placeholder">
                <div>
                  <div className="cmd-kicker mono">DAYCARE PASSIVE LIFE-SIGNS HARDWARE &amp; 4-ACT CUSTODY FILM</div>
                  <div className="cmd-media-title">
                    Ceiling-Mount Passive Life-Signs Sensor Render &amp; 4-Act Custody Demo Video
                  </div>
                  <p className="cmd-media-note">
                    Architectural hardware enclosure (No Camera · No Microphone · Local-First Mesh) and 4-Act Daycare Custody walkthrough slot ready for final media assets.
                  </p>
                </div>
                <span className="badge mono">MEDIA SLOT READY</span>
              </div>
            )}
          </div>

          <div className="cmd-trust-bar mono">
            Zero Microphones · 100% Offline-Capable · Zero Facial Recognition · Local-First Mesh
          </div>
        </div>

        <CompactDisclaimer summary="Illustrative responder scenario" title="Responder scenario disclaimer">
            <p>Illustrative modeled scenario designed to assist responders and operators. Never auto-dials 911 and is not a replacement for 911, SOLAS-mandated equipment, or certified emergency dispatch. Pending final Apple approval, the app will… deliver authorized emergency alerts through Silent Mode and Do Not Disturb.</p>
          </CompactDisclaimer>
      </div>
    </section>
  );
}
