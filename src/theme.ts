/**
 * SpecDrop brand system.
 *
 * Every colour, font, timing, easing, spring and spacing value lives here so
 * that every video on the channel moves and looks exactly the same.
 * Components must import from this file instead of hard-coding values.
 */
import { continueRender, delayRender, Easing, staticFile } from "remotion";

/* ------------------------------------------------------------------ */
/* Video format                                                        */
/* ------------------------------------------------------------------ */

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 60,
} as const;

/** Seconds -> frames, always rounded so sequences stay integer. */
export const sec = (seconds: number): number => Math.round(seconds * VIDEO.fps);

/* ------------------------------------------------------------------ */
/* Colour                                                              */
/* ------------------------------------------------------------------ */

export const COLORS = {
  bg: "#0A0A0A",
  /** Stops for the slow animated background gradient (very subtle). */
  bgGlowA: "rgba(47, 128, 255, 0.16)",
  bgGlowB: "rgba(120, 90, 255, 0.08)",
  accent: "#2F80FF",
  accentBright: "#6FA8FF",
  accentGlow: "rgba(47, 128, 255, 0.55)",
  text: "#FFFFFF",
  textDim: "rgba(255, 255, 255, 0.62)",
  textFaint: "rgba(255, 255, 255, 0.32)",
  track: "rgba(255, 255, 255, 0.07)",
  loserBar: "#3B4150",
  panel: "rgba(255, 255, 255, 0.05)",
  panelBorder: "rgba(255, 255, 255, 0.10)",
} as const;

/* ------------------------------------------------------------------ */
/* Typography (Inter: bold for numbers & headlines)                    */
/* ------------------------------------------------------------------ */

/**
 * Inter, self-hosted (public/fonts, the official Google Fonts variable file,
 * weights 100–900). Renders no longer depend on reaching fonts.gstatic.com,
 * which fails behind TLS-intercepting proxies and on offline render machines.
 */
const INTER_FAMILY = "Inter";
if (typeof document !== "undefined" && typeof FontFace !== "undefined") {
  const handle = delayRender("Loading Inter");
  const face = new FontFace(INTER_FAMILY, `url(${staticFile("fonts/Inter-latin-var.woff2")}) format("woff2")`, {
    weight: "100 900",
    style: "normal",
  });
  face
    .load()
    .then((loaded) => {
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(loaded);
      continueRender(handle);
    })
    .catch((err) => {
      console.error("Inter failed to load", err);
      continueRender(handle);
    });
}
const inter = { fontFamily: INTER_FAMILY };

export const FONT = {
  family: inter.fontFamily,
  weight: {
    body: 500,
    bold: 700,
    headline: 800,
    number: 900,
  },
  size: {
    hook: 104,
    title: 92,
    subtitle: 44,
    label: 38,
    number: 64,
    small: 30,
    score: 56,
  },
  /** Numbers never jitter while counting. */
  numeric: { fontVariantNumeric: "tabular-nums" as const },
  tracking: {
    headline: "-0.035em",
    caps: "0.08em",
  },
} as const;

/* ------------------------------------------------------------------ */
/* Motion: easings (custom bezier only – never linear)                 */
/* ------------------------------------------------------------------ */

export const EASE = {
  /** Fast start, long soft landing. Default for anything entering. */
  out: Easing.bezier(0.16, 1, 0.3, 1),
  /** Symmetric, for drifts and cross-fades. */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** Things leaving the frame. */
  in: Easing.bezier(0.55, 0, 0.9, 0.35),
  /** Whip pan: holds, snaps hard through the middle, holds again. */
  whip: Easing.bezier(0.85, 0, 0.15, 1),
  /** Counting numbers: quick climb, slow settle on the final digit. */
  count: Easing.bezier(0.22, 1, 0.36, 1),
} as const;

/* ------------------------------------------------------------------ */
/* Motion: springs                                                     */
/* ------------------------------------------------------------------ */

export const SPRING = {
  /** Word pop-ins, badges. Overshoots a little. */
  pop: { damping: 11, stiffness: 190, mass: 0.6 },
  /** Panels sliding in. Fast, no wobble. */
  snappy: { damping: 20, stiffness: 210, mass: 0.7 },
  /** Spec bars growing. Soft physical overshoot. */
  bar: { damping: 13, stiffness: 70, mass: 0.9 },
  /** Calm settles (camera, big objects). */
  smooth: { damping: 200, stiffness: 60, mass: 1 },
  /** Winner zoom: heavy and punchy. */
  impact: { damping: 14, stiffness: 120, mass: 1.1 },
} as const;

/* ------------------------------------------------------------------ */
/* Timings (seconds; convert with sec())                               */
/* ------------------------------------------------------------------ */

export const TIMING = {
  hook: {
    duration: 3.6,
    wordStagger: 0.13,
  },
  round: {
    duration: 3.6,
    titleIn: 0,
    subtitleDelay: 0.18,
    barsStart: 0.55,
    barStagger: 0.22,
    countUp: 1.1,
    winnerHighlight: 1.75,
    /** When the scoreboard registers the point, relative to round start. */
    scoreUpdate: 2.0,
  },
  winner: {
    duration: 5.4,
    suspense: 2.3,
    burst: 0.9,
  },
  transition: {
    whip: 0.42,
    zoom: 0.5,
    slide: 0.45,
  },
} as const;

