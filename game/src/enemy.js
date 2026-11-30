// Saltwind Corsairs — enemy raiders: black sails on the horizon.
// A raider sails in from beyond the edge of the view, closes to cannon
// range, holds a firing line off the player's beam and shoots back.
// Sink one and its cargo floats free as gold.
import { CFG } from './config.js';
import { angleDiff } from './sea.js';

let nextId = 1;

export function createEnemy(x, y, rng) {
  const names = ['Widow', 'Gallows', 'Ratline', 'Cutlass', 'Morrow', 'Hagfish'];
  return {
    id: nextId++,
    name: rng.pick(names),
    x,
    y,
    heading: rng.range(0, Math.PI * 2),
    speed: 0,
    hp: CFG.ENEMY_HP,
    fireTimer: rng.range(2, 4),
    flash: 0,
    wake: [],
    sinking: 0, // >0 while the ship goes down, then it is removed
    smoke: 0,
  };
}

// Where a new raider appears: just past the horizon from the player,
// so the player always sees a sail arrive rather than pop in.
export function spawnPoint(player, rng) {
  const a = rng.range(0, Math.PI * 2);
  const d = CFG.ENEMY_SPAWN_DIST + rng.range(0, 250);
  return {
    x: Math.max(60, Math.min(CFG.WORLD_W - 60, player.x + Math.cos(a) * d)),
    y: Math.max(60, Math.min(CFG.WORLD_H - 60, player.y + Math.sin(a) * d)),
  };
}

export function updateEnemies(enemies, player, fireEnemyCannon, dt) {
  for (const e of enemies) {
    if (e.sinking > 0) {
      e.sinking += dt;
      e.smoke += dt;
      continue;
    }
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy);
    const toPlayer = Math.atan2(dy, dx);

    // Steer: close the distance, then hold a firing line off the beam.
    // A raider down to its last hull point turns tail and runs instead.
    let want = toPlayer;
    if (e.hp <= CFG.ENEMY_FLEE_HP && dist < CFG.ENEMY_FLEE_DIST) want = toPlayer + Math.PI;
    else if (dist < 300) want = toPlayer + Math.PI / 2;
    const turn = angleDiff(e.heading, want);
    e.heading += Math.max(-1.1 * dt, Math.min(1.1 * dt, turn));

    const target = dist > 340 ? CFG.ENEMY_SPEED : CFG.ENEMY_SPEED * 0.55;
    e.speed += (target - e.speed) * Math.min(1, dt * 0.8);
    e.x += Math.cos(e.heading) * e.speed * dt;
    e.y += Math.sin(e.heading) * e.speed * dt;
    e.x = Math.max(40, Math.min(CFG.WORLD_W - 40, e.x));
    e.y = Math.max(40, Math.min(CFG.WORLD_H - 40, e.y));

    // Fire when in range: a broadside aimed a little ahead of the player.
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && dist < CFG.ENEMY_RANGE) {
      const lead = 0.35; // seconds of the player's travel to lead by
      const tx = player.x + Math.cos(player.heading) * player.speed * lead;
      const ty = player.y + Math.sin(player.heading) * player.speed * lead;
      const aim = Math.atan2(ty - e.y, tx - e.x);
      fireEnemyCannon(e, aim);
      e.flash = 0.18;
      e.fireTimer = CFG.ENEMY_FIRE_MIN + Math.random() * (CFG.ENEMY_FIRE_MAX - CFG.ENEMY_FIRE_MIN);
    }
    if (e.flash > 0) e.flash -= dt;
    e.wake.push({ x: e.x, y: e.y });
    if (e.wake.length > 22) e.wake.shift();
  }
  // Ships that finished sinking are gone.
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].sinking > 2.2) enemies.splice(i, 1);
  }
}

// A hit on a raider: lose a hull point, start sinking at zero.
export function damageEnemy(e, amount) {
  if (e.sinking > 0) return false;
  e.hp -= amount;
  if (e.hp <= 0) {
    e.sinking = 0.001;
    return true;
  }
  return false;
}
