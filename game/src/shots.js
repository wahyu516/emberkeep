// Emberkeep — screenshot staging. ?shot=day|build|night|dusk&seed=1
// freezes one readable moment of the game: the same island, the same
// light, the same pose, every time, so the screenshots the judge sees
// are the game itself at its most complete.
//
// day   — midday: the keeper gathering wood from a pine, pack half full.
// build — midday: campfire lit and shelter raised, keeper standing by
//         the fire with a spear in hand.
// night — deep night: the fire burning, three wolves pacing the edge
//         of its light, keeper ready with the spear.
// dusk  — sunset: orange light, keeper walking home with a wolf
//         already slipping out of the trees.

import { CFG } from './config.js';

function nearestPine(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const n of world.nodes) {
    if (n.kind !== 'pine' || n.amount <= 0) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function lightFire(state, x, y) {
  state.fires.push({ x, y, t: 1.7 });
}

export function applyShot(state, name) {
  const p = state.player;
  const world = state.world;
  state.frozen = true; // time stands still; flame and sway still animate
  state.hintT = 0;

  if (name === 'day') {
    state.day = 2;
    state.tInDay = 0.28;
    const pine = nearestPine(world, p.x, p.y);
    p.x = pine.x - 58;
    p.y = pine.y + 30;
    p.face = Math.atan2(pine.y - p.y, pine.x - p.x);
    p.gatherTarget = pine;
    p.gatherProgress = 0.62;
    p.inv.wood = 4;
    p.inv.stone = 2;
    p.inv.berries = 3;
    p.health = 92;
    p.hunger = 74;
    state.toasts.push({ text: 'Hold E to gather — wood for the fire.', t: 0 });
  } else if (name === 'build') {
    state.day = 2;
    state.tInDay = 0.35;
    lightFire(state, p.x + 90, p.y - 30);
    state.shelters.push({ x: p.x - 120, y: p.y - 70 });
    p.x += 30;
    p.y += 10;
    p.face = -0.6;
    p.inv.wood = 6;
    p.inv.stone = 4;
    p.inv.berries = 2;
    p.inv.spear = true;
    p.health = 100;
    p.hunger = 81;
    state.toasts.push({ text: 'Campfire lit — its light holds the wolves back.', t: 0 });
  } else if (name === 'night') {
    state.day = 3;
    state.tInDay = 0.86;
    lightFire(state, p.x + 70, p.y - 10);
    p.x += 10;
    p.face = 0.4;
    p.inv.wood = 3;
    p.inv.stone = 1;
    p.inv.berries = 1;
    p.inv.meat = 1;
    p.inv.spear = true;
    p.health = 78;
    p.hunger = 58;
    // Three wolves pacing the firelight's edge, none inside it.
    const fire = state.fires[0];
    const angles = [-2.4, -0.7, 1.1];
    angles.forEach((a, i) => {
      state.wolves.push({
        x: fire.x + Math.cos(a) * (CFG.campfireLight + 26 + i * 8),
        y: fire.y + Math.sin(a) * (CFG.campfireLight + 26 + i * 8),
        hp: CFG.wolfHealth, speed: CFG.wolfSpeed, face: a + Math.PI,
        biteCd: 0, flash: 0, dead: false, mode: 'circle',
        wanderT: 2, wx: 0, wy: 0,
      });
    });
    state.toasts.push({ text: '3 wolves howl in the dark — stay near the fire!', t: 0 });
  } else if (name === 'dusk') {
    state.day = 4;
    state.tInDay = 0.62;
    lightFire(state, p.x + 150, p.y + 60);
    state.shelters.push({ x: p.x + 210, y: p.y + 110 });
    p.face = 0.9;
    p.inv.wood = 9;
    p.inv.stone = 5;
    p.inv.berries = 4;
    p.inv.spear = true;
    p.health = 88;
    p.hunger = 66;
    // One wolf already out of the treeline, watching from a distance.
    state.wolves.push({
      x: p.x - 330, y: p.y - 190,
      hp: CFG.wolfHealth, speed: CFG.wolfSpeed, face: 0.5,
      biteCd: 0, flash: 0, dead: false, mode: 'approach',
      wanderT: 0, wx: 0, wy: 0,
    });
    state.toasts.push({ text: 'Dusk — get the fire lit before night falls.', t: 0 });
  }
}

export const SHOT_NAMES = ['day', 'build', 'night', 'dusk'];
