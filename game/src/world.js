// Saltwind Corsairs — the charted world: islands, ports, rocks, storms.
// Three ports trade the three goods at different prices; islands and
// rocks are solid and hurt; storms wander the chart and chew hulls.
import { CFG, GOODS } from './config.js';

export function createWorld(rng) {
  // Islands are hand-placed for a good chart, then jittered by the seed
  // so every staged screenshot still matches the live game.
  const islandDefs = [
    { x: 700, y: 600, r: 260, name: 'Gullhaven' },
    { x: 2100, y: 500, r: 200, name: 'Copper Cay' },
    { x: 3500, y: 700, r: 240, name: 'Saltspire' },
    { x: 1200, y: 1900, r: 300, name: 'Widow Rock' },
    { x: 2900, y: 2100, r: 260, name: 'Turtle Back' },
    { x: 3700, y: 2500, r: 190, name: 'Deadman Reef' },
    { x: 500, y: 2600, r: 170, name: 'Little Gull' },
  ];
  const islands = islandDefs.map((d) => ({
    x: d.x + rng.range(-40, 40),
    y: d.y + rng.range(-40, 40),
    r: d.r + rng.range(-15, 15),
    name: d.name,
    palms: Math.floor(rng.range(3, 8)),
    palmSeed: rng.range(0, 1000),
  }));

  // One port per trading island, on its shore, each with its own prices.
  const portDefs = [
    { island: 0, name: 'Gullhaven', mult: { rum: 0.8, spice: 1.25, silk: 1.0 } },
    { island: 1, name: 'Copper Cay', mult: { rum: 1.3, spice: 0.85, silk: 1.15 } },
    { island: 2, name: 'Saltspire', mult: { rum: 1.05, spice: 1.0, silk: 0.75 } },
  ];
  const ports = portDefs.map((p) => {
    const isl = islands[p.island];
    const a = rng.range(0, Math.PI * 2);
    return {
      name: p.name,
      x: isl.x + Math.cos(a) * (isl.r + 55),
      y: isl.y + Math.sin(a) * (isl.r + 55),
      mult: p.mult,
    };
  });

  // Rocks lurk near islands and in the open sea lanes.
  const rocks = [];
  for (let i = 0; i < 26; i++) {
    rocks.push({
      x: rng.range(150, CFG.WORLD_W - 150),
      y: rng.range(150, CFG.WORLD_H - 150),
      r: rng.range(12, 30),
    });
  }

  const storms = [];
  for (let i = 0; i < 2; i++) {
    storms.push({
      x: rng.range(600, CFG.WORLD_W - 600),
      y: rng.range(600, CFG.WORLD_H - 600),
      r: CFG.STORM_RADIUS,
      heading: rng.range(0, Math.PI * 2),
    });
  }

  return { islands, ports, rocks, storms };
}

export function updateWorld(world, sea, dt) {
  for (const s of world.storms) {
    // Storms drift with the wind and slowly wander.
    const w = { x: Math.cos(sea.windFrom + Math.PI), y: Math.sin(sea.windFrom + Math.PI) };
    s.x += (Math.cos(s.heading) * 0.6 + w.x * 0.8) * CFG.STORM_SPEED * dt;
    s.y += (Math.sin(s.heading) * 0.6 + w.y * 0.8) * CFG.STORM_SPEED * dt;
    s.heading += Math.sin(performance.now() * 0.0001 + s.x) * 0.1 * dt;
    if (s.x < 200 || s.x > CFG.WORLD_W - 200) s.heading = Math.PI - s.heading;
    if (s.y < 200 || s.y > CFG.WORLD_H - 200) s.heading = -s.heading;
    s.x = Math.max(150, Math.min(CFG.WORLD_W - 150, s.x));
    s.y = Math.max(150, Math.min(CFG.WORLD_H - 150, s.y));
  }
}

// Price of one unit of a good at a port, in gold.
export function priceAt(port, good) {
  const base = GOODS.find((g) => g.id === good.id).base;
  return Math.max(1, Math.round(base * port.mult[good.id]));
}

// A port by its name, for the staging code and the tests.
export function portByName(world, name) {
  return world.ports.find((p) => p.name === name) || null;
}

// The nearest port within docking distance, or null.
export function nearestPort(world, x, y) {
  let best = null;
  let bestD = CFG.DOCK_DIST;
  for (const p of world.ports) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// Push a circle (ship) out of islands and rocks. Returns 'island',
// 'rock' or null for what it hit, so the caller can charge hull.
export function collideWorld(world, body, radius) {
  for (const isl of world.islands) {
    const d = Math.hypot(body.x - isl.x, body.y - isl.y);
    const min = isl.r * 0.82 + radius;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      body.x += (body.x - isl.x) * push;
      body.y += (body.y - isl.y) * push;
      return 'island';
    }
  }
  for (const rock of world.rocks) {
    const d = Math.hypot(body.x - rock.x, body.y - rock.y);
    const min = rock.r + radius;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      body.x += (body.x - rock.x) * push;
      body.y += (body.y - rock.y) * push;
      return 'rock';
    }
  }
  return null;
}

// True when a point is inside any storm cell.
export function inStorm(world, x, y) {
  for (const s of world.storms) {
    if (Math.hypot(x - s.x, y - s.y) < s.r) return s;
  }
  return null;
}
