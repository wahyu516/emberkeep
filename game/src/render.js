// Emberkeep — everything the eye sees. One canvas, one camera that
// follows the keeper, a day-night light pass, and a HUD drawn in the
// same warm, hand-painted style as the island itself.

import { CFG } from './config.js';

const C = CFG.colors;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24, 18, 10, 0.72)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 214, 150, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x + 2, y + 2, Math.max(4, (w - 4) * Math.min(1, frac)), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  if (label) {
    ctx.fillStyle = '#fdf3d8';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  }
}

// How dark the world is right now, and what colour the dark is.
export function lightFor(phase, tInDay) {
  if (phase === 'title' || phase === 'morning') return { alpha: 0.05, color: '255, 190, 120' };
  if (phase === 'day') return { alpha: 0.0, color: '0, 0, 0' };
  if (phase === 'dusk') {
    const k = (tInDay - CFG.phases.dusk[0]) / (CFG.phases.dusk[1] - CFG.phases.dusk[0]);
    return { alpha: 0.10 + 0.22 * k, color: '255, 110, 40' };
  }
  const k = (tInDay - CFG.phases.night[0]) / (CFG.phases.night[1] - CFG.phases.night[0]);
  return { alpha: 0.30 + 0.26 * Math.min(1, k * 2), color: '12, 24, 68' };
}

function phaseName(phase) {
  return { morning: 'Morning', day: 'Day', dusk: 'Dusk', night: 'Night' }[phase];
}

// ---- world ----

