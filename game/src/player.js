// Emberkeep — the keeper. Movement, gathering, crafting, eating and the
// spear swing all live here; the world, the wolves and the drawing live
// in their own files.

import { CFG } from './config.js';
import { nearestNode, onIsland } from './world.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    face: -Math.PI / 2, // facing up the island at dawn
    health: CFG.healthMax,
    hunger: CFG.hungerMax,
    inv: { wood: 0, stone: 0, berries: 0, meat: 0, spear: false },
    gatherTarget: null,
    gatherProgress: 0,
    attackCd: 0,
    hurtCd: 0,
    swingT: 0, // counts down while the spear swing is drawn
    swingAngle: 0,
    moving: false,
    stepT: 0,
  };
}

export function addToast(state, text) {
  state.toasts.push({ text, t: 0 });
  if (state.toasts.length > 4) state.toasts.shift();
}

function floatText(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, t: 0 });
}

// Keep the keeper on the island and out of tree trunks and boulders.
function collide(state, p) {
  if (!onIsland(p.x, p.y, 26)) {
    // Pull back toward the island centre.
    const cx = CFG.worldW / 2;
    const cy = CFG.worldH / 2;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    const rx = CFG.worldW / 2 - 116;
    const ry = CFG.worldH / 2 - 116;
    // Step back inside along the radial direction.
    p.x = cx + (dx / len) * Math.min(Math.hypot(dx, dy), rx * 0.98);
    p.y = cy + (dy / len) * Math.min(Math.hypot(dx, dy), ry * 0.98);
  }
  for (const n of state.world.nodes) {
    if (n.kind !== 'pine' && n.kind !== 'oak' && n.kind !== 'rock') continue;
    const r = n.kind === 'rock' ? 26 : 16;
    const dx = p.x - n.x;
    const dy = p.y - n.y;
    const d = Math.hypot(dx, dy);
    const min = r + CFG.playerRadius - 6;
    if (d > 0.01 && d < min) {
      p.x = n.x + (dx / d) * min;
      p.y = n.y + (dy / d) * min;
    }
  }
}

export function updatePlayer(state, input, dt) {
  const p = state.player;
  const sfx = state.sfx;

  // --- movement (WASD / arrows) ---
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.hypot(mx, my);
    const sp = CFG.playerSpeed * (state.phase === 'night' ? 0.94 : 1);
    p.x += (mx / len) * sp * dt;
    p.y += (my / len) * sp * dt;
    p.face = Math.atan2(my, mx);
    p.stepT += dt;
    collide(state, p);
    // Walking cancels a gather in progress.
    p.gatherTarget = null;
    p.gatherProgress = 0;
  }

  // --- hunger always ticks; an empty stomach eats health ---
  p.hunger = Math.max(0, p.hunger - CFG.hungerDrainPerSec * dt);
  if (p.hunger <= 0) {
    p.health = Math.max(0, p.health - CFG.starveDps * dt);
  }

  // --- warm firelight slowly mends the keeper ---
  const nearFire = state.fires.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < CFG.campfireWarmRadius);
  if (nearFire && p.health < CFG.healthMax && p.hunger > 20) {
    p.health = Math.min(CFG.healthMax, p.health + CFG.campfireHealPerSec * dt);
  }

  // --- gathering: hold E beside a tree, rock or berry bush ---
  if (input.gather) {
    const node = nearestNode(state.world, p.x, p.y, CFG.gatherRange);
    if (node) {
      if (p.gatherTarget !== node) {
        p.gatherTarget = node;
        p.gatherProgress = 0;
      }
      p.gatherProgress += dt / CFG.gatherTime;
      p.face = Math.atan2(node.y - p.y, node.x - p.x);
      if (Math.random() < dt * 6) sfx.chop();
      if (p.gatherProgress >= 1) {
        p.gatherProgress = 0;
        node.amount -= 1;
        const got = node.kind === 'pine' || node.kind === 'oak' ? 'wood'
          : node.kind === 'rock' ? 'stone' : 'berries';
        p.inv[got] += 1;
        sfx.pickup();
        floatText(state, node.x, node.y - 30, `+1 ${got}`, got === 'berries' ? '#ff8fa3' : got === 'wood' ? '#e8c07a' : '#cfd2dc');
        if (node.amount <= 0) {
          addToast(state, node.kind === 'bush' ? 'Bush picked bare — it regrows at dawn.' : 'Nothing left here.');
        }
      }
    } else {
      p.gatherTarget = null;
      p.gatherProgress = 0;
    }
  } else {
    p.gatherTarget = null;
    p.gatherProgress = 0;
  }

  if (p.attackCd > 0) p.attackCd -= dt;
  if (p.hurtCd > 0) p.hurtCd -= dt;
  if (p.swingT > 0) p.swingT -= dt;
}

