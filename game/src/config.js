// Saltwind Corsairs — tuning constants and palette.
// Everything the game balances on lives here, so a single number change
// retunes the whole voyage: ship speed, cannon range, prices, storms.
export const CFG = {
  // World: one charted archipelago, in world pixels.
  WORLD_W: 4200,
  WORLD_H: 3000,
  VIEW_W: 1280,
  VIEW_H: 800,

  // Sailing: knots are cosmetic; speed is px per second at full sail.
  SHIP_MAX_SPEED: 190,
  SHIP_ACCEL: 70,
  SHIP_TURN: 1.55, // radians per second at full speed
  SAIL_STEP: 0.25, // how much W/S moves the sail trim per press
  CARGO_SLOW: 0.30, // full hold costs this fraction of top speed
  CREW_MAX: 30,
  CREW_START: 12,
  HOLD_CAPACITY: 40,

  // Wind: strength 0..1, direction is where the wind blows FROM.
  WIND_MIN: 0.35,
  WIND_MAX: 1.0,
  WIND_SHIFT_RATE: 0.02, // radians per second of slow drift

  // Cannons: balls fly straight across the water with drag. Fast enough
  // that a raider crossing the line of fire can still be hit.
  BALL_SPEED: 720,
  BALL_RANGE: 480,
  BALL_DRAG: 0.45,
  BALL_DAMAGE: 1,
  RELOAD_BASE: 2.6, // seconds between volleys at minimum crew
  RELOAD_CREW_BONUS: 0.045, // seconds shaved per extra crew hand
  RELOAD_MIN: 1.1,
  ARC_DOTS: 16,

  // Enemies: black-sailed raiders that hunt the player.
  ENEMY_MAX: 3,
  ENEMY_SPEED: 150,
  ENEMY_HP: 3,
  ENEMY_RANGE: 520,
  ENEMY_FIRE_MIN: 2.8,
  ENEMY_FIRE_MAX: 4.6,
  ENEMY_SPAWN_DIST: 950,
  ENEMY_GOLD_MIN: 40,
  ENEMY_GOLD_MAX: 85,

  // Hull, storms and rocks.
  HULL_MAX: 100,
  ROCK_DAMAGE: 9,
  ISLAND_DAMAGE: 6,
  STORM_DAMAGE: 3.5, // hull per second inside a storm cell
  STORM_RADIUS: 190,
  STORM_SPEED: 26,

  // Economy: start poor, retire rich.
  GOLD_START: 120,
  WIN_GOLD: 1500,
  REPAIR_COST_PER_HULL: 0.5, // gold per hull point
  HIRE_COST: 8, // gold per crew hand
  TRADE_SPREAD: 0.12, // sell price is buy price minus this fraction

  // Ports: where the chart lets you dock.
  DOCK_DIST: 230,

  // Raider courage: a nearly-sunk raider turns and runs for open water.
  // It only bolts at very close quarters, so a captain who closed the
  // distance can still finish the fight.
  ENEMY_FLEE_HP: 1,
  ENEMY_FLEE_DIST: 190,
};

// The three goods that move between ports. Each port pays a different
// multiple of the base price, so the profit is in the sailing.
export const GOODS = [
  { id: 'rum', name: 'Rum', base: 12, color: '#d98a2b' },
  { id: 'spice', name: 'Spice', base: 30, color: '#c94f3d' },
  { id: 'silk', name: 'Silk', base: 55, color: '#7fb3d5' },
];

// Palette: deep teal sea, parchment chart, warm wood and canvas sails.
export const PALETTE = {
  seaDeep: '#0b3d4f',
  seaMid: '#14607a',
  seaShallow: '#2a8a9e',
  waveCrest: '#bfe8ef',
  foam: '#e8f6f8',
  chartLine: 'rgba(232, 246, 248, 0.16)',
  sand: '#d9c08a',
  palm: '#3f7a4e',
  rock: '#5d5a55',
  portWood: '#8a6a45',
  portRoof: '#b5542f',
  hull: '#6e4526',
  hullDark: '#4a2d17',
  deck: '#c9a06a',
  sail: '#f2ead8',
  sailShade: '#d8cbb0',
  enemySail: '#3a2e2e',
  enemyTrim: '#a33327',
  flag: '#20242c',
  gold: '#f2c14e',
  danger: '#e0523d',
  storm: '#5c6670',
  stormCore: '#3d444d',
  text: '#f4efe4',
  textDim: '#b9c4c4',
  panel: 'rgba(16, 34, 44, 0.92)',
  panelEdge: '#c9a06a',
};
