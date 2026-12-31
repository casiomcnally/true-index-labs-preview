export const SHOW_PARTNERS = false;

export type AudienceId = "families" | "venues" | "responders" | "partners";

export interface ProblemSolution {
  problem: string;
  solution: string;
}

export interface AudienceSpec {
  id: AudienceId;
  href: string;
  shortLabel: string;
  title: string;
  kicker: string;
  doorProblem: string;
  doorSolution: string;
  headline: string;
  intro: string;
  ctaLabel: string;
  accentDay: string;
  accentNight: string;
  problems: ProblemSolution[];
}

export const AUDIENCES: Record<AudienceId, AudienceSpec> = {
  families: {
    id: "families",
    href: "/families",
    shortLabel: "Families",
    title: "Families & Groups",
    kicker: "Families & Groups · Constellations",
    doorProblem: "A child wanders at a packed park, or a group splits up with no cell signal.",
    doorSolution: "Keep your Constellation together on iOS—from across town to the exact room.",
    headline: "Keep your Constellation together, from across town to the exact room.",
    intro:
      "One everyday iOS app for traveling families, across-town meetups, theme parks, and cruises—with instant emergency guidance when seconds count, even when cell networks go down.",
    ctaLabel: "Join the waitlist",
    accentDay: "#1F6F78",
    accentNight: "#6FBFC2",
    problems: [
      {
        problem: "A child wanders when park towers are overloaded, cell service drops on a cruise ship, or a storm knocks out power.",
        solution:
          "Opt-in Constellation perimeter alert, guided indoor/outdoor intercept, and verified guardian reunification on iOS over local-first peer-to-peer mesh—even when cell towers or Wi-Fi fail (zero facial recognition).",
      },
      {
        problem: "Losing each other at the building entrance during an across-town meetup.",
        solution:
          "Seamless outdoor-to-indoor handoff down to the exact floor and room on iOS, with an auto-expiring consent timer and zero covert tracking.",
      },
      {
        problem: "No time to download or learn a separate emergency app under stress.",
        solution:
          "Instant Pierce Pass → Pierce Thru mode flip inside the exact same iOS app your family already uses every day.",
      },
    ],
  },
  venues: {
    id: "venues",
    href: "/venues",
    shortLabel: "Venues",
    title: "Venues & Operators",
    kicker: "Venues & Operators · Blueprint-Powered",
    doorProblem: "Guests get lost indoors, stairwells bottleneck in evacuations, and basements lose signal.",
    doorSolution: "Turn the floor plans you already have into a better guest day and a faster evacuation.",
    headline: "Turn the floor plans you already have into a better guest day and a faster evacuation.",
    intro:
      "Share your floor plan once. Pierce maps your indoor corridors, stairs, and exits into a 100% offline iOS experience for everyday guest flow and dynamic emergency rerouting—with zero paid third-party map APIs.",
    ctaLabel: "Share Your Blueprint / Contact for Pricing",
    accentDay: "#A8701F",
    accentNight: "#E3A857",
    problems: [
      {
        problem: "Guests get lost in sprawling corridors, concourses, or ship decks while staff answer repetitive directions.",
        solution:
          "Offline indoor wayfinding on iOS with live Sky crowd and wait-time visibility plus one-tap Meet Here pins built straight from your blueprint.",
      },
      {
        problem: "During an emergency, crowds jam the nearest stairwell or walk toward a blocked exit.",
        solution:
          "Circulatory exit routing spreads foot traffic across open exits and reroutes around blocked paths in real time—without relying on cell towers or Wi-Fi.",
      },
      {
        problem: "Cloud navigation tools fail in basements, steel-hulled ships, and power outages.",
        solution:
          "Zero paid third-party map APIs and zero cloud dependence—a 100% offline iOS overlay with local store-and-forward mesh.",
      },
    ],
  },
  responders: {
    id: "responders",
    href: "/responders",
    shortLabel: "Responders",
    title: "First Responders",
    kicker: "First Responders & Command · Super Sky",
    doorProblem: "Arriving on scene with no floor-by-floor headcount when cell towers are jammed or down.",
    doorSolution: "A live multi-floor, multi-deck command picture that works with no cell coverage.",
    headline: "A live multi-floor, multi-deck command picture that works with no cell coverage.",
    intro:
      "Super Sky gives incident command live zone headcount, buddy-ferry evacuation pairing, closest-AED dispatch, and maritime muster accountability on iOS—operating over 100% offline peer-to-peer mesh.",
    ctaLabel: "Request Responder Briefing",
    accentDay: "#B4472F",
    accentNight: "#E8836B",
    problems: [
      {
        problem: "Arriving on scene without knowing which floors, decks, or rooms still hold unverified or stranded occupants.",
        solution:
          "Super Sky live zone headcount (accounted for, in transit, unverified, stranded) links responders, staff, and guests on iOS over local-first mesh—even with zero cell or Wi-Fi coverage.",
      },
      {
        problem: "Non-ambulatory guests or sudden cardiac events slow down evacuation and triage.",
        solution:
          "Structured buddy-ferry evacuation pairing and closest-AED dispatch coordinated inside the same offline iOS command view.",
      },
      {
        problem: "Cell networks saturate or fail during storms, blackouts, high-rise incidents, or maritime emergencies.",
        solution:
          "100% offline peer-to-peer mesh relay with battery-pooling survival mode, plus family-together lifeboat rebalancing on vessels.",
      },
    ],
  },
  partners: {
    id: "partners",
    href: "/partners",
    shortLabel: "Safety Partners",
    title: "Safety Partners",
    kicker: "Nonprofits · Community Safety",
    doorProblem: "Families and volunteers at community events need calm, consent-first reunification without surveillance.",
    doorSolution: "Give the families you serve a calm, consent-first way to stay together and reunite fast.",
    headline: "Give the families you serve a calm, consent-first way to stay together and reunite fast.",
    intro:
      "Built for nonprofits, youth programs, and community safety teams on iOS. Uses filed Pierce features—opt-in family reunification, separation alerts, evacuation headcount, and offline responder coordination—with strict privacy guardrails.",
    ctaLabel: "Request a Partner Conversation",
    accentDay: "#3E7C6A",
    accentNight: "#7CC4A8",
    problems: [
      {
        problem: "A child separates from their guardian in a crowded venue, festival, or community event.",
        solution:
          "Opt-in Constellation perimeter alert, guided indoor/outdoor intercept, and verified guardian reunification on iOS with zero facial recognition and zero covert tracking.",
      },
      {
        problem: "Volunteers cannot quickly account for every participant during a weather shelter-in-place or evacuation.",
        solution:
          "Live zone headcount (accounted for, in transit, unverified, stranded) shared locally across staff and volunteer iOS devices with no cloud dependency.",
      },
      {
        problem: "Jammed or dead cell service breaks group texts and cloud apps right when coordination matters most.",
        solution:
          "100% offline peer-to-peer mesh relay on iOS with Super Sky responder coordination when outside agencies arrive.",
      },
    ],
  },
};

export function getVisibleAudienceIds(): AudienceId[] {
  return SHOW_PARTNERS
    ? ["families", "venues", "responders", "partners"]
    : ["families", "venues", "responders"];
}

export function getVisibleAudiences(): AudienceSpec[] {
  return getVisibleAudienceIds().map((id) => AUDIENCES[id]);
}
