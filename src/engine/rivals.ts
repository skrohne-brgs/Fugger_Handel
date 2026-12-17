// Phase 8: Konkurrierende Handelshäuser. Sie handeln auf denselben Märkten,
// steigen im Rat auf und schrecken auch vor Ränken nicht zurück.
import { dateOf, isWinterSeason } from "./calendar";
import { CITIES, CITY_BY_ID, GOODS, SHIP_TYPES, type CityId, type GoodId } from "./data";
import { isBlocked, piracyFactor } from "./events";
import { pirateAttackRival } from "./intrigue";
import { buyCost, maxAffordable, sellRevenue } from "./market";
import { nextRandom, pick, randInt } from "./rng";
import { findRoute } from "./routes";
import { changeReputation } from "./society";
import { addGoods, holdTotal, log, nextId, removeGoods, type GameState, type Rival, type Ship } from "./state";
import { SHIP_NAMES } from "./chronicle";

function isFrozenAt(city: CityId, day: number): boolean {
  return CITY_BY_ID[city].iceMonths?.includes(dateOf(day).month) ?? false;
}

export function createRivals(state: GameState): void {
  const defs: { family: string; head: string; home: CityId; color: string; malice: number }[] = [
    { family: "Stenvort", head: "Hermen Stenvort", home: "luebeck", color: "#2f5b8a", malice: 0.6 },
    { family: "Morkerke", head: "Wobbeke Morkerke", home: "hamburg", color: "#3f6b34", malice: 0.3 },
    { family: "Grevenrade", head: "Lambert Grevenrade", home: "danzig", color: "#6d3f86", malice: 0.45 },
  ];
  state.rivals = defs.map((d) => {
    const r: Rival = {
      id: nextId(state), family: d.family, head: d.head, home: d.home, color: d.color,
      money: randInt(state, 1400, 2200), reputation: randInt(state, 10, 20), rank: 0,
      ships: [], malice: d.malice, grudge: 0,
    };
    r.ships.push(newRivalShip(state, r));
    return r;
  });
}

function newRivalShip(state: GameState, r: Rival): Ship {
  const used = new Set(r.ships.map((s) => s.name));
  const name = pick(state, SHIP_NAMES.filter((n) => !used.has(n)));
  return {
    id: nextId(state), name, type: "kogge", cargo: {}, cost: {}, condition: 95, guards: 0,
    location: { kind: "port", city: r.home },
  };
}

/** Tägliche Ankünfte der Rivalenschiffe */
export function rivalArrivals(state: GameState): void {
  for (const r of state.rivals) {
    for (const ship of r.ships) {
      const loc = ship.location;
      if (loc.kind !== "sea" || loc.arriveDay > state.day) continue;
      if (isFrozenAt(loc.to, state.day)) {
        loc.arriveDay = state.day + 1;
        continue;
      }
      const days = state.day - loc.departDay;
      if (pirateAttackRival(state, ship, days, piracyFactor(state, loc.from, loc.to))) {
        log(state, "news", `Seeräuber haben die „${ship.name}“ des Hauses ${r.family} überfallen.`);
      }
      ship.condition = Math.max(20, ship.condition - Math.ceil(days / 6));
      ship.location = { kind: "port", city: loc.to };
    }
  }
}

function rivalSellAll(state: GameState, r: Rival, ship: Ship, city: CityId): void {
  for (const g of GOODS) {
    const q = ship.cargo[g.id] ?? 0;
    if (q <= 0) continue;
    const stock = state.markets[city][g.id];
    const revenue = sellRevenue(city, g.id, stock, q);
    removeGoods(ship, g.id, q);
    state.markets[city][g.id] = stock + q;
    r.money += Math.round(revenue * 0.97);
  }
}

interface Plan {
  good: GoodId;
  to: CityId;
  qty: number;
  perDay: number;
}

