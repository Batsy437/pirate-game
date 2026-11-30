// Saltwind Corsairs — HUD, crew & cargo panel, port trade and end screens.
// All interface is drawn on the same canvas as the sea, in plain canvas
// text and panels, so the whole game stays one offline page.
import { CFG, GOODS, PALETTE } from './config.js';
import { priceAt } from './world.js';
import { knots, pointOfSailName } from './ship.js';
import { drawWindRose } from './render.js';

const PANEL = { x: 340, y: 130, w: 600, h: 480 };
const PORT_PANEL = { x: 340, y: 110, w: 600, h: 520 };

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function button(ctx, x, y, w, h, label, enabled = true) {
  ctx.fillStyle = enabled ? '#8a6a45' : 'rgba(90, 90, 90, 0.6)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = enabled ? PALETTE.text : PALETTE.textDim;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 5);
  return { x, y, w, h };
}

function hitButton(btn, mx, my) {
  return mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;
}

// The top bar: hull, gold, crew, cargo, score and the wind rose.
export function drawHUD(ctx, state) {
  const { player, gold, crew, cargo, score, sunk, sea } = state;
  ctx.fillStyle = 'rgba(16, 34, 44, 0.85)';
  ctx.fillRect(0, 0, 1280, 54);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 54);
  ctx.lineTo(1280, 54);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('⚓ SALTWIND CORSAIRS', 16, 34);

  // Hull bar.
  ctx.fillStyle = '#3a2a26';
  ctx.fillRect(290, 18, 150, 18);
  const hullFrac = Math.max(0, player.hull / CFG.HULL_MAX);
  ctx.fillStyle = hullFrac > 0.5 ? '#7fb069' : hullFrac > 0.25 ? '#e0a030' : '#e0523d';
  ctx.fillRect(290, 18, 150 * hullFrac, 18);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(290, 18, 150, 18);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Hull ${Math.ceil(player.hull)}`, 294, 31);

  const cargoUsed = cargoTotal(cargo);
  const line = (x, label) => {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(label, x, 33);
  };
  line(450, `🪙 ${gold} gold`);
  line(580, `👥 ${crew} crew`);
  line(700, `📦 ${cargoUsed}/${CFG.HOLD_CAPACITY} cargo`);
  line(860, `💀 ${sunk} sunk   ★ ${score}`);

  drawWindRose(ctx, 1180, 27, 20, sea);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${pointOfSailName(sea, player.heading)} · ${Math.round(knots(player))} kn · Sail ${Math.round(player.sail * 100)}%`,
    640,
    74,
  );
  ctx.textAlign = 'left';
}

export function cargoTotal(cargo) {
  return GOODS.reduce((sum, g) => sum + (cargo[g.id] || 0), 0);
}

export function cargoLoadFrac(cargo) {
  return Math.min(1, cargoTotal(cargo) / CFG.HOLD_CAPACITY);
}

