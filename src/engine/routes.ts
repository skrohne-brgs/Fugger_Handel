// Seewege: kürzeste Route zwischen zwei Häfen über das Wegpunktnetz.
import { CITIES, CITY_BY_ID, LANES, WAYPOINTS, type CityId } from "./data";

export type LonLat = [number, number];

interface Edge {
  to: string;
  cost: number;
}

function coordOf(node: string): LonLat {
  const c = CITY_BY_ID[node as CityId];
  if (c) return [c.lon, c.lat];
  const w = WAYPOINTS[node];
  if (!w) throw new Error(`Unbekannter Wegpunkt: ${node}`);
  return w;
}

/** Entfernung in Seemeilen (Großkreis) */
export function nauticalMiles(a: LonLat, b: LonLat): number {
  const R = 3440.1;
  const toRad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * toRad;
  const dLon = (b[0] - a[0]) * toRad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * toRad) * Math.cos(b[1] * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

const graph = new Map<string, Edge[]>();
for (const [a, b, factor = 1] of LANES) {
  // Küstenfahrt ist nie ganz gerade: 10 % Umweg
  const cost = nauticalMiles(coordOf(a), coordOf(b)) * 1.1 * factor;
  if (!graph.has(a)) graph.set(a, []);
  if (!graph.has(b)) graph.set(b, []);
  graph.get(a)!.push({ to: b, cost });
  graph.get(b)!.push({ to: a, cost });
}

export interface Route {
  from: CityId;
  to: CityId;
  /** effektive Seemeilen (Flussstrecken zählen mehrfach) */
  distance: number;
  /** Punkte der Route als [lon, lat] */
  path: LonLat[];
}

const cache = new Map<string, Route>();

export function findRoute(from: CityId, to: CityId): Route {
  const key = `${from}>${to}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  // Netz ist klein – einfache Dijkstra-Variante ohne Heap genügt.
  while (true) {
    let current: string | undefined;
    let best = Infinity;
    for (const [n, d] of dist) {
      if (!done.has(n) && d < best) {
        best = d;
        current = n;
      }
    }
    if (current === undefined) throw new Error(`Kein Seeweg von ${from} nach ${to}`);
    if (current === to) break;
    done.add(current);
    for (const e of graph.get(current) ?? []) {
      // Durch andere Städte wird nicht hindurchgesegelt
      if (e.to !== to && CITY_BY_ID[e.to as CityId]) continue;
      const nd = best + e.cost;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, current);
      }
    }
  }
  const nodes: string[] = [to];
  while (nodes[0] !== from) nodes.unshift(prev.get(nodes[0])!);
  const route: Route = { from, to, distance: dist.get(to)!, path: nodes.map(coordOf) };
  cache.set(key, route);
  return route;
}

/** Punkt auf der Route bei Fortschritt 0..1 (nach Bogenlänge auf der Karte) */
export function pointAlong(path: LonLat[], t: number): LonLat {
  if (path.length === 1 || t <= 0) return path[0];
  if (t >= 1) return path[path.length - 1];
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const d = nauticalMiles(path[i - 1], path[i]);
    seg.push(d);
    total += d;
  }
  let target = total * t;
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i]) {
      const f = seg[i] === 0 ? 0 : target / seg[i];
      const a = path[i];
      const b = path[i + 1];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    target -= seg[i];
  }
  return path[path.length - 1];
}

export const ALL_CITY_IDS = CITIES.map((c) => c.id);