function planTrade(state: GameState, r: Rival, ship: Ship, from: CityId): Plan[] {
  const plans: Plan[] = [];
  const cap = SHIP_TYPES[ship.type].capacity;
  const budget = Math.max(0, r.money - 200) * 0.85;
  for (const to of CITIES) {
    if (to.id === from || isFrozenAt(to.id, state.day) || isBlocked(state, to.id)) continue;
    const days = Math.ceil(findRoute(from, to.id).distance / (SHIP_TYPES[ship.type].speed * (isWinterSeason(state.day) ? 0.8 : 1))) + 1;
    if (days > 24) continue;
    for (const g of GOODS) {
      const stock = state.markets[from][g.id];
      const qty = maxAffordable(from, g.id, stock, budget, cap);
      if (qty < 5) continue;
      const cost = buyCost(from, g.id, stock, qty);
      const rev = sellRevenue(to.id, g.id, state.markets[to.id][g.id], qty) * 0.97;
      // Rivalen kennen die Märkte nur ungefähr
      const perDay = ((rev - cost) / days) * (0.6 + nextRandom(state) * 0.8);
      if (perDay > 4) plans.push({ good: g.id, to: to.id, qty, perDay });
    }
  }
  // Nicht alle auf dieselbe Route: was andere Rivalen schon dorthin fahren, lohnt weniger
  const taken = new Set<string>();
  for (const other of state.rivals) {
    for (const s of other.ships) {
      if (s.location.kind !== "sea") continue;
      for (const g of GOODS) if ((s.cargo[g.id] ?? 0) > 0) taken.add(`${g.id}>${s.location.to}`);
    }
  }
  for (const p of plans) if (taken.has(`${p.good}>${p.to}`)) p.perDay *= 0.4;
  return plans.sort((a, b) => b.perDay - a.perDay).slice(0, 5);
}

function rivalShipTurn(state: GameState, r: Rival, ship: Ship): void {
  if (ship.location.kind !== "port") return;
  if (ship.layupUntil && ship.layupUntil > state.day) return;
  const city = ship.location.city;
  rivalSellAll(state, r, ship, city);
  if (ship.condition < 50 && CITY_BY_ID[city].shipyard && r.money > 400) {
    r.money -= Math.round((100 - ship.condition) * 6);
    ship.condition = 100;
  }
  if (isFrozenAt(city, state.day) || isBlocked(state, city)) return;
  // Im Winter laufen die vorsichtigen Häuser meist nicht aus
  if (isWinterSeason(state.day) && nextRandom(state) < 0.7) return;
  const plans = planTrade(state, r, ship, city);
  if (!plans.length) {
    if (city !== r.home && nextRandom(state) < 0.5) sail(state, ship, city, r.home);
    return;
  }
  const plan = plans[Math.floor(nextRandom(state) * Math.min(plans.length, 4))];
  const stock = state.markets[city][plan.good];
  const cost = buyCost(city, plan.good, stock, plan.qty);
  r.money -= cost;
  state.markets[city][plan.good] = stock - plan.qty;
  addGoods(ship, plan.good, plan.qty, cost);
  sail(state, ship, city, plan.to);
}

function sail(state: GameState, ship: Ship, from: CityId, to: CityId): void {
  const days = Math.ceil(findRoute(from, to).distance / (SHIP_TYPES[ship.type].speed * (isWinterSeason(state.day) ? 0.8 : 1))) + 1;
  ship.location = { kind: "sea", from, to, departDay: state.day, arriveDay: state.day + days };
}

function rivalIntrigue(state: GameState, r: Rival): void {
  const p = state.player;
  const competition = p.rank >= r.rank ? 1.5 : 1;
  const chance = r.malice * 0.006 * (1 + r.grudge / 40) * competition;
  if (nextRandom(state) >= chance) return;
  const inPort = state.ships.filter((s) => s.location.kind === "port");
  if (inPort.length && nextRandom(state) < 0.4) {
    const ship = pick(state, inPort);
    ship.condition = Math.max(5, ship.condition - randInt(state, 20, 40));
    log(state, "warning", `Die „${ship.name}“ ist im Hafen leckgeschlagen – jemand hat sich nachts am Rumpf zu schaffen gemacht. Man munkelt, das Haus ${r.family} stecke dahinter.`);
  } else {
    const loss = randInt(state, 3, 7);
    changeReputation(state, -loss);
    log(state, "warning", `Böse Zungen behaupten, das Haus ${p.familyName} fälsche seine Gewichte. Die Leute vom Haus ${r.family} lachen am lautesten (−${loss} Ansehen).`);
  }
  r.grudge = Math.max(0, r.grudge - 15);
}

