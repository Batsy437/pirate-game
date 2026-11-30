// Saltwind Corsairs — the player's ship: helm, sail trim and hull.
// A sailing ship never stops on a dime: speed builds with the wind and
// the helm only bites while the ship has way on her.
import { CFG } from './config.js';
import { angleDiff, pointOfSailFactor } from './sea.js';

export function createPlayerShip(x, y) {
  return {
    x,
    y,
    heading: -Math.PI / 2, // facing north up the chart
    speed: 0,
    sail: 0.7, // sail trim 0..1, W raises it, S lowers it
    hull: CFG.HULL_MAX,
    turnInput: 0,
    sailInput: 0,
    reload: 0, // seconds until the guns are ready again
    flash: 0, // muzzle-flash timer for the render
    wake: [], // recent positions, drawn as a fading wake
    bumped: 0, // damage-flash timer
  };
}

// One physics step. `held` is {left, right, sailUp, sailDown} booleans.
// `cargoLoad` is 0..1 (hold fullness) and slows the ship down.
export function updatePlayerShip(ship, sea, held, cargoLoad, dt) {
  // Sail trim: W hoists more canvas, S spills the wind.
  if (held.sailUp) ship.sail = Math.min(1, ship.sail + CFG.SAIL_STEP * 2 * dt);
  if (held.sailDown) ship.sail = Math.max(0, ship.sail - CFG.SAIL_STEP * 2 * dt);

  // Target speed from wind, point of sail, canvas and cargo.
  const sailFactor = pointOfSailFactor(sea, ship.heading);
  const cargoFactor = 1 - CFG.CARGO_SLOW * cargoLoad;
  const target =
    CFG.SHIP_MAX_SPEED * sailFactor * ship.sail * cargoFactor * (0.55 + 0.45 * sea.windStrength);

  // Speed eases toward the target instead of snapping to it.
  const rate = target > ship.speed ? CFG.SHIP_ACCEL : CFG.SHIP_ACCEL * 1.6;
  if (ship.speed < target) ship.speed = Math.min(target, ship.speed + rate * dt);
  else ship.speed = Math.max(target, ship.speed - rate * dt);

  // The helm: A/D turn the ship, but only while she has way on her.
  const helm = (held.left ? -1 : 0) + (held.right ? 1 : 0);
  const way = Math.min(1, Math.abs(ship.speed) / 60);
  ship.heading += helm * CFG.SHIP_TURN * way * dt;

  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;

  // Keep the ship inside the chart.
  ship.x = Math.max(40, Math.min(CFG.WORLD_W - 40, ship.x));
  ship.y = Math.max(40, Math.min(CFG.WORLD_H - 40, ship.y));

  if (ship.reload > 0) ship.reload -= dt;
  if (ship.flash > 0) ship.flash -= dt;
  if (ship.bumped > 0) ship.bumped -= dt;

  // Remember a short wake trail for the renderer.
  ship.wake.push({ x: ship.x, y: ship.y });
  if (ship.wake.length > 26) ship.wake.shift();
}

// Reload time in seconds: more crew hands haul the guns faster.
export function reloadTime(crew) {
  const hands = Math.max(0, crew - 4);
  return Math.max(CFG.RELOAD_MIN, CFG.RELOAD_BASE - hands * CFG.RELOAD_CREW_BONUS);
}

// Speed in knots for the HUD (purely cosmetic, 1 knot ~ 9 px/s here).
export function knots(ship) {
  return Math.max(0, ship.speed / 9);
}

// Sail trim as a whole percent, for the HUD's sail gauge.
export function sailPercent(ship) {
  return Math.round(ship.sail * 100);
}

// Angle of the ship relative to the wind, for the HUD's point-of-sail tag.
export function pointOfSailName(sea, heading) {
  const diff = Math.abs(angleDiff(heading, sea.windFrom + Math.PI));
  if (diff > Math.PI * 0.85) return 'In irons';
  if (diff > Math.PI * 0.6) return 'Close hauled';
  if (diff > Math.PI * 0.3) return 'Beam reach';
  if (diff > Math.PI * 0.12) return 'Broad reach';
  return 'Running';
}
