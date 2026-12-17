// Spielzustand und alle Spielaktionen. Reine Logik ohne Oberfläche –
// die UI ruft diese Funktionen auf und zeichnet danach neu.
import { dateOf, dayNumberOf, formatDate, isWinterSeason, monthOf } from "./calendar";
import { FIXED_DAYS, MONTH_FLAVOR, RUMOR_SOURCES, SHIP_NAMES } from "./chronicle";
import {
  CITIES, CITY_BY_ID, GOODS, GOOD_BY_ID, SHIP_TYPES,
  type CityId, type GoodId, type ShipTypeId,
} from "./data";
import {
  buyCost, driftMarkets, initialMarkets, midPrice, sellRevenue, supplyLabel,
  unitBuyPrice, unitSellPrice, type Markets,
} from "./market";
import { gauss, nextRandom, pick, randInt } from "./rng";
import { findRoute } from "./routes";

export const SAVE_VERSION = 1;
export const HOME_CITY: CityId = "luebeck";

export type Location =
  | { kind: "port"; city: CityId }
  | { kind: "sea"; from: CityId; to: CityId; departDay: number; arriveDay: number; icebound?: boolean };

export interface Ship {
  id: number;
  name: string;
  type: ShipTypeId;
  /** Ladung in Last */
  cargo: Partial<Record<GoodId, number>>;
  /** Einstandskosten der Ladung (für Ø-Einkaufspreis) */
  cost: Partial<Record<GoodId, number>>;
  /** Zustand 0–100 */
  condition: number;
  location: Location;
}

export interface PriceInfo {
  day: number;
  buy: Record<GoodId, number>;
  sell: Record<GoodId, number>;
  supply: Record<GoodId, string>;
}

export type JournalKind = "story" | "trade" | "voyage" | "news" | "warning" | "chronicle";

export interface JournalEntry {
  day: number;
  kind: JournalKind;
  text: string;
}

export interface GameState {
  version: number;
  rng: number;
  day: number;
  player: { firstName: string; familyName: string; money: number };
  ships: Ship[];
  markets: Markets;
  /** Zuletzt bekannte Preise je Stadt (Kenntnis durch eigene Schiffe & Kontor) */
  knowledge: Partial<Record<CityId, PriceInfo>>;
  journal: JournalEntry[];
  nextShipId: number;
  stats: { voyages: number; bought: number; sold: number; startWorth: number };
  /** bereits erreichte Vermögensstufen */
  milestones: number[];
  gameOver?: string;
}

export interface Result {
  ok: boolean;
  message: string;
}

const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });

// ---------------------------------------------------------------- Neues Spiel

export const START_DAY = dayNumberOf(1370, 4, 1);

export function newGame(firstName: string, familyName: string, seed = Date.now()): GameState {
  const state: GameState = {
    version: SAVE_VERSION,
    rng: seed >>> 0,
    day: START_DAY,
    player: { firstName, familyName, money: 1000 },
    ships: [],
    markets: {} as Markets,
    knowledge: {},
    journal: [],
    nextShipId: 1,
    stats: { voyages: 0, bought: 0, sold: 0, startWorth: 0 },
    milestones: [],
  };
  state.markets = initialMarkets(monthOf(state.day), () => gauss(state));
  // Einige Wochen vorlaufen lassen, damit die Märkte nicht im Lehrbuch-Gleichgewicht starten
  for (let i = 0; i < 6; i++) driftMarkets(state.markets, monthOf(state.day), () => gauss(state));

  const ship: Ship = {
    id: state.nextShipId++,
    name: "Sünte Marie",
    type: "kogge",
    cargo: { salz: 10 },
    cost: { salz: 10 * 18 },
    condition: 80,
    location: { kind: "port", city: HOME_CITY },
  };
  state.ships.push(ship);
  observe(state, HOME_CITY);
  state.stats.startWorth = netWorth(state);

  log(state, "story", `${firstName} ${familyName} tritt das Erbe des Oheims an: das Kontor in der Mengstraße, die alte Kogge „Sünte Marie“ mit zehn Last Lüneburger Salz an Bord und 1000 Mark Silber.`);
  log(state, "chronicle", "Der Krieg mit dem Dänenkönig ist so gut wie vorüber. In Stralsund verhandeln die Ratssendboten der Städte über den Frieden.");
  return state;
}

// ---------------------------------------------------------------- Hilfen

export function log(state: GameState, kind: JournalKind, text: string): void {
  state.journal.push({ day: state.day, kind, text });
  if (state.journal.length > 400) state.journal.splice(0, state.journal.length - 400);
}

