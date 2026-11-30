// Saltwind Corsairs — everything the eye sees: sea, chart, ships, arc.
// The sea is drawn in layers: a deep gradient, chart lines, moving swell
// crests, then islands, ports, storms, ships and the dotted cannon arc.
import { CFG, PALETTE } from './config.js';
import { arcPoints } from './cannon.js';
import { compassLabel } from './sea.js';

function seaGradient(ctx, view) {
  const g = ctx.createLinearGradient(0, 0, view.w * 0.3, view.h);
  g.addColorStop(0, PALETTE.seaMid);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.h);
}

// Draw one ship from above: wake, hull, deck planks, sails and flag.
// `enemy` switches the black sails and red trim of a raider.
function drawShip(ctx, x, y, heading, sail, enemy, flash, sinking, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  const sink = sinking > 0 ? Math.min(1, sinking / 2) : 0;
  ctx.globalAlpha = 1 - sink * 0.7;
  if (sink > 0) ctx.translate(0, sink * 14);

  // Hull: a long pointed shape, dark sides and a warm deck.
  ctx.fillStyle = enemy ? '#2e2622' : PALETTE.hullDark;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(18, -15, -26, -13);
  ctx.quadraticCurveTo(-34, 0, -26, 13);
  ctx.quadraticCurveTo(18, 15, 34, 0);
  ctx.fill();
  ctx.fillStyle = enemy ? '#4a3430' : PALETTE.hull;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(16, -11, -22, -10);
  ctx.quadraticCurveTo(-28, 0, -22, 10);
  ctx.quadraticCurveTo(16, 11, 30, 0);
  ctx.fill();
  // Deck planks.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-22, i * 4);
    ctx.lineTo(26, i * 4);
    ctx.stroke();
  }
  // Stern castle and bow.
  ctx.fillStyle = enemy ? '#3a2a26' : PALETTE.deck;
  ctx.fillRect(-28, -9, 10, 18);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(30, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Sails: two billowing canvas sheets whose fullness follows the trim.
  const billow = 0.5 + sail * 0.5 + Math.sin(time * 2.2) * 0.04;
  const sailFill = enemy ? PALETTE.enemySail : PALETTE.sail;
  const sailEdge = enemy ? PALETTE.enemyTrim : PALETTE.sailShade;
  for (const mast of [-6, 12]) {
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(mast - 1, -2, 2, 4);
    const w = 15 * billow;
    ctx.fillStyle = sailFill;
    ctx.beginPath();
    ctx.moveTo(mast - 9, -w);
    ctx.quadraticCurveTo(mast, -w - 7, mast + 9, -w);
    ctx.lineTo(mast + 9, w);
    ctx.quadraticCurveTo(mast, w + 7, mast - 9, w);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = sailEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Sail seams.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mast - 9, 0);
    ctx.lineTo(mast + 9, 0);
    ctx.stroke();
  }
  // Flag on the stern mast.
  ctx.fillStyle = enemy ? PALETTE.enemyTrim : PALETTE.flag;
  ctx.beginPath();
  ctx.moveTo(-28, -14);
  ctx.lineTo(-40, -10);
  ctx.lineTo(-28, -6);
  ctx.closePath();
  ctx.fill();

  // Muzzle flash when the guns just fired.
  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 210, 90, ${Math.min(1, flash * 5)})`;
    ctx.beginPath();
    ctx.arc(34, 10, 14, 0, Math.PI * 2);
    ctx.arc(34, -10, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawIsland(ctx, isl, time) {
  // Sand ring and green heart, with a few palm dots.
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.arc(isl.x, isl.y, isl.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.palm;
  ctx.beginPath();
  ctx.arc(isl.x, isl.y, isl.r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  // Palm clusters, placed from the island's own seed.
  let s = isl.palmSeed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  ctx.fillStyle = '#2c5a38';
  for (let i = 0; i < isl.palms; i++) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * isl.r * 0.55;
    ctx.beginPath();
    ctx.arc(isl.x + Math.cos(a) * d, isl.y + Math.sin(a) * d, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shoreline foam, breathing with the swell.
  ctx.strokeStyle = `rgba(232, 246, 248, ${0.35 + 0.2 * Math.sin(time * 1.3 + isl.x)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(isl.x, isl.y, isl.r + 4, 0, Math.PI * 2);
  ctx.stroke();
  // Chart label.
  ctx.fillStyle = 'rgba(244, 239, 228, 0.85)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isl.name, isl.x, isl.y - isl.r - 10);
}

function drawStorm(ctx, storm, time) {
  ctx.save();
  ctx.globalAlpha = 0.75;
  const g = ctx.createRadialGradient(storm.x, storm.y, 20, storm.x, storm.y, storm.r);
  g.addColorStop(0, PALETTE.stormCore);
  g.addColorStop(1, 'rgba(92, 102, 112, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(storm.x, storm.y, storm.r, 0, Math.PI * 2);
  ctx.fill();
  // Spiral arms, slowly turning.
  ctx.strokeStyle = 'rgba(232, 246, 248, 0.35)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const a0 = time * 0.25 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.1) {
      const a = a0 + t * 2.2;
      const r = 30 + t * (storm.r - 50);
      const px = storm.x + Math.cos(a) * r;
      const py = storm.y + Math.sin(a) * r;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(244, 239, 228, 0.9)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('STORM', storm.x, storm.y - storm.r - 8);
}

export function drawWorld(ctx, state, view) {
  const { sea, world, player, enemies, balls, time } = state;
  seaGradient(ctx, view);

  ctx.save();
  ctx.translate(-view.camX, -view.camY);

  // Chart lines: a faint graticule over the whole sea.
  ctx.strokeStyle = PALETTE.chartLine;
  ctx.lineWidth = 1;
  for (let x = 0; x <= CFG.WORLD_W; x += 200) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CFG.WORLD_H);
    ctx.stroke();
  }
  for (let y = 0; y <= CFG.WORLD_H; y += 200) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CFG.WORLD_W, y);
    ctx.stroke();
  }
  // Compass rose at the chart's corner.
  drawRose(ctx, 240, 240, 90, time);

  // Swell crests: short bright strokes riding the three swell layers.
  ctx.strokeStyle = 'rgba(191, 232, 239, 0.34)';
  ctx.lineWidth = 2;
  const step = 100;
  const x0 = Math.max(0, Math.floor(view.camX / step) * step);
  const y0 = Math.max(0, Math.floor(view.camY / step) * step);
  for (let x = x0; x < view.camX + view.w + step; x += step) {
    for (let y = y0; y < view.camY + view.h + step; y += step) {
      const h = swellHeight(sea, x, y);
      if (h > 0.55) {
        const s = sea.swells[0];
        const dx = Math.cos(s.dir) * 16;
        const dy = Math.sin(s.dir) * 16;
        ctx.beginPath();
        ctx.moveTo(x - dx, y - dy);
        ctx.lineTo(x + dx, y + dy);
        ctx.stroke();
      }
    }
  }

  for (const isl of world.islands) drawIsland(ctx, isl, time);
  for (const rock of world.rocks) {
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(232,246,248,0.5)';
    ctx.beginPath();
    ctx.arc(rock.x - rock.r * 0.3, rock.y - rock.r * 0.3, rock.r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const port of world.ports) {
    // Wooden jetty and red roofs on the shore.
    ctx.fillStyle = PALETTE.portWood;
    ctx.fillRect(port.x - 26, port.y - 6, 52, 12);
    ctx.fillStyle = PALETTE.portRoof;
    ctx.fillRect(port.x - 20, port.y - 26, 16, 14);
    ctx.fillRect(port.x + 4, port.y - 26, 16, 14);
    // A hand-painted X marks the old wreck off Turtle Back — pure chart
    // decoration, and a landmark sailors steer by.
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2920, 2360);
    ctx.lineTo(2944, 2384);
    ctx.moveTo(2944, 2360);
    ctx.lineTo(2920, 2384);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 239, 228, 0.8)';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('old wreck', 2932, 2404);
    ctx.fillStyle = '#f4efe4';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(port.name, port.x, port.y - 34);
    ctx.font = '11px Georgia, serif';
    ctx.fillText('⚓ PORT — dock to trade', port.x, port.y + 30);
  }
  for (const s of world.storms) drawStorm(ctx, s, time);

  // Wakes: fading white trails behind every ship.
  for (const ship of [player, ...enemies]) {
    ctx.strokeStyle = 'rgba(232, 246, 248, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ship.wake.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  // Cannon balls and their splashes.
  for (const b of balls) {
    if (b.alive) {
      ctx.fillStyle = '#1c1c1c';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(b.x - 1.5, b.y - 1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = `rgba(232, 246, 248, ${Math.max(0, 0.8 - b.splash)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 6 + b.splash * 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // The dotted cannon arc the player aims with.
  if (state.aiming && state.phase === 'play') {
    const pts = arcPoints(player.x, player.y, state.aimAngle);
    ctx.fillStyle = 'rgba(242, 193, 78, 0.95)';
    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, i === pts.length - 1 ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
    const last = pts[pts.length - 1];
    if (last) {
      ctx.strokeStyle = 'rgba(242, 193, 78, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(last.x, last.y, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Enemy raiders, with a name tag and hull pips.
  for (const e of enemies) {
    drawShip(ctx, e.x, e.y, e.heading, 0.8, true, e.flash, e.sinking, time);
    if (e.sinking <= 0) {
      ctx.fillStyle = 'rgba(20, 20, 20, 0.75)';
      ctx.fillRect(e.x - 34, e.y - 52, 68, 16);
      ctx.fillStyle = '#f4efe4';
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${e.name}  ${'●'.repeat(e.hp)}${'○'.repeat(CFG.ENEMY_HP - e.hp)}`, e.x, e.y - 40);
    }
  }

  // The player's ship, flashing red while it takes a hit.
  if (player.bumped > 0 && Math.floor(time * 12) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawShip(ctx, player.x, player.y, player.heading, player.sail, false, player.flash, 0, time);
    ctx.restore();
  } else {
    drawShip(ctx, player.x, player.y, player.heading, player.sail, false, player.flash, 0, time);
  }

  ctx.restore();
}

function swellHeight(sea, x, y) {
  let h = 0;
  for (const s of sea.swells) {
    const along = x * Math.cos(s.dir) + y * Math.sin(s.dir);
    h += s.amp * Math.sin((along / s.len) * Math.PI * 2 + sea.time * s.speed);
  }
  return h;
}

function drawRose(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(232, 246, 248, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(244, 239, 228, 0.8)';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r - 8);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(10, 12);
  ctx.lineTo(0, 4);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Wind compass for the HUD: an arrow showing where the wind blows TO.
export function drawWindRose(ctx, cx, cy, r, sea) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(16, 34, 44, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  const to = sea.windFrom + Math.PI;
  ctx.rotate(to);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(r - 6, 0);
  ctx.lineTo(-r + 8, -8);
  ctx.lineTo(-r + 8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Wind ${compassLabel(sea.windFrom)} ${Math.round(sea.windStrength * 12)} kn`, cx, cy + r + 15);
}
