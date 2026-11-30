// Saltwind Corsairs — cannon balls: flight, splash and the dotted arc.
// A ball flies straight across the water and loses speed to drag, so the
// dotted preview arc is the honest path the ball will take.
import { CFG } from './config.js';

export function createBalls() {
  return [];
}

// Loose a ball from (x, y) along `angle`. `from` tags the shooter so a
// ship never hits itself with its own broadside.
export function fireBall(balls, x, y, angle, from, power = 1) {
  const speed = CFG.BALL_SPEED * power;
  balls.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    from,
    traveled: 0,
    alive: true,
    splash: 0,
  });
}

// Simulate the arc a ball would fly from (x, y) along `angle`, for the
// dotted preview the player aims with. Same drag, same range cap.
export function arcPoints(x, y, angle, power = 1) {
  const pts = [];
  let px = x;
  let py = y;
  let vx = Math.cos(angle) * CFG.BALL_SPEED * power;
  let vy = Math.sin(angle) * CFG.BALL_SPEED * power;
  let traveled = 0;
  const step = 1 / 30;
  while (traveled < CFG.BALL_RANGE && pts.length < CFG.ARC_DOTS) {
    px += vx * step;
    py += vy * step;
    const drag = 1 - CFG.BALL_DRAG * step;
    vx *= drag;
    vy *= drag;
    traveled += Math.hypot(vx, vy) * step;
    pts.push({ x: px, y: py });
  }
  return pts;
}

// The last point of a ball's arc — the ring the renderer draws so the
// player can see exactly where the shot will run out of steam.
export function arcEnd(x, y, angle, power = 1) {
  const pts = arcPoints(x, y, angle, power);
  return pts.length > 0 ? pts[pts.length - 1] : { x, y };
}

// Move every ball one step. `hitShip` is called with (ball, ship) for each
// ship the ball can hit and must return true when the ball struck it.
// Returns the list of balls that splashed out this step.
export function updateBalls(balls, hitShip, dt) {
  const splashed = [];
  for (const b of balls) {
    if (!b.alive) continue;
    const step = Math.hypot(b.vx, b.vy) * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const drag = 1 - CFG.BALL_DRAG * dt;
    b.vx *= drag;
    b.vy *= drag;
    b.traveled += step;
    if (b.traveled >= CFG.BALL_RANGE || b.x < 0 || b.x > CFG.WORLD_W || b.y < 0 || b.y > CFG.WORLD_H) {
      b.alive = false;
      b.splash = 0.001;
      splashed.push(b);
      continue;
    }
    if (hitShip(b)) {
      b.alive = false;
      b.splash = 0.001;
      splashed.push(b);
    }
  }
  // Dead balls are kept briefly so the renderer can draw their splash.
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (!b.alive) {
      b.splash += dt;
      if (b.splash > 0.7) balls.splice(i, 1);
    }
  }
  return splashed;
}