function drawGround(ctx, world, cam, t) {
  const { viewW, viewH } = CFG;
  // Water all around the island.
  ctx.fillStyle = C.waterDeep;
  ctx.fillRect(cam.x, cam.y, viewW, viewH);
  const cx = CFG.worldW / 2;
  const cy = CFG.worldH / 2;
  // Shallow ring, then sand, then grass.
  ctx.fillStyle = C.waterShallow;
  ctx.beginPath();
  ctx.ellipse(cx, cy, CFG.worldW / 2 - 30, CFG.worldH / 2 - 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.sand;
  ctx.beginPath();
  ctx.ellipse(cx, cy, CFG.worldW / 2 - 88, CFG.worldH / 2 - 88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.grassA;
  ctx.beginPath();
  ctx.ellipse(cx, cy, CFG.worldW / 2 - 130, CFG.worldH / 2 - 130, 0, 0, Math.PI * 2);
  ctx.fill();
  // Grass patches for texture.
  ctx.fillStyle = C.grassB;
  for (let i = 0; i < 46; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = (i * 137.5) % 1;
    const x = cx + Math.cos(a) * r * (CFG.worldW / 2 - 220);
    const y = cy + Math.sin(a) * r * (CFG.worldH / 2 - 220);
    ctx.beginPath();
    ctx.ellipse(x, y, 90 + (i % 5) * 22, 55 + (i % 3) * 18, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pond.
  const pond = world.pond;
  ctx.fillStyle = C.pondDeep;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.pond;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx - 16, pond.ry - 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx - 60, pond.ry - 42, 0, 0.4 + Math.sin(t * 0.6) * 0.1, 2.6 + Math.sin(t * 0.6) * 0.1);
  ctx.stroke();

  // Grass tufts and flowers.
  ctx.strokeStyle = '#4a7a38';
  ctx.lineWidth = 2;
  for (const g of world.grass) {
    if (g.x < cam.x - 20 || g.x > cam.x + viewW + 20 || g.y < cam.y - 20 || g.y > cam.y + viewH + 20) continue;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + g.lean * 8, g.y - g.len);
    ctx.moveTo(g.x + 4, g.y);
    ctx.lineTo(g.x + 4 + g.lean * 8, g.y - g.len * 0.8);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    if (f.x < cam.x - 20 || f.x > cam.x + viewW + 20 || f.y < cam.y - 20 || f.y > cam.y + viewH + 20) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs and mushrooms.
  for (const pr of world.props) {
    if (pr.kind === 'log') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.rot);
      ctx.fillStyle = '#7a5a34';
      roundRect(ctx, -26, -7, 52, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#a97e4e';
      ctx.beginPath();
      ctx.arc(26, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(pr.x - 2, pr.y - 6, 4, 10);
      ctx.fillStyle = '#c9404d';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y - 6, 8, Math.PI, 0);
      ctx.fill();
    }
  }
}

function drawNode(ctx, n, t) {
  if (n.kind === 'pine') {
    const s = n.size;
    const sway = Math.sin(t * 0.9 + n.sway) * 2;
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(n.x - 4 * s, n.y - 6, 8 * s, 16);
    ctx.fillStyle = C.pineDark;
    ctx.beginPath();
    ctx.moveTo(n.x - 30 * s + sway, n.y - 8);
    ctx.lineTo(n.x + sway * 0.5, n.y - 62 * s);
    ctx.lineTo(n.x + 30 * s + sway, n.y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.pine;
    ctx.beginPath();
    ctx.moveTo(n.x - 24 * s + sway, n.y - 34);
    ctx.lineTo(n.x + sway * 0.5, n.y - 82 * s);
    ctx.lineTo(n.x + 24 * s + sway, n.y - 34);
    ctx.closePath();
    ctx.fill();
    if (n.amount <= 0) {
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(n.x - 6 * s, n.y - 14, 12 * s, 14);
    }
  } else if (n.kind === 'oak') {
    const s = n.size;
    ctx.fillStyle = C.oakTrunk;
    ctx.fillRect(n.x - 5 * s, n.y - 22, 10 * s, 30);
    ctx.fillStyle = C.oak;
    ctx.beginPath();
    ctx.arc(n.x - 16 * s, n.y - 30, 20 * s, 0, Math.PI * 2);
    ctx.arc(n.x + 16 * s, n.y - 30, 20 * s, 0, Math.PI * 2);
    ctx.arc(n.x, n.y - 48 * s, 24 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#57a047';
    ctx.beginPath();
    ctx.arc(n.x, n.y - 52 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'rock') {
    const s = n.size;
    ctx.fillStyle = C.rockDark;
    ctx.beginPath();
    ctx.moveTo(n.x - 26 * s, n.y + 8);
    ctx.lineTo(n.x - 18 * s, n.y - 22 * s);
    ctx.lineTo(n.x + 6 * s, n.y - 28 * s);
    ctx.lineTo(n.x + 26 * s, n.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.rock;
    ctx.beginPath();
    ctx.moveTo(n.x - 18 * s, n.y + 8);
    ctx.lineTo(n.x - 12 * s, n.y - 16 * s);
    ctx.lineTo(n.x + 8 * s, n.y - 20 * s);
    ctx.lineTo(n.x + 18 * s, n.y + 8);
    ctx.closePath();
    ctx.fill();
  } else if (n.kind === 'bush') {
    const s = n.size;
    ctx.fillStyle = C.bush;
    ctx.beginPath();
    ctx.arc(n.x - 12 * s, n.y - 6, 14 * s, 0, Math.PI * 2);
    ctx.arc(n.x + 12 * s, n.y - 6, 14 * s, 0, Math.PI * 2);
    ctx.arc(n.x, n.y - 16 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    // Berries show how much is left to pick.
    ctx.fillStyle = C.berry;
    for (let i = 0; i < n.amount; i++) {
      const a = (i / Math.max(1, n.max)) * Math.PI * 2 + 0.6;
      ctx.beginPath();
      ctx.arc(n.x + Math.cos(a) * 13 * s, n.y - 10 * s + Math.sin(a) * 8 * s, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Gather progress ring above the node being worked.
  if (n.gathering) {
    const p = n.gathering;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(n.x, n.y - 58, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd76b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(n.x, n.y - 58, 14, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
  }
}

function drawFire(ctx, f, t) {
  const flick = Math.sin(t * 9 + f.t * 7) * 0.5 + Math.sin(t * 23 + f.t * 3) * 0.5;
  // Warm glow on the ground.
  const g = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, CFG.campfireLight);
  g.addColorStop(0, 'rgba(255, 170, 60, 0.30)');
  g.addColorStop(0.5, 'rgba(255, 140, 40, 0.12)');
  g.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(f.x, f.y, CFG.campfireLight, 0, Math.PI * 2);
  ctx.fill();
  // Stone ring.
  ctx.fillStyle = '#7d7d84';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * 22, f.y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(f.x - 14, f.y + 6);
  ctx.lineTo(f.x + 14, f.y - 4);
  ctx.moveTo(f.x + 14, f.y + 6);
  ctx.lineTo(f.x - 14, f.y - 4);
  ctx.stroke();
  // Flame.
  const h = 34 + flick * 5;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(f.x - 12, f.y - 2);
  ctx.quadraticCurveTo(f.x - 10, f.y - h, f.x, f.y - h - 8 - flick * 3);
  ctx.quadraticCurveTo(f.x + 10, f.y - h, f.x + 12, f.y - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76b';
  ctx.beginPath();
  ctx.moveTo(f.x - 6, f.y - 2);
  ctx.quadraticCurveTo(f.x - 5, f.y - h * 0.55, f.x, f.y - h * 0.7);
  ctx.quadraticCurveTo(f.x + 5, f.y - h * 0.55, f.x + 6, f.y - 2);
  ctx.closePath();
  ctx.fill();
}

function drawShelter(ctx, s) {
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.moveTo(s.x - 46, s.y + 16);
  ctx.lineTo(s.x, s.y - 44);
  ctx.lineTo(s.x + 46, s.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a8845a';
  ctx.beginPath();
  ctx.moveTo(s.x - 30, s.y + 16);
  ctx.lineTo(s.x, s.y - 26);
  ctx.lineTo(s.x + 30, s.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.moveTo(s.x - 12, s.y + 16);
  ctx.lineTo(s.x, s.y - 12);
  ctx.lineTo(s.x + 12, s.y + 16);
  ctx.closePath();
  ctx.fill();
  // Bedroll beside it.
  ctx.fillStyle = '#7a4a3a';
  roundRect(ctx, s.x + 52, s.y + 8, 34, 12, 6);
  ctx.fill();
}

function drawWolf(ctx, w, t, night) {
  const bob = Math.sin(t * 10 + w.x * 0.05) * (w.mode === 'approach' ? 2 : 1);
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.4);
  ctx.rotate(Math.sin(w.face) * 0.06);
  const dir = Math.cos(w.face) >= 0 ? 1 : -1;
  ctx.scale(dir, 1);
  // Tail.
  ctx.strokeStyle = '#5c5c66';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.quadraticCurveTo(-34, -10, -32, -20 + Math.sin(t * 3 + w.y) * 3);
  ctx.stroke();
  // Body.
  ctx.fillStyle = w.flash > 0 ? '#d8d8e0' : '#6d6d78';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.beginPath();
  ctx.arc(24, -8, 12, 0, Math.PI * 2);
  ctx.fill();
  // Snout.
  ctx.fillStyle = '#55555f';
  ctx.beginPath();
  ctx.moveTo(32, -10);
  ctx.lineTo(44, -5);
  ctx.lineTo(32, -2);
  ctx.closePath();
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#55555f';
  ctx.beginPath();
  ctx.moveTo(18, -18);
  ctx.lineTo(22, -28);
  ctx.lineTo(27, -18);
  ctx.closePath();
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#55555f';
  ctx.lineWidth = 5;
  const run = w.mode === 'approach' ? Math.sin(t * 14) * 6 : Math.sin(t * 4) * 2;
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(-14 + run, 20);
  ctx.moveTo(14, 8);
  ctx.lineTo(14 - run, 20);
  ctx.stroke();
  // Eyes: they glow after dark, so the threat reads in the dark.
  ctx.fillStyle = night ? '#ffcf3d' : '#2a1a10';
  ctx.beginPath();
  ctx.arc(27, -11, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = p.moving ? Math.sin(p.stepT * 11) * 2 : Math.sin(t * 2) * 1;
  // Cloak.
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.quadraticCurveTo(-15, -6 + bob, -8, -12);
  ctx.lineTo(8, -12);
  ctx.quadraticCurveTo(15, -6 + bob, 13, 14);
  ctx.closePath();
  ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#3d2716';
  ctx.fillRect(-13, 2, 26, 4);
  ctx.fillStyle = '#c9a35f';
  ctx.fillRect(8, 4, 8, 9);
  // Hooded head.
  ctx.fillStyle = '#8a5a35';
  ctx.beginPath();
  ctx.arc(0, -18 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c98a';
  ctx.beginPath();
  ctx.arc(Math.cos(p.face) * 3, -18 + bob + Math.sin(p.face) * 2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Spear in hand, when crafted; swing arc while attacking.
  if (p.inv.spear) {
    const ang = p.swingT > 0 ? p.swingAngle + (0.22 - p.swingT) * 9 : p.face + 0.5;
    const hx = Math.cos(ang) * 16;
    const hy = Math.sin(ang) * 16 - 4;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx - Math.cos(ang) * 14, hy - Math.sin(ang) * 14);
    ctx.lineTo(hx + Math.cos(ang) * 30, hy + Math.sin(ang) * 30);
    ctx.stroke();
    ctx.fillStyle = '#d7dde6';
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(ang) * 42, hy + Math.sin(ang) * 42);
    ctx.lineTo(hx + Math.cos(ang) * 30 - Math.sin(ang) * 5, hy + Math.sin(ang) * 30 + Math.cos(ang) * 5);
    ctx.lineTo(hx + Math.cos(ang) * 30 + Math.sin(ang) * 5, hy + Math.sin(ang) * 30 - Math.cos(ang) * 5);
    ctx.closePath();
    ctx.fill();
    if (p.swingT > 0) {
      ctx.strokeStyle = 'rgba(255, 215, 107, 0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 52, p.swingAngle - 0.9, p.swingAngle + 0.9);
      ctx.stroke();
    }
  }
  // Hurt flash.
  if (p.hurtCd > 0.35) {
    ctx.fillStyle = 'rgba(255, 60, 40, 0.35)';
    ctx.beginPath();
    ctx.arc(0, -6, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Name tag so the keeper reads as a character, not a dot.
  ctx.fillStyle = 'rgba(24,18,10,0.6)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('EMBERKEEPER', p.x, p.y - 36);
}

function drawFloaters(ctx, floaters) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of floaters) {
    const a = Math.max(0, 1 - f.t / 1.2);
    ctx.fillStyle = f.color;
    ctx.globalAlpha = a;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y - f.t * 34);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----

function drawHUD(ctx, state) {
  const { viewW } = CFG;
  const p = state.player;
  const dayFrac = state.tInDay;

  // Top-left: day and time of day.
  panel(ctx, 16, 14, 300, 64);
  ctx.fillStyle = '#f0d696';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`Day ${state.day} / ${CFG.totalDays}`, 30, 40);
  ctx.fillStyle = '#fdf3d8';
  ctx.font = '15px system-ui, sans-serif';
  const sunMoon = state.phase === 'night' ? '☾' : state.phase === 'dusk' ? '☀' : '☀';
  ctx.fillText(`${sunMoon} ${phaseName(state.phase)}`, 168, 40);
  // Day progress.
  bar(ctx, 30, 56, 272, 10, dayFrac, state.phase === 'night' ? '#7d8fd4' : '#f0b23e');

  // Top-right: health and hunger.
  panel(ctx, viewW - 316, 14, 300, 64);
  bar(ctx, viewW - 302, 26, 272, 16, p.health / CFG.healthMax, '#d94f3d', `♥ Health ${Math.ceil(p.health)}`);
  bar(ctx, viewW - 302, 50, 272, 16, p.hunger / CFG.hungerMax, '#e8a13c', `🍖 Hunger ${Math.ceil(p.hunger)}`);

  // Bottom-left: inventory.
  const inv = p.inv;
  const rows = [
    ['🪵', 'Wood', inv.wood],
    ['🪨', 'Stone', inv.stone],
    ['🫐', 'Berries', inv.berries],
    ['🍖', 'Meat', inv.meat],
    ['🔱', 'Spear', inv.spear ? '✓' : '—'],
  ];
  panel(ctx, 16, CFG.viewH - 24 - rows.length * 26 - 26, 218, rows.length * 26 + 30);
  ctx.fillStyle = '#f0d696';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Inventory', 30, CFG.viewH - 24 - rows.length * 26 - 2);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#fdf3d8';
  rows.forEach(([icon, name, val], i) => {
    const y = CFG.viewH - 24 - rows.length * 26 + 18 + i * 26;
    ctx.fillText(`${icon} ${name}`, 30, y);
    ctx.textAlign = 'right';
    ctx.fillText(String(val), 216, y);
    ctx.textAlign = 'left';
  });

  // Bottom-right: recipes.
  const recipes = [
    ['1', 'Campfire', '5 wood + 3 stone', inv.wood >= 5 && inv.stone >= 3],
    ['2', 'Shelter', '8 wood', inv.wood >= 8],
    ['3', 'Spear', '2 wood + 1 stone', inv.wood >= 2 && inv.stone >= 1],
  ];
  panel(ctx, viewW - 316, CFG.viewH - 24 - recipes.length * 26 - 26, 300, recipes.length * 26 + 30);
  ctx.fillStyle = '#f0d696';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('Craft  [1] [2] [3]', viewW - 302, CFG.viewH - 24 - recipes.length * 26 - 2);
  ctx.font = '15px system-ui, sans-serif';
  recipes.forEach(([key, name, cost, ok], i) => {
    const y = CFG.viewH - 24 - recipes.length * 26 + 18 + i * 26;
    ctx.fillStyle = ok ? '#bfe3a0' : '#fdf3d8';
    ctx.fillText(`[${key}] ${name}`, viewW - 302, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = ok ? '#bfe3a0' : '#c9b48a';
    ctx.fillText(cost, viewW - 30, y);
    ctx.textAlign = 'left';
  });

  // Toasts under the health bar.
  ctx.textAlign = 'right';
  state.toasts.forEach((toast, i) => {
    const a = Math.max(0, 1 - Math.max(0, toast.t - 3.5) / 1.5);
    ctx.globalAlpha = a;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#fdf3d8';
    ctx.fillText(toast.text, viewW - 20, 108 + i * 22);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  // Controls hint, bottom centre (fades once the keeper has gathered).
  if (state.hintT > 0) {
    ctx.globalAlpha = Math.min(1, state.hintT);
    ctx.fillStyle = 'rgba(24,18,10,0.72)';
    const hint = 'WASD move · hold E gather · 1/2/3 craft · Q eat · click: spear attack';
    ctx.font = '14px system-ui, sans-serif';
    const w = ctx.measureText(hint).width + 28;
    roundRect(ctx, (viewW - w) / 2, CFG.viewH - 40, w, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#fdf3d8';
    ctx.textAlign = 'center';
    ctx.fillText(hint, viewW / 2, CFG.viewH - 21);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  // Low-health warning.
  if (p.health < 30 && !state.over) {
    ctx.fillStyle = `rgba(217, 79, 61, ${0.25 + 0.15 * Math.sin(state.t * 5)})`;
    ctx.fillRect(0, 0, viewW, 6);
    ctx.fillRect(0, CFG.viewH - 6, viewW, 6);
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOW HEALTH — eat or warm up by the fire!', viewW / 2, 108);
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 8, 4, 0.55)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0d696';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERKEEP', CFG.viewW / 2, 240);
  ctx.fillStyle = '#fdf3d8';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Five days alone on the island of Veyra.', CFG.viewW / 2, 286);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Gather wood, stone and berries. Raise a campfire before dark.', CFG.viewW / 2, 340);
  ctx.fillText('Wolves hunt at night — firelight holds them back, a spear finishes them.', CFG.viewW / 2, 368);
  ctx.fillText('Survive all five days to win.', CFG.viewW / 2, 396);
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 20px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(state.t * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('Press ENTER or click to begin', CFG.viewW / 2, 470);
  ctx.globalAlpha = 1;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#c9b48a';
  ctx.fillText('WASD move · hold E gather · 1/2/3 craft · Q eat · click: spear attack', CFG.viewW / 2, 512);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  const won = state.over === 'won';
  ctx.fillStyle = won ? 'rgba(20, 30, 10, 0.6)' : 'rgba(30, 8, 6, 0.62)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd76b' : '#ff8a7a';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(won ? 'YOU SURVIVED' : state.over === 'slain' ? 'THE WOLVES PREVAIL' : 'YOU STARVED', CFG.viewW / 2, 300);
  ctx.fillStyle = '#fdf3d8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(
    won
      ? `Five dawns on Veyra — the ember never died. Days survived: ${CFG.totalDays}.`
      : `The keeper fell on day ${state.day}. Press R to try again.`,
    CFG.viewW / 2, 352,
  );
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#c9b48a';
  ctx.fillText('Press R to play again', CFG.viewW / 2, 400);
  ctx.textAlign = 'left';
}

// ---- main draw ----

export function draw(ctx, state) {
  const { viewW, viewH } = CFG;
  const p = state.player;
  // Camera follows the keeper, clamped to the world.
  const cam = {
    x: Math.max(0, Math.min(CFG.worldW - viewW, p.x - viewW / 2)),
    y: Math.max(0, Math.min(CFG.worldH - viewH, p.y - viewH / 2)),
  };
  ctx.save();
  ctx.clearRect(0, 0, viewW, viewH);
  ctx.translate(-cam.x, -cam.y);

  drawGround(ctx, state.world, cam, state.t);
  for (const n of state.world.nodes) {
    if (n.x < cam.x - 90 || n.x > cam.x + viewW + 90 || n.y < cam.y - 110 || n.y > cam.y + viewH + 60) continue;
    n.gathering = state.player.gatherTarget === n ? state.player.gatherProgress : 0;
    drawNode(ctx, n, state.t);
  }
  for (const s of state.shelters) drawShelter(ctx, s);
  for (const pk of state.pickups) {
    const bob = Math.sin(state.t * 4 + pk.x) * 3;
    ctx.fillStyle = '#b85c38';
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y + bob, 14, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a07a';
    ctx.beginPath();
    ctx.ellipse(pk.x - 3, pk.y + bob - 2, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of state.fires) drawFire(ctx, f, state.t);
  const night = state.phase === 'night' || state.phase === 'dusk';
  for (const w of state.wolves) drawWolf(ctx, w, state.t, night);
  drawPlayer(ctx, p, state.t);
  drawFloaters(ctx, state.floaters);

  ctx.restore();

  // Night pass: darken the world, then let firelight and the keeper's
  // lantern glow back through it.
  const light = lightFor(state.phase, state.tInDay);
  if (light.alpha > 0.01) {
    ctx.fillStyle = `rgba(${light.color}, ${light.alpha})`;
    ctx.fillRect(0, 0, viewW, viewH);
    // Warm pools around every fire, drawn additively over the dark.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of state.fires) {
      const g = ctx.createRadialGradient(f.x - cam.x, f.y - cam.y, 8, f.x - cam.x, f.y - cam.y, CFG.campfireLight);
      g.addColorStop(0, 'rgba(255, 170, 70, 0.34)');
      g.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x - cam.x, f.y - cam.y, CFG.campfireLight, 0, Math.PI * 2);
      ctx.fill();
    }
    const lg = ctx.createRadialGradient(p.x - cam.x, p.y - cam.y, 8, p.x - cam.x, p.y - cam.y, 130);
    lg.addColorStop(0, 'rgba(255, 200, 110, 0.16)');
    lg.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawHUD(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.over) drawEnd(ctx, state);
}
