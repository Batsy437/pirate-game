// Saltwind Corsairs — boot and the main loop.
// One state object holds the whole voyage: sea, world, ships, gold and
// the interface. The loop steps physics, draws the chart and keeps the
// camera on the player's ship.
import { CFG, GOODS } from './config.js';
import { makeRng, seedFromString } from './rng.js';
import { createSea, updateSea, windVector } from './sea.js';
import { createPlayerShip, updatePlayerShip, reloadTime } from './ship.js';
import { createEnemy, spawnPoint, updateEnemies, damageEnemy } from './enemy.js';
import { createBalls, fireBall, updateBalls } from './cannon.js';
import { createWorld, updateWorld, nearestPort, collideWorld, inStorm, priceAt } from './world.js';
import { drawWorld } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  drawHUD,
  drawCrewPanel,
  drawPortPanel,
  drawTitle,
  drawEnd,
  drawToast,
  handlePanelClick,
  cargoTotal,
  cargoLoadFrac,
} from './ui.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedText = params.get('seed') || String(Date.now() % 2147483647);
const seed = seedFromString(seedText);
const shotName = params.get('shot') || '';

const input = createInput(canvas);
const audio = createAudio();

let state;

function newGame() {
  const rng = makeRng(seed);
  const sea = createSea(rng);
  const world = createWorld(rng);
  const player = createPlayerShip(1500, 1500);
  // Start on a beam reach, not in irons: a new captain should feel the
  // ship gather way at once instead of bobbing into the wind.
  player.heading = sea.windFrom + Math.PI / 2;
  const s = {
    rng,
    sea,
    world,
    player,
    enemies: [],
    balls: createBalls(),
    gold: CFG.GOLD_START,
    crew: CFG.CREW_START,
    cargo: { rum: 0, spice: 0, silk: 0 },
    score: CFG.GOLD_START,
    sunk: 0,
    time: 0,
    phase: shotName ? 'play' : 'title',
    paused: false,
    showCrew: false,
    port: null,
    _portBtns: null,
    _forceAim: false,
    _fireAt: undefined, // staged cannon shot: fire once the clock reaches this
    _fireAngle: 0,
    aiming: false,
    aimAngle: -Math.PI / 2,
    mouseX: 640,
    mouseY: 300,
    toast: '',
    toastUntil: 0,
    spawnTimer: 14,
    bumpCooldown: 0,
    view: { camX: 0, camY: 0, w: CFG.VIEW_W, h: CFG.VIEW_H },
    frames: 0,
  };
  if (shotName) stageShot(s, shotName);
  return s;
}

state = newGame();

function say(msg, seconds = 3) {
  state.toast = msg;
  state.toastUntil = state.time + seconds;
}

function firePlayerCannon() {
  const p = state.player;
  if (p.reload > 0 || state.phase !== 'play') return;
  const ang = state.aimAngle;
  // A ball from each broadside, both along the aim line.
  const px = Math.cos(ang);
  const py = Math.sin(ang);
  fireBall(state.balls, p.x + px * 30, p.y + py * 30, ang, 'player');
  p.reload = reloadTime(state.crew);
  p.flash = 0.18;
  audio.ensure();
  audio.cannon();
}

function fireEnemyCannon(enemy, angle) {
  fireBall(state.balls, enemy.x + Math.cos(angle) * 30, enemy.y + Math.sin(angle) * 30, angle, 'enemy');
  audio.enemyCannon();
}

// What a ball hits: enemy ships, the player, islands and rocks.
function ballHit(ball) {
  if (ball.from === 'player') {
    for (const e of state.enemies) {
      if (e.sinking > 0) continue;
      // The hit circle covers the ship's hull, not just her centre.
      if (Math.hypot(ball.x - e.x, ball.y - e.y) < 36) {
        const sunk = damageEnemy(e, 1);
        audio.hit();
        if (sunk) {
          const prize = state.rng.int(CFG.ENEMY_GOLD_MIN, CFG.ENEMY_GOLD_MAX);
          state.gold += prize;
          state.sunk += 1;
          state.score = state.gold + 60 * state.sunk;
          say(`Sunk the ${e.name}! +${prize} gold`);
          audio.sink();
        } else {
          say(`Hit the ${e.name}! Hull ${e.hp}/${CFG.ENEMY_HP}`);
        }
        return true;
      }
    }
  } else if (ball.from === 'enemy') {
    const p = state.player;
    if (Math.hypot(ball.x - p.x, ball.y - p.y) < 36) {
      hurtPlayer(12, 'Cannon fire!');
      return true;
    }
  }
  // Islands and rocks stop a ball with a splash.
  for (const isl of state.world.islands) {
    if (Math.hypot(ball.x - isl.x, ball.y - isl.y) < isl.r * 0.82) return true;
  }
  for (const rock of state.world.rocks) {
    if (Math.hypot(ball.x - rock.x, ball.y - rock.y) < rock.r) return true;
  }
  return false;
}