// Crafting: 1 campfire, 2 shelter, 3 spear. Returns true when built.
export function tryCraft(state, kind) {
  const p = state.player;
  const cost = CFG.costs[kind];
  if (!cost) return false;
  if (p.inv.wood < cost.wood || p.inv.stone < cost.stone) {
    state.sfx.denied();
    addToast(state, `Need ${cost.wood} wood${cost.stone ? ` and ${cost.stone} stone` : ''} — gather more first.`);
    return false;
  }
  p.inv.wood -= cost.wood;
  p.inv.stone -= cost.stone;
  if (kind === 'campfire') {
    const fx = p.x + Math.cos(p.face) * 56;
    const fy = p.y + Math.sin(p.face) * 56;
    state.fires.push({ x: fx, y: fy, t: Math.random() * 10 });
    addToast(state, 'Campfire lit — its light holds the wolves back.');
  } else if (kind === 'shelter') {
    const sx = p.x + Math.cos(p.face + 0.6) * 70;
    const sy = p.y + Math.sin(p.face + 0.6) * 70;
    state.shelters.push({ x: sx, y: sy });
    addToast(state, 'Shelter raised — a roof against the cold night.');
  } else if (kind === 'spear') {
    p.inv.spear = true;
    addToast(state, 'Spear crafted — click to strike at wolves.');
  }
  state.sfx.craft();
  return true;
}

// Q eats: berries first, then wolf meat.
export function eatFood(state) {
  const p = state.player;
  if (p.inv.berries > 0) {
    p.inv.berries -= 1;
    p.hunger = Math.min(CFG.hungerMax, p.hunger + CFG.berryFood);
    state.sfx.eat();
    floatText(state, p.x, p.y - 34, `+${CFG.berryFood} hunger`, '#ff8fa3');
    return true;
  }
  if (p.inv.meat > 0) {
    p.inv.meat -= 1;
    p.hunger = Math.min(CFG.hungerMax, p.hunger + CFG.meatFood);
    state.sfx.eat();
    floatText(state, p.x, p.y - 34, `+${CFG.meatFood} hunger`, '#e8a07a');
    return true;
  }
  state.sfx.denied();
  addToast(state, 'Nothing to eat — gather berries or hunt a wolf.');
  return false;
}

// Click to swing the spear at the mouse's world position.
export function attack(state, wx, wy) {
  const p = state.player;
  if (!p.inv.spear) {
    state.sfx.denied();
    addToast(state, 'No spear yet — craft one with [3] (2 wood + 1 stone).');
    return;
  }
  if (p.attackCd > 0) return;
  p.attackCd = CFG.attackCooldown;
  p.swingT = 0.22;
  p.swingAngle = Math.atan2(wy - p.y, wx - p.x);
  p.face = p.swingAngle;
  state.sfx.swing();
  for (const w of state.wolves) {
    if (w.dead) continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d > CFG.attackRange + 14) continue;
    const ang = Math.atan2(w.y - p.y, w.x - p.x);
    let diff = Math.abs(ang - p.swingAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > CFG.attackArc / 2) continue;
    w.hp -= CFG.spearDamage;
    // Knock the wolf back from the keeper.
    const kd = Math.hypot(w.x - p.x, w.y - p.y) || 1;
    w.x += ((w.x - p.x) / kd) * 34;
    w.y += ((w.y - p.y) / kd) * 34;
    w.flash = 0.15;
    floatText(state, w.x, w.y - 26, `-${CFG.spearDamage}`, '#ffd76b');
    if (w.hp <= 0) {
      w.dead = true;
      state.sfx.wolfDie();
      state.pickups.push({ kind: 'meat', x: w.x, y: w.y, t: 0 });
      addToast(state, 'Wolf down — its meat is yours. Eat it with [Q].');
    }
  }
}

// Pick up meat dropped by a fallen wolf.
export function updatePickups(state, dt) {
  const p = state.player;
  for (const pk of state.pickups) {
    pk.t += dt;
    if (Math.hypot(pk.x - p.x, pk.y - p.y) < 44) {
      pk.taken = true;
      p.inv.meat += 1;
      state.sfx.pickup();
      floatText(state, pk.x, pk.y - 20, '+1 meat', '#e8a07a');
    }
  }
  state.pickups = state.pickups.filter((pk) => !pk.taken);
}