export function shipById(state: GameState, id: number): Ship | undefined {
  return state.ships.find((s) => s.id === id);
}

export function cargoTotal(ship: Ship): number {
  return Object.values(ship.cargo).reduce((a, b) => a + (b ?? 0), 0);
}

export function freeSpace(ship: Ship): number {
  return SHIP_TYPES[ship.type].capacity - cargoTotal(ship);
}

export function isFrozen(city: CityId, day: number): boolean {
  return CITY_BY_ID[city].iceMonths?.includes(monthOf(day)) ?? false;
}

export function avgCost(ship: Ship, good: GoodId): number | undefined {
  const q = ship.cargo[good] ?? 0;
  if (q <= 0) return undefined;
  return Math.round((ship.cost[good] ?? 0) / q);
}

export function travelDays(ship: Ship, to: CityId, day: number): number {
  if (ship.location.kind !== "port") return 0;
  const route = findRoute(ship.location.city, to);
  const winter = isWinterSeason(day) ? 0.8 : 1;
  return Math.ceil(route.distance / (SHIP_TYPES[ship.type].speed * winter)) + 1;
}

export function shipValue(ship: Ship): number {
  return Math.round(SHIP_TYPES[ship.type].price * 0.6 * (ship.condition / 100));
}

export function netWorth(state: GameState): number {
  let worth = state.player.money;
  for (const s of state.ships) {
    worth += shipValue(s);
    for (const g of GOODS) worth += s.cost[g.id] ?? 0;
  }
  return Math.round(worth);
}

export function weeklyWages(state: GameState): number {
  return state.ships.reduce((sum, s) => sum + SHIP_TYPES[s.type].wages, 0);
}

/** Preise einer Stadt notieren (eigene Anwesenheit) */
export function observe(state: GameState, city: CityId): void {
  const buy = {} as Record<GoodId, number>;
  const sell = {} as Record<GoodId, number>;
  const supply = {} as Record<GoodId, string>;
  for (const g of GOODS) {
    const stock = state.markets[city][g.id];
    buy[g.id] = stock >= 1 ? unitBuyPrice(city, g.id, stock) : 0;
    sell[g.id] = unitSellPrice(city, g.id, stock);
    supply[g.id] = supplyLabel(city, g.id, stock);
  }
  state.knowledge[city] = { day: state.day, buy, sell, supply };
}

/** Städte, in denen wir gerade Augen und Ohren haben */
export function presentCities(state: GameState): Set<CityId> {
  const set = new Set<CityId>([HOME_CITY]);
  for (const s of state.ships) if (s.location.kind === "port") set.add(s.location.city);
  return set;
}

// ---------------------------------------------------------------- Handel

function requirePort(state: GameState, shipId: number): Ship | Result {
  const ship = shipById(state, shipId);
  if (!ship) return fail("Dieses Schiff gibt es nicht.");
  if (ship.location.kind !== "port") return fail(`Die „${ship.name}“ ist auf See.`);
  if (state.gameOver) return fail("Das Spiel ist zu Ende.");
  return ship;
}

export function buy(state: GameState, shipId: number, good: GoodId, qty: number): Result {
  const ship = requirePort(state, shipId);
  if ("ok" in ship) return ship;
  if (ship.location.kind !== "port") return fail("Auf See.");
  const city = ship.location.city;
  qty = Math.floor(qty);
  if (qty <= 0) return fail("Nichts zu kaufen.");
  const stock = state.markets[city][good];
  if (qty > Math.floor(stock)) return fail(`So viel ${GOOD_BY_ID[good].name} ist in ${CITY_BY_ID[city].name} nicht zu haben.`);
  if (qty > freeSpace(ship)) return fail(`Im Laderaum der „${ship.name}“ ist nur Platz für ${freeSpace(ship)} Last.`);
  const cost = buyCost(city, good, stock, qty);
  if (cost > state.player.money) return fail(`Dafür reicht dein Silber nicht (${cost} Mark).`);
  state.player.money -= cost;
  state.markets[city][good] = stock - qty;
  ship.cargo[good] = (ship.cargo[good] ?? 0) + qty;
  ship.cost[good] = (ship.cost[good] ?? 0) + cost;
  state.stats.bought += cost;
  observe(state, city);
  log(state, "trade", `In ${CITY_BY_ID[city].name} ${qty} Last ${GOOD_BY_ID[good].name} für ${cost} Mark gekauft.`);
  return ok(`${qty} Last ${GOOD_BY_ID[good].name} für ${cost} Mark gekauft.`);
}