/* ------------------------------------------------------------------ */
/* Ambient motion – something always moves                             */
/* ------------------------------------------------------------------ */

export const AMBIENT = {
  /** Background gradient blob loop period (s). */
  gradientPeriod: 11,
  particleCount: 46,
  /** Device idle sway (radians) and period (s). */
  deviceSway: 0.42,
  deviceSwayPeriod: 6.5,
  deviceBob: 0.05,
  deviceBobPeriod: 3.8,
  /** 3D camera drift (world units) and period (s). */
  cameraDrift: 0.18,
  cameraDriftPeriod: 9,
} as const;

/* ------------------------------------------------------------------ */
/* Motion blur                                                          */
/* ------------------------------------------------------------------ */

export const MOTION_BLUR = {
  /** Sub-frame samples while a transition runs (each sample = one extra render). */
  samples: 3,
  /** Samples for the winner zoom (only one 3D scene on screen, so we can afford more). */
  revealSamples: 8,
  shutterAngle: 200,
} as const;

/* ------------------------------------------------------------------ */
/* Layout & TikTok safe zones                                          */
/* ------------------------------------------------------------------ */

/** Keep important text inside these insets (px). */
export const SAFE = {
  top: 150,
  bottom: 400,
  right: 120,
  left: 64,
} as const;

/** The rectangle where text is allowed. */
export const SAFE_RECT = {
  x: SAFE.left,
  y: SAFE.top,
  width: VIDEO.width - SAFE.left - SAFE.right,
  height: VIDEO.height - SAFE.top - SAFE.bottom,
} as const;

export const SPACE = {
  xs: 8,
  sm: 16,
  md: 24,
  lg: 40,
  xl: 64,
  xxl: 96,
  radius: 22,
  barHeight: 74,
  barGap: 34,
} as const;

/** Vertical anchors (px from top) shared by every round layout. */
export const LAYOUT = {
  scoreboardTop: SAFE.top + 18,
  roundTitleTop: SAFE.top + 150,
  stageTop: 500,
  stageHeight: 610,
  barsTop: 1110,
} as const;

/* ------------------------------------------------------------------ */
/* 3D look                                                              */
/* ------------------------------------------------------------------ */

export const STUDIO = {
  exposure: 1.05,
  envIntensity: 0.9,
  key: { intensity: 2.6, position: [3.5, 4.5, 5] as const },
  fill: { intensity: 0.7, position: [-4.5, 1.5, 3] as const, color: "#cfe0ff" },
  rim: { intensity: 3.2, position: [-1.5, 3, -5] as const, color: "#7fb0ff" },
  floorY: -1.25,
  shadowOpacity: 0.45,
} as const;

/* ------------------------------------------------------------------ */
/* KEYNOTE look – calm, restrained preset (used by iphone-16-17-18-pro) */
/* ------------------------------------------------------------------ */

/**
 * One easing curve for everything in keynote videos: camera, text, bars,
 * numbers. Soft start, confident deceleration, no overshoot.
 */
export const KEYNOTE_EASE = Easing.bezier(0.45, 0, 0.15, 1);

export const KEYNOTE = {
  ease: KEYNOTE_EASE,
  colors: {
    bg: "#000000",
    text: "#FFFFFF",
    /** Secondary info. */
    grey: "#8E8E93",
    /** Unchanged values fade to this. */
    unchanged: "#5A5A5F",
    accent: COLORS.accent,
    hairline: "rgba(255,255,255,0.14)",
  },
  /** Seconds. Every entrance/exit uses these so the rhythm is identical. */
  enter: 0.5,
  exit: 0.4,
  /** Distance (px) text travels on entrance/exit. */
  rise: 26,
  /** Delay between the three columns appearing. */
  columnStagger: 0.08,
  /** Three-column grid inside the safe zone (x centres, px). */
  columns: [
    SAFE.left + (VIDEO.width - SAFE.left - SAFE.right) / 6,
    SAFE.left + (VIDEO.width - SAFE.left - SAFE.right) / 2,
    SAFE.left + ((VIDEO.width - SAFE.left - SAFE.right) * 5) / 6,
  ] as const,
  columnWidth: (VIDEO.width - SAFE.left - SAFE.right) / 3,
  /** Vertical anchors (px). */
  y: {
    label: SAFE.top + 70,
    title: SAFE.top + 112,
    values: 1070,
    sub: 1175,
    footnote: 1300,
  },
  size: {
    label: 28,
    title: 70,
    value: 76,
    unit: 30,
    tag: 22,
    hook: 92,
  },
} as const;

/**
 * Symmetric two-column grid for two-device keynote videos. Uses the larger
 * right safe inset on both sides, so both columns get exactly the same width
 * and the same distance from the edge (equal treatment for both brands).
 */
export const GRID2 = {
  left: SAFE.right,
  right: VIDEO.width - SAFE.right,
  width: VIDEO.width - SAFE.right * 2,
  gutter: 40,
  colWidth: (VIDEO.width - SAFE.right * 2 - 40) / 2,
  /** Last pixel row text may use. */
  bottom: VIDEO.height - SAFE.bottom,
} as const;