function hurtPlayer(amount, why) {
  const p = state.player;
  p.hull -= amount;
  p.bumped = 0.5;
  audio.hit();
  if (p.hull <= 0) {
    p.hull = 0;
    state.phase = 'lost';
    audio.lose();
  } else if (why) {
    say(`${why} Hull ${Math.ceil(p.hull)}`);
  }
}

function applyPortAction(action) {
  const { port } = state;
  if (!port) return;
  if (action === 'leave-port') {
    state.port = null;
    say('Weigh anchor — fair winds!');
    return;
  }
  if (action === 'repair') {
    const cost = Math.ceil((CFG.HULL_MAX - state.player.hull) * CFG.REPAIR_COST_PER_HULL);
    if (state.gold >= cost && state.player.hull < CFG.HULL_MAX) {
      state.gold -= cost;
      state.player.hull = CFG.HULL_MAX;
      say(`Hull repaired for ${cost} gold`);
      audio.dock();
    }
    return;
  }
  if (action === 'hire') {
    if (state.gold >= CFG.HIRE_COST && state.crew < CFG.CREW_MAX) {
      state.gold -= CFG.HIRE_COST;
      state.crew += 1;
      say('A new hand joins the crew!');
      audio.coin();
    }
    return;
  }
  if (action === 'retire') {
    if (state.gold >= CFG.WIN_GOLD) {
      state.phase = 'won';
      state.port = null;
      audio.win();
    }
    return;
  }
  const [verb, goodId] = action.split(':');
  const good = GOODS.find((g) => g.id === goodId);
  if (!good) return;
  const buy = priceAt(port, good);
  const sell = Math.max(1, Math.round(buy * (1 - CFG.TRADE_SPREAD)));
  if (verb === 'buy' && state.gold >= buy && cargoTotal(state.cargo) < CFG.HOLD_CAPACITY) {
    state.gold -= buy;
    state.cargo[good.id] = (state.cargo[good.id] || 0) + 1;
    state.score = state.gold + 60 * state.sunk;
    audio.coin();
    say(`Bought 1 ${good.name} for ${buy} gold`);
  } else if (verb === 'sell' && (state.cargo[good.id] || 0) > 0) {
    state.gold += sell;
    state.cargo[good.id] -= 1;
    state.score = state.gold + 60 * state.sunk;
    audio.coin();
    say(`Sold 1 ${good.name} for ${sell} gold`);
  }
}

function step(dt) {
  const s = state;
  s.time += dt;
  if (s.bumpCooldown > 0) s.bumpCooldown -= dt;

  if (s.phase === 'play' && !s.paused && !s.port) {
    updateSea(s.sea, dt);
    updateWorld(s.world, s.sea, dt);
    updatePlayerShip(s.player, s.sea, input.held(), cargoLoadFrac(s.cargo), dt);

    // Collisions with the chart: islands and rocks bite the hull.
    const hit = collideWorld(s.world, s.player, 26);
    if (hit && s.bumpCooldown <= 0) {
      s.bumpCooldown = 1.2;
      s.player.speed *= 0.4;
      audio.thud();
      hurtPlayer(hit === 'rock' ? CFG.ROCK_DAMAGE : CFG.ISLAND_DAMAGE, hit === 'rock' ? 'Struck a rock!' : 'Ran aground!');
    }
    // Storms chew the hull while the ship is inside one.
    const storm = inStorm(s.world, s.player.x, s.player.y);
    if (storm) {
      if (!s.inStorm) say('Storm! Hold on — the sea is tearing at the hull!');
      s.inStorm = true;
      s.player.hull -= CFG.STORM_DAMAGE * dt;
      s.player.bumped = Math.max(s.player.bumped, 0.2);
      if (s.player.hull <= 0) {
        s.player.hull = 0;
        s.phase = 'lost';
        audio.lose();
      }
    } else {
      s.inStorm = false;
    }

    // Raiders keep coming while the voyage lasts.
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0 && s.enemies.length < CFG.ENEMY_MAX) {
      const at = spawnPoint(s.player, s.rng);
      s.enemies.push(createEnemy(at.x, at.y, s.rng));
      s.spawnTimer = 22 + s.rng.range(0, 10);
      say('A black sail on the horizon!');
    }
    updateEnemies(s.enemies, s.player, fireEnemyCannon, dt);
    const splashed = updateBalls(s.balls, ballHit, dt);
    if (splashed.length > 0) audio.splash();

    // A staged cannon shot fires once, late, so the ball is mid-flight
    // in the screenshot instead of already spent on the raider.
    if (s._fireAt !== undefined && s.time >= s._fireAt) {
      const ang = s._fireAngle;
      fireBall(s.balls, s.player.x + Math.cos(ang) * 30, s.player.y + Math.sin(ang) * 30, ang, 'player');
      s.player.reload = reloadTime(s.crew);
      s.player.flash = 0.18;
      s._fireAt = undefined;
    }

    // Aim follows the mouse, but only once the player has moved it:
    // a staged scene keeps the aim its staging gave it.
    if (input.mouse.seen) {
      s.mouseX = input.mouse.x;
      s.mouseY = input.mouse.y;
      const sx = s.player.x - s.view.camX;
      const sy = s.player.y - s.view.camY;
      s.aimAngle = Math.atan2(s.mouseY - sy, s.mouseX - sx);
    }
    s.aiming = (input.mouse.seen || !!s._forceAim) && !s.showCrew;
    if ((input.consumeClick() || input.keys.Space) && !s.showCrew) {
      // Clicks on the HUD's top bar never fire the guns.
      if (s.mouseY > 60 || input.keys.Space) firePlayerCannon();
    }

    // Docking: drift close to a port and its trade panel opens.
    const port = nearestPort(s.world, s.player.x, s.player.y);
    if (port && !s.port) {
      s.port = port;
      say(`Docked at ${port.name} — trade, repair, hire crew`);
      audio.dock();
    }
    audio.setWind(s.sea.windStrength);
  }

  // Camera follows the ship, clamped to the chart.
  const v = s.view;
  v.camX = Math.max(0, Math.min(CFG.WORLD_W - v.w, s.player.x - v.w / 2));
  v.camY = Math.max(0, Math.min(CFG.WORLD_H - v.h, s.player.y - v.h / 2));
}

