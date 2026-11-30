// Saltwind Corsairs — staged scenes for the screenshots (?shot=).
// Each shot name arranges the same seeded sea into one honest moment of
// play: open sail, the crew panel, a raider on the horizon, a cannon arc.
// The game code underneath is the real game, not a mock-up.
import { CFG } from './config.js';
import { createEnemy } from './enemy.js';

// Arrange `state` for the named shot. Called once, before the first frame.
export function stageShot(state, name) {
  const { player, sea, world } = state;
  // A fair beam wind for every shot, so the sails always look full.
  sea.windFrom = Math.PI * 0.75;
  sea.windStrength = 0.8;
  player.heading = -Math.PI / 2;
  player.sail = 1;
  player.speed = 120;

  if (name === 'sail') {
    // Open sea under full sail, an island and a port on the chart.
    player.x = 1500;
    player.y = 1400;
    player.heading = -Math.PI * 0.35;
  } else if (name === 'crew') {
    player.x = 1500;
    player.y = 1400;
    player.heading = -Math.PI * 0.35;
    // A hold worth showing: rum, spice and silk aboard, crew aboard.
    state.cargo = { rum: 12, spice: 6, silk: 3 };
    state.crew = 18;
    state.gold = 342;
    state.showCrew = true;
  } else if (name === 'enemy') {
    // A black-sailed raider closing on the horizon ahead of the player,
    // placed well inside the frame so her name tag stays visible.
    player.x = 1500;
    player.y = 1500;
    player.heading = -Math.PI / 2;
    state.gold = 210;
    state.sunk = 1;
    const e = createEnemy(player.x + 180, player.y - 380, state.rng);
    e.heading = Math.PI / 2;
    e.speed = 100;
    state.enemies.push(e);
    // A second sail far off to the left, for depth.
    const e2 = createEnemy(player.x - 460, player.y - 480, state.rng);
    e2.heading = Math.PI / 2;
    e2.speed = 90;
    state.enemies.push(e2);
  } else if (name === 'cannon') {
    // Mid-broadside: a raider ahead and to starboard, the dotted arc
    // drawn on the water toward her, and a ball fired late enough that
    // it is still visibly flying along the arc when the screenshot is
    // taken (~0.75 s after the first frame), not already spent.
    player.x = 1500;
    player.y = 1500;
    player.heading = -Math.PI / 2;
    const e = createEnemy(player.x + 300, player.y - 300, state.rng);
    e.heading = Math.PI / 2;
    e.speed = 40;
    state.enemies.push(e);
    state.aiming = true;
    state._forceAim = true;
    state.aimAngle = Math.atan2(e.y - player.y, e.x - player.x);
    state._fireAt = 0.55;
    state._fireAngle = state.aimAngle;
    state.player.reload = 0;
  }
  // The score is always gold plus the bounty for sunk raiders.
  state.score = state.gold + 60 * state.sunk;
  // Rebuild the wake so the staged ship is not sitting on a blank sea.
  player.wake = [];
  for (let i = 20; i >= 0; i--) {
    player.wake.push({
      x: player.x - Math.cos(player.heading) * i * 14,
      y: player.y - Math.sin(player.heading) * i * 14,
    });
  }
}

// The four shots the entry hands in, in cover order.
export const SHOTS = ['sail', 'crew', 'enemy', 'cannon'];
