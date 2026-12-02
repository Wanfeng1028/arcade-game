// Nova Harvest — deterministic random numbers. A mulberry32 stream: tiny,
// seedable, and the reason a ?shot= staging (shots.js) renders the same
// scene every time it runs.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A random number in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// One of the array's entries, uniformly.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