function handleKeys() {
  if (input.pressed('KeyM')) {
    const muted = audio.toggleMute();
    say(muted ? 'Sound off' : 'Sound on');
  }
  if (input.pressed('KeyP') && state.phase === 'play') {
    state.paused = !state.paused;
    say(state.paused ? 'Becalmed — paused' : 'Under way again');
  }
  if (input.pressed('KeyC') && state.phase === 'play' && !state.port) {
    state.showCrew = !state.showCrew;
  }
  if (input.pressed('Enter') && state.phase === 'title') {
    state.phase = 'play';
    audio.ensure();
    say('Fair winds, Captain!');
  }
  if (input.pressed('KeyR') && (state.phase === 'won' || state.phase === 'lost')) {
    state = newGame();
    state.phase = 'play';
    window.__game = state;
  }
  if (input.mouse.clicked && state.phase === 'title') {
    input.mouse.clicked = false;
    state.phase = 'play';
    audio.ensure();
    say('Fair winds, Captain!');
  }
  if (input.mouse.clicked && (state.phase === 'won' || state.phase === 'lost')) {
    input.mouse.clicked = false;
    state = newGame();
    state.phase = 'play';
    window.__game = state;
  }
}

function handleClicks() {
  if (!input.mouse.clicked) return;
  if (state.phase !== 'play') return;
  // With no panel open the click belongs to the cannons, not the UI:
  // leave it for the firing code in step() instead of eating it here.
  if (!state.showCrew && !state.port) return;
  const mx = input.mouse.x;
  const my = input.mouse.y;
  input.mouse.clicked = false;
  if (state.showCrew) {
    if (handlePanelClick(state, mx, my) === 'close-crew') state.showCrew = false;
    return;
  }
  if (state.port) {
    const action = handlePanelClick(state, mx, my);
    if (action) applyPortAction(action);
  }
}

function render() {
  const s = state;
  ctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  drawWorld(ctx, s, s.view);
  drawHUD(ctx, s);
  if (s.showCrew) drawCrewPanel(ctx, s);
  if (s.port) {
    s._portBtns = drawPortPanel(ctx, s);
  }
  if (s.phase === 'title') drawTitle(ctx, s);
  if (s.phase === 'won' || s.phase === 'lost') drawEnd(ctx, s);
  if (s.paused && s.phase === 'play') {
    ctx.fillStyle = 'rgba(8, 22, 30, 0.5)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = '#f4efe4';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BECALMED — PAUSED', 640, 400);
    ctx.textAlign = 'left';
  }
  if (s.time < s.toastUntil) drawToast(ctx, s.toast);
}

let last = performance.now();
let readyAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  handleClicks();
  step(dt);
  render();
  state.frames += 1;
  // The screenshot driver waits for this flag: the scene is fully drawn.
  if (!window.__shotReady && state.frames > 3) {
    window.__shotReady = true;
    readyAt = performance.now();
  }
  requestAnimationFrame(frame);
}

// Exposed for the headless test driver: live state and a few actions.
window.__game = state;
window.__actions = {
  get state() {
    return state;
  },
  fire() {
    firePlayerCannon();
  },
  openCrew() {
    state.showCrew = true;
  },
  closeCrew() {
    state.showCrew = false;
  },
  dock() {
    const p = nearestPort(state.world, state.player.x, state.player.y);
    if (p) {
      state.port = p;
      return p.name;
    }
    return null;
  },
  portAction(action) {
    applyPortAction(action);
  },
  newGame() {
    state = newGame();
    state.phase = 'play';
    window.__game = state;
  },
};

requestAnimationFrame(frame);
