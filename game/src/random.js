// Deterministic seeded random helpers: one seed always charts the same galaxy,
// so every expedition is reproducible and screenshots are honest renders.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export const range = (rng, lo, hi) => lo + rng() * (hi - lo);
export const int = (rng, lo, hi) => Math.floor(range(rng, lo, hi + 1));
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export const chance = (rng, p) => rng() < p;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
export function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
