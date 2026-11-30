// Emberkeep — the island of Veyra. buildWorld turns one seed into every
// tree, rock, berry bush, pond, flower and grass tuft on the island, plus
// the clearings the player starts in. Nothing here moves; player.js and
// enemies.js own the things that do.

import { CFG } from './config.js';
import { makeRng, range, int, pick, chance } from './random.js';

// Ellipse test: is (x, y) on the island, with an optional margin?
export function onIsland(x, y, margin = 0) {
  const cx = CFG.worldW / 2;
  const cy = CFG.worldH / 2;
  const rx = CFG.worldW / 2 - 90 - margin;
  const ry = CFG.worldH / 2 - 90 - margin;
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

function scatterPoint(rng, margin, avoid = []) {
  for (let tries = 0; tries < 60; tries++) {
    const x = range(rng, 90 + margin, CFG.worldW - 90 - margin);
    const y = range(rng, 90 + margin, CFG.worldH - 90 - margin);
    if (!onIsland(x, y, margin + 40)) continue;
    let ok = true;
    for (const a of avoid) {
      const d = Math.hypot(x - a.x, y - a.y);
      if (d < a.r) { ok = false; break; }
    }
    if (ok) return { x, y };
  }
  return null;
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const cx = CFG.worldW / 2;
  const cy = CFG.worldH / 2;
  const spawn = { x: cx, y: cy + 40 };

  // The pond sits north-west of spawn, clear of the starting clearing.
  const pond = { x: cx - 520, y: cy - 430, rx: 230, ry: 150 };
  const avoid = [
    { x: spawn.x, y: spawn.y, r: 170 },
    { x: pond.x, y: pond.y, r: 300 },
  ];

  const nodes = [];
  let id = 0;
  const addNode = (kind, p, extra = {}) => {
    nodes.push({ id: id++, kind, x: p.x, y: p.y, amount: CFG.yields[kind], max: CFG.yields[kind], sway: rng() * Math.PI * 2, ...extra });
  };

  for (let i = 0; i < CFG.counts.pine; i++) {
    const p = scatterPoint(rng, 30, avoid);
    if (p) addNode('pine', p, { size: range(rng, 0.85, 1.25) });
  }
  for (let i = 0; i < CFG.counts.oak; i++) {
    const p = scatterPoint(rng, 30, avoid);
    if (p) addNode('oak', p, { size: range(rng, 0.9, 1.3) });
  }
  for (let i = 0; i < CFG.counts.rock; i++) {
    const p = scatterPoint(rng, 26, avoid);
    if (p) addNode('rock', p, { size: range(rng, 0.8, 1.4) });
  }
  for (let i = 0; i < CFG.counts.bush; i++) {
    const p = scatterPoint(rng, 26, avoid);
    if (p) addNode('bush', p, { size: range(rng, 0.9, 1.2) });
  }

  // Dressing: flowers and grass tufts, scattered a little more freely.
  const flowers = [];
  for (let i = 0; i < CFG.counts.flowers; i++) {
    const p = scatterPoint(rng, 12, [{ x: pond.x, y: pond.y, r: 260 }]);
    if (p) flowers.push({ ...p, color: pick(rng, ['#e8e36b', '#e58bb1', '#f2f2f2', '#e08a3c']), size: range(rng, 3, 6) });
  }
  const grass = [];
  for (let i = 0; i < CFG.counts.grass; i++) {
    const p = scatterPoint(rng, 8, [{ x: pond.x, y: pond.y, r: 250 }]);
    if (p) grass.push({ ...p, lean: range(rng, -0.4, 0.4), len: range(rng, 8, 16) });
  }

  // A few fallen logs and mushrooms for flavour near the trees.
  const props = [];
  for (let i = 0; i < 14; i++) {
    const p = scatterPoint(rng, 20, avoid);
    if (!p) continue;
    props.push({ kind: chance(rng, 0.5) ? 'log' : 'mushroom', x: p.x, y: p.y, rot: rng() * Math.PI });
  }

  return { seed, spawn, pond, nodes, flowers, grass, props };
}

// Nearest gatherable node within range of (x, y), preferring the closest.
export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const n of world.nodes) {
    if (n.amount <= 0) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

// Berry bushes refill at dawn; stumps and bare rocks stay spent.
export function regrowBushes(world) {
  for (const n of world.nodes) {
    if (n.kind === 'bush') n.amount = n.max;
  }
}
