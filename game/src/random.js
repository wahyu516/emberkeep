// Emberkeep — small seeded RNG. The whole island is built from one seed,
// so a screenshot with &seed=1 always shows the same island, and two
// runs of the game with the same seed play the same world.

// mulberry32: a tiny, fast, well-behaved 32-bit PRNG.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Helpers that all read from one rng instance, so call order is the
// only thing that decides the world.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}
export function int(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
export function chance(rng, p) {
  return rng() < p;
}
