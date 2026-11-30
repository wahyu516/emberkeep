// Emberkeep — the wolves of Veyra. They come with the night, hunt the
// keeper by scent, and will not cross campfire light. A spear and a
// steady hand turn a hunter into supper.

import { CFG } from './config.js';
import { onIsland } from './world.js';

export function createWolf(x, y, day) {
  return {
    x, y,
    hp: CFG.wolfHealth,
    speed: CFG.wolfSpeed * (1 + day * 0.04),
    face: 0,
    biteCd: 0,
    flash: 0,
    dead: false,
    // Prowl state: 'approach' runs at the keeper, 'circle' paces the
    // edge of the firelight, 'lunge' is the bite wind-up.
    mode: 'approach',
    wanderT: 0,
    wx: x,
    wy: y,
  };
}

// Night falls: wolves slip out of the treeline at the island's edge.
export function spawnNightWolves(state) {
  const p = state.player;
  const count = CFG.wolvesPerNight(state.day);
  const placed = [];
  let guard = 0;
  while (placed.length < count && guard++ < 80) {
    const ang = Math.random() * Math.PI * 2;
    const rx = CFG.worldW / 2 - 130;
    const ry = CFG.worldH / 2 - 130;
    const x = CFG.worldW / 2 + Math.cos(ang) * rx;
    const y = CFG.worldH / 2 + Math.sin(ang) * ry;
    if (!onIsland(x, y, 20)) continue;
    if (Math.hypot(x - p.x, y - p.y) < 520) continue; // never on top of the keeper
    placed.push(createWolf(x, y, state.day));
  }
  state.wolves.push(...placed);
  if (placed.length > 0) {
    state.sfx.howl();
    state.toasts.push({ text: `${placed.length} ${placed.length === 1 ? 'wolf' : 'wolves'} howl in the dark — stay near the fire!`, t: 0 });
  }
}

function nearestFire(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const f of state.fires) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < bestD) { best = f; bestD = d; }
  }
  return { fire: best, dist: bestD };
}

export function updateWolves(state, dt) {
  const p = state.player;
  for (const w of state.wolves) {
    if (w.dead) continue;
    if (w.flash > 0) w.flash -= dt;
    if (w.biteCd > 0) w.biteCd -= dt;

    const dPlayer = Math.hypot(p.x - w.x, p.y - w.y);
    const { dist: dFire } = nearestFire(state, w.x, w.y);
    const fireBlocks = dFire < CFG.campfireLight;

    if (fireBlocks && dPlayer > CFG.campfireLight * 0.9) {
      // The light holds: pace around the fire's edge, looking for a gap.
      w.mode = 'circle';
      w.wanderT -= dt;
      if (w.wanderT <= 0) {
        w.wanderT = 1.2 + Math.random() * 1.4;
        const a = Math.atan2(w.y - p.y, w.x - p.x) + (Math.random() - 0.5) * 1.6;
        w.wx = p.x + Math.cos(a) * (CFG.campfireLight + 24);
        w.wy = p.y + Math.sin(a) * (CFG.campfireLight + 24);
      }
      moveToward(w, w.wx, w.wy, w.speed * 0.55, dt);
    } else if (dPlayer < 46) {
      // Close enough to bite — but only once a second.
      w.mode = 'lunge';
      w.face = Math.atan2(p.y - w.y, p.x - w.x);
      if (w.biteCd <= 0 && p.hurtCd <= 0) {
        w.biteCd = CFG.wolfBiteCooldown;
        p.hurtCd = 0.6;
        p.health = Math.max(0, p.health - CFG.wolfBiteDamage);
        state.sfx.hurt();
        state.floaters.push({ x: p.x, y: p.y - 36, text: `-${CFG.wolfBiteDamage}`, color: '#ff6b5e', t: 0 });
        if (p.health <= 0) state.over = 'slain';
      }
    } else {
      // Hunt: run the keeper down, a little faster in the deep night.
      w.mode = 'approach';
      const sp = w.speed * (state.phase === 'night' ? CFG.wolfSpeedNightBoost : 1);
      moveToward(w, p.x, p.y, sp, dt);
    }
  }
  state.wolves = state.wolves.filter((w) => !w.dead);
}

function moveToward(w, tx, ty, speed, dt) {
  const dx = tx - w.x;
  const dy = ty - w.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  w.x += (dx / d) * speed * dt;
  w.y += (dy / d) * speed * dt;
  w.face = Math.atan2(dy, dx);
}

// Dawn breaks: whatever wolves are left melt back into the trees.
export function clearWolves(state) {
  state.wolves = [];
}