// The crew & cargo panel (C key): who sails, what the hold carries,
// and what the weight costs the ship.
export function drawCrewPanel(ctx, state) {
  const { player, crew, cargo, gold, sea } = state;
  panel(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CREW & CARGO', PANEL.x + PANEL.w / 2, PANEL.y + 40);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('A full hold slows the ship — a full crew fires the guns faster.', PANEL.x + PANEL.w / 2, PANEL.y + 64);

  let y = PANEL.y + 100;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`Crew: ${crew} hands  (max ${CFG.CREW_MAX})`, PANEL.x + 30, y);
  y += 24;
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`Reload: ${Math.max(CFG.RELOAD_MIN, CFG.RELOAD_BASE - Math.max(0, crew - 4) * CFG.RELOAD_CREW_BONUS).toFixed(1)}s per volley · Wages are paid in rum and song.`, PANEL.x + 30, y);
  y += 34;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`Cargo hold: ${cargoTotal(cargo)} / ${CFG.HOLD_CAPACITY}  —  speed penalty ${Math.round(cargoLoadFrac(cargo) * CFG.CARGO_SLOW * 100)}%`, PANEL.x + 30, y);
  y += 36;
  for (const g of GOODS) {
    const n = cargo[g.id] || 0;
    ctx.fillStyle = g.color;
    ctx.beginPath();
    ctx.arc(PANEL.x + 42, y - 5, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`${g.name}: ${n} crates  (worth ~${g.base} gold each)`, PANEL.x + 60, y);
    y += 30;
  }
  y += 14;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Hull: ${Math.ceil(player.hull)} / ${CFG.HULL_MAX}    Gold: ${gold}    Sail: ${Math.round(player.sail * 100)}%`, PANEL.x + 30, y);
  y += 26;
  ctx.fillText(`Wind: ${Math.round(sea.windStrength * 12)} kn from ${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((sea.windFrom % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 4)) % 8)]} — ${pointOfSailName(sea, player.heading)}`, PANEL.x + 30, y);
  y += 44;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press C or click Close to return to the helm.', PANEL.x + PANEL.w / 2, y);
  y += 24;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Tip: sell where the price is high — Copper Cay loves rum, Gullhaven loves spice.', PANEL.x + PANEL.w / 2, y);
  return button(ctx, PANEL.x + PANEL.w / 2 - 60, PANEL.y + PANEL.h - 56, 120, 40, 'Close');
}

// The port panel: buy, sell, repair and hire while docked.
export function drawPortPanel(ctx, state) {
  const { cargo, gold, crew, player, port } = state;
  panel(ctx, PORT_PANEL.x, PORT_PANEL.y, PORT_PANEL.w, PORT_PANEL.h);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`⚓ ${port.name.toUpperCase()}`, PORT_PANEL.x + PORT_PANEL.w / 2, PORT_PANEL.y + 40);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Gold: ${gold}  ·  Crew: ${crew}  ·  Hold: ${cargoTotal(cargo)}/${CFG.HOLD_CAPACITY}`, PORT_PANEL.x + PORT_PANEL.w / 2, PORT_PANEL.y + 64);

  const btns = [];
  let y = PORT_PANEL.y + 96;
  ctx.textAlign = 'left';
  for (const g of GOODS) {
    const buy = priceAt(port, g);
    const sell = Math.max(1, Math.round(buy * (1 - CFG.TRADE_SPREAD)));
    const n = cargo[g.id] || 0;
    ctx.fillStyle = g.color;
    ctx.beginPath();
    ctx.arc(PORT_PANEL.x + 42, y - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`${g.name} — own ${n} · buy ${buy}g · sell ${sell}g`, PORT_PANEL.x + 60, y);
    btns.push({
      id: `buy:${g.id}`,
      btn: button(ctx, PORT_PANEL.x + 360, y - 18, 90, 30, `Buy 1`, gold >= buy && cargoTotal(cargo) < CFG.HOLD_CAPACITY),
    });
    btns.push({
      id: `sell:${g.id}`,
      btn: button(ctx, PORT_PANEL.x + 458, y - 18, 90, 30, `Sell 1`, n > 0),
    });
    y += 44;
  }
  y += 6;
  const repairCost = Math.ceil((CFG.HULL_MAX - player.hull) * CFG.REPAIR_COST_PER_HULL);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Hull ${Math.ceil(player.hull)}/${CFG.HULL_MAX} — full repair costs ${repairCost} gold`, PORT_PANEL.x + 30, y);
  btns.push({
    id: 'repair',
    btn: button(ctx, PORT_PANEL.x + 360, y - 18, 188, 30, 'Repair hull', player.hull < CFG.HULL_MAX && gold >= repairCost),
  });
  y += 44;
  ctx.fillText(`Hire a hand — ${CFG.HIRE_COST} gold each (max ${CFG.CREW_MAX})`, PORT_PANEL.x + 30, y);
  btns.push({
    id: 'hire',
    btn: button(ctx, PORT_PANEL.x + 360, y - 18, 188, 30, 'Hire crew', crew < CFG.CREW_MAX && gold >= CFG.HIRE_COST),
  });
  y += 52;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Retire rich at ${CFG.WIN_GOLD} gold to win the voyage.`, PORT_PANEL.x + 30, y);
  btns.push({
    id: 'retire',
    btn: button(ctx, PORT_PANEL.x + 360, y - 18, 188, 30, 'Retire rich', gold >= CFG.WIN_GOLD),
  });
  const close = button(ctx, PORT_PANEL.x + PORT_PANEL.w / 2 - 60, PORT_PANEL.y + PORT_PANEL.h - 52, 120, 38, 'Set sail');
  return { btns, close };
}

// Click handling for the panels. Returns an action string or null.
export function handlePanelClick(state, mx, my) {
  if (state.showCrew) {
    const close = drawCrewPanelButton(state);
    if (close && hitButton(close, mx, my)) return 'close-crew';
    return 'crew';
  }
  if (state.port) {
    const { btns, close } = state._portBtns || { btns: [], close: null };
    for (const b of btns) {
      if (hitButton(b.btn, mx, my)) return b.id;
    }
    if (close && hitButton(close, mx, my)) return 'leave-port';
  }
  return null;
}

// The crew panel's Close button, recomputed for click tests.
export function drawCrewPanelButton(state) {
  return { x: PANEL.x + PANEL.w / 2 - 60, y: PANEL.y + PANEL.h - 56, w: 120, h: 40 };
}

// Title and end screens, drawn over the sea.
export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8, 22, 30, 0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SALTWIND CORSAIRS', 640, 240);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A pirate voyage across a charted archipelago', 640, 284);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  const lines = [
    'A / D or ← → — steer the helm        W / S — raise or lower sail',
    'Move the mouse to aim the cannons — click or Space to fire',
    'C — crew & cargo panel        M — mute        P — pause',
    'Dock at a port to trade rum, spice and silk, repair your hull and hire crew.',
    'Sink raiders for gold. Retire rich at 1500 gold — or go down with your ship.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 360 + i * 32));
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Click anywhere or press Enter to set sail', 640, 580);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8, 22, 30, 0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  if (state.phase === 'won') {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('RETIRED RICH!', 640, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`You sailed home with ${state.gold} gold and ${state.sunk} raiders sunk.`, 640, 356);
    ctx.fillText('The taverns will sing of Captain Saltwind for years.', 640, 392);
  } else {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('THE SHIP IS LOST', 640, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Your hull gave out with ${state.gold} gold aboard and ${state.sunk} raiders sunk.`, 640, 356);
    ctx.fillText('The sea keeps what it takes.', 640, 392);
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Final score: ${state.score}   —   press R or click to sail again`, 640, 470);
  ctx.textAlign = 'left';
}

export function drawToast(ctx, msg) {
  if (!msg) return;
  // Measure with the font that will actually draw the text.
  ctx.font = 'bold 16px Georgia, serif';
  const w = ctx.measureText(msg).width + 36;
  ctx.fillStyle = 'rgba(16, 34, 44, 0.9)';
  ctx.fillRect(640 - w / 2, 690, w, 40);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(640 - w / 2, 690, w, 40);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText(msg, 640, 715);
  ctx.textAlign = 'left';
}
