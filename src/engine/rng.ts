// Deterministischer Zufall (mulberry32). Der Zustand liegt im Spielstand,
// damit Spielstände reproduzierbar und speicherbar bleiben.
export interface RngHolder {
  rng: number;
}

export function nextRandom(h: RngHolder): number {
  h.rng = (h.rng + 0x6d2b79f5) >>> 0;
  let t = h.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(h: RngHolder, min: number, max: number): number {
  return min + Math.floor(nextRandom(h) * (max - min + 1));
}

export function pick<T>(h: RngHolder, items: readonly T[]): T {
  return items[Math.floor(nextRandom(h) * items.length)];
}

/** Annähernd normalverteilt (Mittel 0, Streuung 1) */
export function gauss(h: RngHolder): number {
  return (nextRandom(h) + nextRandom(h) + nextRandom(h) - 1.5) * 2;
}