function rivalElections(state: GameState, r: Rival): void {
  const d = dateOf(state.day);
  if (d.month !== 2 || d.day < 22 || d.day > 28) return;
  if (state.flags.includes(`wahl-${r.id}-${d.year}`)) return;
  state.flags.push(`wahl-${r.id}-${d.year}`);
  if (r.rank === 2 && r.reputation >= 35 && r.reputation + nextRandom(state) * 16 > 38 + nextRandom(state) * 16) {
    r.rank = 3;
    log(state, "politics", `${r.head} vom Haus ${r.family} wurde in den Rat gewählt.`);
  } else if (r.rank === 3 && r.reputation >= 58 && nextRandom(state) < 0.35) {
    r.rank = 4;
    log(state, "politics", `${r.head} vom Haus ${r.family} ist neuer Bürgermeister.`);
  }
}

/** Die Rivalen sind mächtig, aber nicht unschlagbar */
export const RIVAL_REP_CAP = 82;

export function weeklyRivals(state: GameState): void {
  for (const r of state.rivals) {
    for (const ship of r.ships) rivalShipTurn(state, r, ship);
    r.money -= r.ships.length * SHIP_TYPES.kogge.wages;
    // Wachstum
    // Wachstum mit Maß: alle zwei Jahre höchstens ein weiteres Schiff, maximal drei
    const allowed = Math.min(3, 1 + Math.floor((state.day - state.stats.startDay) / 730));
    if (r.money > 3500 && r.ships.length < allowed) {
      r.money -= SHIP_TYPES.kogge.price;
      const ship = newRivalShip(state, r);
      r.ships.push(ship);
      log(state, "news", `Das Haus ${r.family} lässt in ${CITY_BY_ID[r.home].name} eine neue Kogge vom Stapel: die „${ship.name}“.`);
    }
    // Großer Reichtum fließt in Landgüter, Renten und Kirchenstiftungen
    if (r.money > 25000) {
      r.money -= Math.round((r.money - 25000) * 0.01);
      r.reputation = Math.min(RIVAL_REP_CAP, r.reputation + 0.02);
    }
    // Stiftungen und Gastmähler – seltener, als man denkt
    if (r.money > 6000 && nextRandom(state) < 0.03) {
      r.money -= 500;
      r.reputation = Math.min(RIVAL_REP_CAP, r.reputation + 3);
    }
    // Ansehen wächst mit dem Vermögen, verblasst aber wie beim Spieler über einem Sockel
    r.reputation = Math.min(RIVAL_REP_CAP, r.reputation + 0.03 + Math.min(0.06, Math.max(0, r.money) / 600000));
    const floor = 5 + r.rank * 4;
    if (r.reputation > floor) r.reputation -= (r.reputation - floor) * 0.004;
    if (r.rank >= 3) r.reputation = Math.min(RIVAL_REP_CAP, r.reputation + 0.06 * (r.rank - 2));
    if (r.rank === 0 && r.reputation >= 12 && r.money > 2000) {
      r.rank = 1;
      r.money -= 400;
    } else if (r.rank === 1 && r.reputation >= 30 && r.money > 6000) {
      r.rank = 2;
      r.money -= 2000;
      log(state, "politics", `${r.head} vom Haus ${r.family} wird in die Zirkelgesellschaft aufgenommen.`);
    }
    rivalElections(state, r);
    rivalIntrigue(state, r);
    r.grudge = Math.max(0, r.grudge - 0.5);
    // Not: Schiff verkaufen statt untergehen
    if (r.money < -300) {
      const idle = r.ships.find((s) => s.location.kind === "port" && holdTotal(s) === 0);
      if (idle && r.ships.length > 1) {
        r.ships = r.ships.filter((s) => s !== idle);
        r.money += 900;
        log(state, "news", `Das Haus ${r.family} muss die „${idle.name}“ verkaufen – die Geschäfte laufen schlecht.`);
      } else {
        r.money += 800;
        r.reputation = Math.max(0, r.reputation - 5);
      }
    }
  }
}

export function rivalWorth(r: Rival): number {
  return Math.round(r.money + r.ships.reduce((s, x) => s + SHIP_TYPES[x.type].price * 0.6 + Object.values(x.cost).reduce((a, b) => a + (b ?? 0), 0), 0));
}
