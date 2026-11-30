// Saltwind Corsairs — the sea itself: wind, swell and the point of sail.
// Wind is a slow, living thing: it veers a little every second and gusts
// in long swells, so no two crossings of the same stretch feel alike.
import { CFG } from './config.js';

export function createSea(rng) {
  return {
    // Wind direction: the compass bearing the wind blows FROM, radians.
    windFrom: rng.range(0, Math.PI * 2),
    windStrength: rng.range(0.55, 0.85),
    gustPhase: rng.range(0, Math.PI * 2),
    time: 0,
    // Three swell layers, each a direction and wavelength, for the render.
    swells: [
      { dir: rng.range(0, Math.PI * 2), len: 90, amp: 1.0, speed: 0.9 },
      { dir: rng.range(0, Math.PI * 2), len: 47, amp: 0.55, speed: 1.4 },
      { dir: rng.range(0, Math.PI * 2), len: 23, amp: 0.3, speed: 2.1 },
    ],
  };
}

export function updateSea(sea, dt) {
  sea.time += dt;
  // The wind veers slowly, a few degrees a minute, and gusts breathe.
  sea.windFrom += Math.sin(sea.time * 0.05) * CFG.WIND_SHIFT_RATE * dt;
  const gust = 0.5 + 0.5 * Math.sin(sea.time * 0.11 + sea.gustPhase);
  sea.windStrength +=
    (CFG.WIND_MIN + (CFG.WIND_MAX - CFG.WIND_MIN) * gust - sea.windStrength) *
    Math.min(1, dt * 0.25);
}

// How fast a ship can sail at `heading` in this wind, 0..1.
// Sailing straight into the wind (in irons) barely moves; a beam reach
// is the fastest point of sail; running dead downwind is slower again.
export function pointOfSailFactor(sea, heading) {
  let diff = Math.abs(angleDiff(heading, sea.windFrom + Math.PI));
  // diff is the angle between the heading and where the wind blows TO.
  // 0 means running before the wind, PI means dead into it.
  const deg = diff;
  if (deg > Math.PI * 0.85) return 0.12; // in irons
  if (deg > Math.PI * 0.6) return 0.45; // close hauled
  if (deg > Math.PI * 0.3) return 1.0; // beam reach
  if (deg > Math.PI * 0.12) return 0.85; // broad reach
  return 0.7; // running
}

// Smallest signed angle from a to b, in (-PI, PI].
export function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

// Wind as a vector the storms and drift can use (blowing TO).
export function windVector(sea) {
  const to = sea.windFrom + Math.PI;
  return {
    x: Math.cos(to) * sea.windStrength,
    y: Math.sin(to) * sea.windStrength,
  };
}

// Wind strength as the knots a sailor would call it (1 unit ≈ 12 knots).
export function windKnots(sea) {
  return Math.round(sea.windStrength * 12);
}

// Compass label for a bearing in radians, for the HUD wind rose.
export function compassLabel(angle) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((angle % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 4)) % 8;
  return names[idx];
}
