// Seeded pseudo-random generator (mulberry32). Every gameplay choice that
// needs chance — AI aim error, ice pebble layout, crowd noise — draws from
// one of these so a ?seed= game and every staged screenshot are reproducible.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Uniform in [lo, hi).
export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

// Roughly bell-shaped error in [-1, 1], for AI aim scatter.
export function bell(rng) {
  return (rng() + rng() + rng()) / 1.5 - 1;
}

export function pick(rng, list) {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
}
