// Marktmodell: Jede Stadt hat für jede Ware einen Vorrat. Der Preis ergibt sich
// aus dem Verhältnis von Vorrat zu Referenzmenge. Der Vorrat strebt jede Woche
// einem Gleichgewicht zu, das von Erzeugung, Verbrauch und Jahreszeit abhängt.
import { CITY_BY_ID, GOODS, GOOD_BY_ID, type CityId, type GoodId } from "./data";

/** Händleraufschlag beim Kauf bzw. Abschlag beim Verkauf */
export const SPREAD = 0.08;
const ELASTICITY = 0.6;
const MIN_FACTOR = 0.3;
const MAX_FACTOR = 3.2;
/** Anteil, um den sich der Vorrat pro Woche dem Gleichgewicht nähert */
export const DRIFT = 0.25;

/** Wie tief die Märkte sind: höher = eine Schiffsladung verschiebt den Preis weniger */
export const MARKET_DEPTH = 2.5;

export type Markets = Record<CityId, Record<GoodId, number>>;

export function refStock(city: CityId, good: GoodId): number {
  const size = CITY_BY_ID[city].size;
  return GOOD_BY_ID[good].ref * (0.6 + 0.4 * size) * MARKET_DEPTH;
}

/** Gleichgewichtsvorrat relativ zur Referenz (1 = neutral) */
export function equilibriumFactor(city: CityId, good: GoodId, month: number): number {
  const c = CITY_BY_ID[city];
  const g = GOOD_BY_ID[good];
  let f = 1;
  const prod = c.produces[good];
  if (prod) {
    const months = c.productionMonths?.[good];
    if (months && !months.includes(month)) {
      f = 0.6; // außerhalb der Saison knapp
    } else {
      f = 1 + 0.5 * prod;
      if (g.harvestMonths?.includes(month)) f *= 1.3;
    }
  }
  const cons = c.consumes[good];
  if (cons) f /= 1 + 0.35 * cons;
  if (g.demandMonths?.includes(month)) f /= 1.25;
  return f;
}

export function equilibriumStock(city: CityId, good: GoodId, month: number): number {
  return refStock(city, good) * equilibriumFactor(city, good, month);
}

/** Mittlerer Marktpreis bei gegebenem Vorrat (ohne Händlerspanne) */
export function midPrice(city: CityId, good: GoodId, stock: number): number {
  const ratio = refStock(city, good) / Math.max(stock, 0.5);
  const factor = Math.min(MAX_FACTOR, Math.max(MIN_FACTOR, Math.pow(ratio, ELASTICITY)));
  return GOOD_BY_ID[good].base * factor;
}

export function unitBuyPrice(city: CityId, good: GoodId, stock: number): number {
  return Math.max(1, Math.round(midPrice(city, good, stock) * (1 + SPREAD)));
}

export function unitSellPrice(city: CityId, good: GoodId, stock: number): number {
  return Math.max(1, Math.round(midPrice(city, good, stock) * (1 - SPREAD)));
}

/** Gesamtkosten für den Kauf von qty Last – jede Last verteuert die nächste. */
export function buyCost(city: CityId, good: GoodId, stock: number, qty: number): number {
  let sum = 0;
  for (let i = 0; i < qty; i++) sum += unitBuyPrice(city, good, stock - i);
  return sum;
}

/** Gesamterlös für den Verkauf von qty Last – jede Last drückt den Preis. */
export function sellRevenue(city: CityId, good: GoodId, stock: number, qty: number): number {
  let sum = 0;
  for (let i = 0; i < qty; i++) sum += unitSellPrice(city, good, stock + i);
  return sum;
}

/** Wie viel Last kann man höchstens kaufen (Vorrat, Geld, Laderaum)? */
export function maxAffordable(city: CityId, good: GoodId, stock: number, money: number, space: number): number {
  const limit = Math.min(Math.floor(stock), space);
  let qty = 0;
  let cost = 0;
  while (qty < limit) {
    const next = unitBuyPrice(city, good, stock - qty);
    if (cost + next > money) break;
    cost += next;
    qty++;
  }
  return qty;
}

export function initialMarkets(month: number, noise: () => number): Markets {
  const markets = {} as Markets;
  for (const cityId of Object.keys(CITY_BY_ID) as CityId[]) {
    const row = {} as Record<GoodId, number>;
    for (const g of GOODS) {
      row[g.id] = Math.max(0, equilibriumStock(cityId, g.id, month) * (1 + 0.15 * noise()));
    }
    markets[cityId] = row;
  }
  return markets;
}

/** Wöchentliche Marktbewegung. `mult` verändert das Gleichgewicht (Ereignisse wie Missernte). */
export function driftMarkets(
  markets: Markets,
  month: number,
  noise: () => number,
  mult: (city: CityId, good: GoodId) => number = () => 1,
): void {
  for (const cityId of Object.keys(markets) as CityId[]) {
    for (const g of GOODS) {
      const eq = equilibriumStock(cityId, g.id, month) * mult(cityId, g.id);
      let s = markets[cityId][g.id];
      s += (eq - s) * DRIFT + eq * 0.05 * noise();
      markets[cityId][g.id] = Math.max(0, s);
    }
  }
}

/** Grobe Einschätzung für die Anzeige */
export function supplyLabel(city: CityId, good: GoodId, stock: number): string {
  const r = stock / refStock(city, good);
  if (r < 0.35) return "knapp";
  if (r < 0.8) return "wenig";
  if (r < 1.5) return "üblich";
  if (r < 3) return "reichlich";
  return "Überfluss";
}
