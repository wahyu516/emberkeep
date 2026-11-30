// Emberkeep — tuning knobs for the whole game. One place, one job:
// every number the other modules need lives here so balancing never
// means hunting through draw code or update code.
export const CFG = {
  // World and camera
  worldW: 2600,
  worldH: 1800,
  viewW: 1280,
  viewH: 800,

  // Time: one full day is 150 seconds; survive 5 days to win.
  dayLength: 150,
  totalDays: 5,
  // Fractions of a day: [start, end) for each light phase.
  phases: {
    morning: [0.0, 0.18],
    day: [0.18, 0.55],
    dusk: [0.55, 0.7],
    night: [0.7, 1.0],
  },

  // Player
  playerSpeed: 240,
  playerRadius: 20,
  gatherRange: 96,
  gatherTime: 1.15,
  attackRange: 92,
  attackArc: 1.9,
  attackCooldown: 0.45,
  spearDamage: 2,

  // Survival needs
  hungerMax: 100,
  hungerDrainPerSec: 100 / 210, // empty stomach after ~3.5 minutes
  healthMax: 100,
  starveDps: 2.5,
  campfireHealPerSec: 2.0,
  berryFood: 22,
  meatFood: 45,
  wolfBiteDamage: 12,
  wolfBiteCooldown: 1.1,

  // Wolves
  wolfSpeed: 165,
  wolfSpeedNightBoost: 1.18,
  wolfHealth: 4,
  wolvesPerNight: (day) => 2 + day, // night 1: 3 wolves, night 5: 7

  // Campfire light keeps wolves outside this radius.
  campfireLight: 270,
  campfireWarmRadius: 300,

  // Crafting costs
  costs: {
    campfire: { wood: 5, stone: 3 },
    shelter: { wood: 8, stone: 0 },
    spear: { wood: 2, stone: 1 },
  },

  // Node yields
  yields: { pine: 3, oak: 3, rock: 3, bush: 4 },
  bushRegrowDay: true,

  // World dressing counts (seeded, so every seed looks different)
  counts: { pine: 46, oak: 30, rock: 26, bush: 22, flowers: 90, grass: 260 },

  // Colours of the island palette
  colors: {
    waterDeep: '#16324a',
    waterShallow: '#1e4a63',
    sand: '#d9c184',
    grassA: '#5d8a46',
    grassB: '#527d3e',
    grassC: '#6b9a4f',
    pine: '#2c5d33',
    pineDark: '#22492a',
    oak: '#3f7a34',
    oakTrunk: '#6b4a2b',
    rock: '#8d8d94',
    rockDark: '#6f6f77',
    bush: '#3e6e2f',
    berry: '#c9404d',
    pond: '#3f7d9e',
    pondDeep: '#2f6480',
  },
};