export function sell(state: GameState, shipId: number, good: GoodId, qty: number): Result {
  const ship = requirePort(state, shipId);
  if ("ok" in ship) return ship;
  if (ship.location.kind !== "port") return fail("Auf See.");
  const city = ship.location.city;
  qty = Math.floor(qty);
  const have = ship.cargo[good] ?? 0;
  if (qty <= 0 || have <= 0) return fail("Nichts zu verkaufen.");
  qty = Math.min(qty, have);
  const stock = state.markets[city][good];
  const revenue = sellRevenue(city, good, stock, qty);
  const costShare = Math.round(((ship.cost[good] ?? 0) * qty) / have);
  state.player.money += revenue;
  state.markets[city][good] = stock + qty;
  ship.cargo[good] = have - qty;
  ship.cost[good] = (ship.cost[good] ?? 0) - costShare;
  if (ship.cargo[good] === 0) {
    delete ship.cargo[good];
    delete ship.cost[good];
  }
  state.stats.sold += revenue;
  observe(state, city);
  const profit = revenue - costShare;
  const profitText = profit >= 0 ? `Gewinn ${profit} Mark` : `Verlust ${-profit} Mark`;
  log(state, "trade", `In ${CITY_BY_ID[city].name} ${qty} Last ${GOOD_BY_ID[good].name} für ${revenue} Mark verkauft (${profitText}).`);
  return ok(`${qty} Last ${GOOD_BY_ID[good].name} für ${revenue} Mark verkauft – ${profitText}.`);
}

// ---------------------------------------------------------------- Schiffe

export function setSail(state: GameState, shipId: number, to: CityId): Result {
  const ship = requirePort(state, shipId);
  if ("ok" in ship) return ship;
  if (ship.location.kind !== "port") return fail("Auf See.");
  const from = ship.location.city;
  if (from === to) return fail("Das Schiff liegt bereits dort.");
  if (isFrozen(from, state.day)) return fail(`Der Hafen von ${CITY_BY_ID[from].name} ist zugefroren. Die „${ship.name}“ kommt nicht los.`);
  if (isFrozen(to, state.day)) return fail(`Der Hafen von ${CITY_BY_ID[to].name} ist zugefroren.`);
  if (ship.condition < 15) return fail(`Die „${ship.name}“ ist zu leck für eine Seereise. Lass sie auf einer Werft ausbessern.`);
  const days = travelDays(ship, to, state.day);
  ship.location = { kind: "sea", from, to, departDay: state.day, arriveDay: state.day + days };
  state.stats.voyages++;
  const winter = isWinterSeason(state.day) ? " Trotz der Winterzeit – Gott schütze die Mannschaft!" : "";
  log(state, "voyage", `Die „${ship.name}“ läuft von ${CITY_BY_ID[from].name} nach ${CITY_BY_ID[to].name} aus. Erwartete Ankunft: ${formatDate(state.day + days)}.${winter}`);
  return ok(`Die „${ship.name}“ hat Segel gesetzt – Ankunft in etwa ${days} Tagen.`);
}

export function repairCost(ship: Ship): number {
  return Math.round((100 - ship.condition) * SHIP_TYPES[ship.type].price * 0.004);
}

export function repair(state: GameState, shipId: number): Result {
  const ship = requirePort(state, shipId);
  if ("ok" in ship) return ship;
  if (ship.location.kind !== "port") return fail("Auf See.");
  const city = CITY_BY_ID[ship.location.city];
  if (!city.shipyard) return fail(`${city.name} hat keine Werft.`);
  if (ship.condition >= 100) return fail("Das Schiff ist in bestem Zustand.");
  const cost = repairCost(ship);
  if (cost > state.player.money) return fail(`Die Ausbesserung kostet ${cost} Mark – so viel hast du nicht.`);
  state.player.money -= cost;
  ship.condition = 100;
  log(state, "trade", `Die „${ship.name}“ wurde in ${city.name} für ${cost} Mark kalfatert und ausgebessert.`);
  return ok(`Ausgebessert für ${cost} Mark.`);
}

export function suggestShipName(state: GameState): string {
  const used = new Set(state.ships.map((s) => s.name));
  const free = SHIP_NAMES.filter((n) => !used.has(n));
  return free.length ? pick(state, free) : `Sünte Marie ${state.nextShipId}`;
}

