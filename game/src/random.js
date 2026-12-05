// A tiny seeded RNG (mulberry32) so screenshot states are reproducible:
// the same seed always picks the same category and seed word.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Read a query value, e.g. ?shot=play&seed=1. */
export function query(name) {
  return new URLSearchParams(window.location.search).get(name);
}
