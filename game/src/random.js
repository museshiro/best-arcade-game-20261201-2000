// STARFORGE SALVAGE — random.js
// A tiny seeded generator (mulberry32) so the staged screenshot scenes
// and the wave patterns are exactly repeatable from one seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from the given generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one entry of an array with the given generator. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