export function buyShip(state: GameState, city: CityId, type: ShipTypeId, name?: string): Result {
  if (state.gameOver) return fail("Das Spiel ist zu Ende.");
  const c = CITY_BY_ID[city];
  if (!c.shipyard) return fail(`${c.name} hat keine Werft.`);
  if (!presentCities(state).has(city)) return fail(`Du hast in ${c.name} niemanden, der den Kauf abwickelt.`);
  const t = SHIP_TYPES[type];
  if (state.player.money < t.price) return fail(`Eine ${t.name} kostet ${t.price} Mark.`);
  state.player.money -= t.price;
  const shipName = (name ?? "").trim() || suggestShipName(state);
  state.ships.push({
    id: state.nextShipId++, name: shipName, type, cargo: {}, cost: {}, condition: 100,
    location: { kind: "port", city },
  });
  log(state, "story", `Auf der Werft in ${c.name} wird die ${t.name} „${shipName}“ für ${t.price} Mark erworben und auf ihren Namen getauft.`);
  return ok(`Die ${t.name} „${shipName}“ gehört nun dir.`);
}

export function renameShip(state: GameState, shipId: number, name: string): Result {
  const ship = shipById(state, shipId);
  if (!ship) return fail("Dieses Schiff gibt es nicht.");
  const n = name.trim();
  if (!n) return fail("Ein Schiff braucht einen Namen.");
  ship.name = n.slice(0, 40);
  return ok(`Das Schiff heißt nun „${ship.name}“.`);
}

// ---------------------------------------------------------------- Wochenablauf

/** Vermögensstufen – Vorboten des gesellschaftlichen Aufstiegs (Phase 4) */
export const MILESTONES: { worth: number; text: string }[] = [
  { worth: 2500, text: "Auf dem Markt grüßen dich die Krämer nun mit gezogenem Hut. Das Haus {family} ist wieder wer." },
  { worth: 5000, text: "In der Schiffergesellschaft spricht man von dir. Ein Ratsherr hat sich nach deinem Befinden erkundigt." },
  { worth: 10000, text: "Die Zirkelgesellschaft, der vornehmste Kreis der Stadt, lädt dich zu ihrem Gelage. Man munkelt, du könntest bald im Rat sitzen." },
  { worth: 25000, text: "Dein Name hat Gewicht von Brügge bis Nowgorod. Selbst auf dem Hansetag fällt er." },
];

export function nextMilestone(state: GameState): number | undefined {
  return MILESTONES.find((m) => !state.milestones.includes(m.worth))?.worth;
}

function checkMilestones(state: GameState): void {
  const worth = netWorth(state);
  for (const m of MILESTONES) {
    if (worth >= m.worth && !state.milestones.includes(m.worth)) {
      state.milestones.push(m.worth);
      log(state, "story", m.text.replace("{family}", state.player.familyName));
    }
  }
}

function arrive(state: GameState, ship: Ship): void {
  if (ship.location.kind !== "sea") return;
  const { to, from, departDay } = ship.location;
  const days = state.day - departDay;
  // Unwetter: im Winter deutlich gefährlicher
  const risk = (days / 7) * (isWinterSeason(state.day) ? 0.07 : 0.015);
  if (nextRandom(state) < risk) {
    const damage = randInt(state, 15, 35);
    ship.condition = Math.max(0, ship.condition - damage);
    if (ship.condition <= 0) {
      state.ships = state.ships.filter((s) => s.id !== ship.id);
      log(state, "warning", `Schreckliche Kunde: Die „${ship.name}“ ist auf der Fahrt von ${CITY_BY_ID[from].name} nach ${CITY_BY_ID[to].name} im Sturm gesunken – mit Mann und Ladung.`);
      return;
    }
    const lost: string[] = [];
    for (const g of GOODS) {
      const q = ship.cargo[g.id] ?? 0;
      if (q <= 0) continue;
      const loss = Math.floor(q * (0.1 + nextRandom(state) * 0.3));
      if (loss <= 0) continue;
      const share = Math.round(((ship.cost[g.id] ?? 0) * loss) / q);
      ship.cargo[g.id] = q - loss;
      ship.cost[g.id] = (ship.cost[g.id] ?? 0) - share;
      if (ship.cargo[g.id] === 0) {
        delete ship.cargo[g.id];
        delete ship.cost[g.id];
      }
      lost.push(`${loss} Last ${g.name}`);
    }
    const lostText = lost.length ? ` Über Bord gegangen: ${lost.join(", ")}.` : "";
    log(state, "warning", `Die „${ship.name}“ geriet in schweres Wetter und erreicht ${CITY_BY_ID[to].name} beschädigt (Zustand ${ship.condition}).${lostText}`);
  } else {
    log(state, "voyage", `Die „${ship.name}“ hat in ${CITY_BY_ID[to].name} festgemacht.`);
  }
  // Verschleiß
  ship.condition = Math.max(1, ship.condition - Math.ceil(days / 6));
  ship.location = { kind: "port", city: to };
  observe(state, to);
}

