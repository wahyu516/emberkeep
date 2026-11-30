// Emberkeep — the entry point. Builds the state, reads the keyboard and
// mouse, steps the day-night clock, and hands every frame to render.js.
// No network, no assets: the whole game is this folder's files.

import { CFG } from './config.js';
import { Sfx } from './audio.js';
import { buildWorld, regrowBushes } from './world.js';
import { createPlayer, updatePlayer, updatePickups, tryCraft, eatFood, attack } from './player.js';
import { spawnNightWolves, updateWolves, clearWolves } from './enemies.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.viewW;
canvas.height = CFG.viewH;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');

const sfx = new Sfx();

function phaseOf(tInDay) {
  if (tInDay < CFG.phases.morning[1]) return 'morning';
  if (tInDay < CFG.phases.day[1]) return 'day';
  if (tInDay < CFG.phases.dusk[1]) return 'dusk';
  return 'night';
}

function newState() {
  const world = buildWorld(seed);
  return {
    world,
    player: createPlayer(world.spawn),
    wolves: [],
    fires: [],
    shelters: [],
    pickups: [],
    floaters: [],
    toasts: [],
    sfx,
    t: 0,
    tInDay: 0.06, // a fresh run starts just after dawn
    day: 1,
    phase: 'morning',
    over: null,
    started: false,
    frozen: false,
    hintT: 12,
    seed,
  };
}

let state = newState();
if (!shotName) state.phase = 'title'; // title screen until Enter/click

// Screenshot staging bypasses the title screen entirely.
if (shotName) {
  state.started = true;
  applyShot(state, shotName);
  state.phase = phaseOf(state.tInDay);
}

const input = { up: false, down: false, left: false, right: false, gather: false };

function camera() {
  const p = state.player;
  return {
    x: Math.max(0, Math.min(CFG.worldW - CFG.viewW, p.x - CFG.viewW / 2)),
    y: Math.max(0, Math.min(CFG.worldH - CFG.viewH, p.y - CFG.viewH / 2)),
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'gather',
};

window.addEventListener('keydown', (e) => {
  sfx.unlock();
  if (e.code === 'Enter' && !state.started) {
    state.started = true;
    state.phase = phaseOf(state.tInDay);
    sfx.dawn();
    return;
  }
  if (e.code === 'KeyR' && state.over) {
    state = newState();
    state.started = true;
    return;
  }
  if (e.code === 'KeyM') {
    sfx.muted = !sfx.muted;
    return;
  }
  if (!state.started || state.over) return;
  const dir = KEYMAP[e.code];
  if (dir) {
    input[dir] = true;
    e.preventDefault();
  }
  if (e.code === 'Digit1') tryCraft(state, 'campfire');
  if (e.code === 'Digit2') tryCraft(state, 'shelter');
  if (e.code === 'Digit3') tryCraft(state, 'spear');
  if (e.code === 'KeyQ') eatFood(state);
});

window.addEventListener('keyup', (e) => {
  const dir = KEYMAP[e.code];
  if (dir) input[dir] = false;
});

canvas.addEventListener('mousedown', (e) => {
  sfx.unlock();
  if (!state.started) {
    state.started = true;
    state.phase = phaseOf(state.tInDay);
    sfx.dawn();
    return;
  }
  if (state.over || state.frozen) return;
  const rect = canvas.getBoundingClientRect();
  const cam = camera();
  const wx = ((e.clientX - rect.left) / rect.width) * CFG.viewW + cam.x;
  const wy = ((e.clientY - rect.top) / rect.height) * CFG.viewH + cam.y;
  attack(state, wx, wy);
});

// The clock: advance the day, and mind the edges between phases.
function stepClock(dt) {
  const prevPhase = state.phase;
  state.tInDay += dt / CFG.dayLength;
  if (state.tInDay >= 1) {
    state.tInDay -= 1;
    if (state.day >= CFG.totalDays) {
      state.over = 'won';
      sfx.win();
      return;
    }
    state.day += 1;
    regrowBushes(state.world);
    clearWolves(state);
    sfx.dawn();
    state.toasts.push({ text: `Dawn of day ${state.day} — the bushes have berries again.`, t: 0 });
  }
  state.phase = phaseOf(state.tInDay);
  if (prevPhase !== 'night' && state.phase === 'night') {
    spawnNightWolves(state);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.t += dt;

  if (state.started && !state.over && !state.frozen) {
    stepClock(dt);
    if (!state.over) {
      updatePlayer(state, input, dt);
      updateWolves(state, dt);
      updatePickups(state, dt);
    }
  }
  // Toasts and floating text age even while frozen, so a staged shot
  // keeps its caption instead of fading mid-screenshot.
  if (!state.frozen) {
    for (const toast of state.toasts) toast.t += dt;
    state.toasts = state.toasts.filter((toast) => toast.t < 5);
    for (const f of state.floaters) f.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < 1.2);
    if (state.hintT > 0) state.hintT -= dt;
  }

  // Title screen still shows the island behind it.
  draw(ctx, state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