function processDay(state: GameState): void {
  const d = dateOf(state.day);

  if (d.day === 1) {
    log(state, "chronicle", pick(state, MONTH_FLAVOR[d.month]));
    const freezing = CITIES.filter((c) => c.iceMonths?.includes(d.month) && !c.iceMonths.includes(((d.month + 10) % 12) + 1));
    const thawing = CITIES.filter((c) => c.iceMonths?.includes(((d.month + 10) % 12) + 1) && !c.iceMonths.includes(d.month));
    if (freezing.length) log(state, "warning", `Das Eis schließt die Häfen von ${freezing.map((c) => c.name).join(", ")}.`);
    if (thawing.length) log(state, "news", `Das Eis ist gebrochen: ${thawing.map((c) => c.name).join(", ")} ${thawing.length > 1 ? "sind" : "ist"} wieder zu erreichen.`);
  }
  for (const f of FIXED_DAYS) {
    if (f.month === d.month && f.day === d.day && (f.year === undefined || f.year === d.year)) log(state, "chronicle", f.text);
  }

  for (const ship of [...state.ships]) {
    const loc = ship.location;
    if (loc.kind !== "sea" || loc.arriveDay > state.day) continue;
    if (isFrozen(loc.to, state.day)) {
      if (!loc.icebound) log(state, "warning", `Die „${ship.name}“ liegt vor ${CITY_BY_ID[loc.to].name} im Eis fest und muss auf Tauwetter warten.`);
      loc.icebound = true;
      loc.arriveDay = state.day + 1;
      continue;
    }
    arrive(state, ship);
  }
}

function weeklyRumor(state: GameState): void {
  if (nextRandom(state) > 0.6) return;
  const present = presentCities(state);
  const candidates: { city: CityId; good: GoodId; dear: boolean }[] = [];
  for (const c of CITIES) {
    if (present.has(c.id)) continue;
    for (const g of GOODS) {
      const ratio = midPrice(c.id, g.id, state.markets[c.id][g.id]) / g.base;
      if (ratio > 1.6) candidates.push({ city: c.id, good: g.id, dear: true });
      else if (ratio < 0.55) candidates.push({ city: c.id, good: g.id, dear: false });
    }
  }
  if (!candidates.length) return;
  const r = pick(state, candidates);
  const otherCities = CITIES.filter((c) => c.id !== r.city);
  const source = pick(state, RUMOR_SOURCES).replace("{from}", pick(state, otherCities).name);
  const city = CITY_BY_ID[r.city].name;
  const good = GOOD_BY_ID[r.good].name;
  const what = r.dear
    ? `in ${city} sei ${good} knapp – man zahle dort gutes Silber dafür`
    : `in ${city} gebe es ${good} im Überfluss, zu Spottpreisen`;
  log(state, "news", `${source}, ${what}.`);
}

/** Eine Woche vergeht. */
export function endWeek(state: GameState): Result {
  if (state.gameOver) return fail("Das Spiel ist zu Ende.");
  for (let i = 0; i < 7; i++) {
    state.day++;
    processDay(state);
  }
  const wages = weeklyWages(state);
  state.player.money -= wages;
  driftMarkets(state.markets, monthOf(state.day), () => gauss(state));
  for (const city of presentCities(state)) observe(state, city);
  weeklyRumor(state);
  checkMilestones(state);

  if (state.player.money < 0) {
    log(state, "warning", `Die Heuer für die Schiffsleute (${wages} Mark) konnte nicht voll bezahlt werden. Deine Kasse steht bei ${state.player.money} Mark – Gläubiger werden unruhig.`);
    if (state.player.money < -500) {
      state.gameOver = "Bankrott. Die Gläubiger lassen das Kontor versiegeln, die Schiffe werden versteigert.";
      log(state, "warning", state.gameOver);
    }
  }
  if (state.ships.length === 0 && state.player.money < SHIP_TYPES.schnigge.price) {
    state.gameOver = "Ohne Schiff und ohne Silber ist der Handel am Ende. Das Haus muss aufgegeben werden.";
    log(state, "warning", state.gameOver);
  }
  return ok(formatDate(state.day));
}

// ---------------------------------------------------------------- Speichern

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(json: string): GameState | undefined {
  try {
    const s = JSON.parse(json) as GameState;
    if (s.version !== SAVE_VERSION || !s.player || !s.markets) return undefined;
    return s;
  } catch {
    return undefined;
  }
}
