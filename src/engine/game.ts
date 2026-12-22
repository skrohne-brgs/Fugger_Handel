// Spielablauf: neues Spiel, Handel, Schiffe und der Wochenwechsel.
// Die Teilbereiche (Betriebe, Finanzen, Politik, Familie, Ränke, Ereignisse, Rivalen)
// liegen in eigenen Modulen; hier werden sie zusammengeführt.
import { advanceCampaign } from "./campaign/campaign";
import { cue } from "./scenes";
import { dateOf, dayNumberOf, formatDate, isWinterSeason, monthOf } from "./calendar";
import { FIXED_DAYS, MONTH_FLAVOR, RUMOR_SOURCES, SHIP_NAMES } from "./chronicle";
import { CITIES, CITY_BY_ID, GOODS, GOOD_BY_ID, SHIP_TYPES, type CityId, type GoodId, type ShipTypeId } from "./data";
import { checkHistory, isBlocked, marketMultiplier, piracyFactor, weeklyEvents } from "./events";
import { generateSuitors, weeklyFamily } from "./family";
import {
  harborFee, netWorth, rollLedger, runLoans, salesTaxRate, schossAmount, shipValue,
} from "./finance";
import { holdCourt, pirateAttack, weeklyGuardWages } from "./intrigue";
import {
  buyCost, driftMarkets, initialMarkets, midPrice, sellRevenue, supplyLabel,
  unitBuyPrice, unitSellPrice, type Markets,
} from "./market";
import { hasPresence, kontorFree, newKontor, runProduction, START_KONTOR_CAPACITY } from "./production";
import { gauss, nextRandom, pick, randInt } from "./rng";
import { createRivals, rivalArrivals, weeklyRivals } from "./rivals";
import { findRoute } from "./routes";
import { changeReputation, checkElections, weeklyReputation } from "./society";
import {
  addGoods, book, fail, holdTotal, HOME_CITY, log, nextId, ok, removeGoods, SAVE_VERSION,
  type GameState, type Gender, type Hold, type Result, type Ship,
} from "./state";

export * from "./state";
export { netWorth, shipValue } from "./finance";

export const START_DAY = dayNumberOf(1370, 4, 1);

// ---------------------------------------------------------------- Neues Spiel

export function newGame(firstName: string, familyName: string, seed = Date.now(), gender: Gender = "m"): GameState {
  const state: GameState = {
    version: SAVE_VERSION,
    rng: seed >>> 0,
    day: START_DAY,
    player: {
      firstName, familyName, gender, birthDay: START_DAY - 22 * 365 - 100, money: 1000,
      reputation: 8, rank: 0, rankSince: START_DAY, generation: 1, children: [],
      votesBought: 0, donationsThisYear: 0, lastFeastDay: -1000, foundations: [],
    },
    ships: [],
    kontore: {},
    markets: {} as Markets,
    knowledge: {},
    journal: [],
    nextId: 1,
    stats: { voyages: 0, bought: 0, sold: 0, startWorth: 0, startDay: START_DAY },
    milestones: [],
    loans: [],
    ledger: { year: 1370, entries: {} },
    suitors: [],
    trials: [],
    effects: [],
    rivals: [],
    flags: [],
  };
  state.markets = initialMarkets(monthOf(state.day), () => gauss(state));
  for (let i = 0; i < 6; i++) driftMarkets(state.markets, monthOf(state.day), () => gauss(state));

  state.ships.push({
    id: nextId(state), name: "Sünte Marie", type: "kogge",
    cargo: { salz: 10 }, cost: { salz: 10 * 18 }, condition: 80, guards: 0,
    location: { kind: "port", city: HOME_CITY },
  });
  state.kontore[HOME_CITY] = newKontor(HOME_CITY, START_KONTOR_CAPACITY);
  createRivals(state);
  generateSuitors(state);
  observe(state, HOME_CITY);
  state.stats.startWorth = netWorth(state);

  cue(state, "erbe", { name: `${firstName} ${familyName}`, haus: familyName });
  log(state, "story", `${firstName} ${familyName} tritt das Erbe des Oheims an: das Kontor in der Mengstraße, die alte Kogge „Sünte Marie“ mit zehn Last Lüneburger Salz an Bord und 1000 Mark Silber.`);
  log(state, "chronicle", "Der Krieg mit dem Dänenkönig ist so gut wie vorüber. In Stralsund verhandeln die Ratssendboten der Städte über den Frieden.");
  log(state, "politics", `In Lübeck haben die Häuser ${state.rivals.map((r) => r.family).join(", ")} das Sagen unter den jungen Kaufleuten. Sie werden dir nichts schenken.`);
  return state;
}

// ---------------------------------------------------------------- Hilfen

export function shipById(state: GameState, id: number): Ship | undefined {
  return state.ships.find((s) => s.id === id);
}

export const cargoTotal = holdTotal;

export function freeSpace(ship: Ship): number {
  return SHIP_TYPES[ship.type].capacity - holdTotal(ship);
}

export function isFrozen(city: CityId, day: number): boolean {
  return CITY_BY_ID[city].iceMonths?.includes(monthOf(day)) ?? false;
}

export function travelDays(ship: Ship, to: CityId, day: number): number {
  if (ship.location.kind !== "port") return 0;
  const route = findRoute(ship.location.city, to);
  const winter = isWinterSeason(day) ? 0.8 : 1;
  return Math.ceil(route.distance / (SHIP_TYPES[ship.type].speed * winter)) + 1;
}

export function weeklyWages(state: GameState): number {
  return state.ships.reduce((sum, s) => sum + SHIP_TYPES[s.type].wages, 0) + weeklyGuardWages(state);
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

/** Städte, in denen wir gerade Augen und Ohren haben (Schiffe im Hafen, Kontore) */
export function presentCities(state: GameState): Set<CityId> {
  const set = new Set<CityId>(Object.keys(state.kontore) as CityId[]);
  for (const s of state.ships) if (s.location.kind === "port") set.add(s.location.city);
  return set;
}

// ---------------------------------------------------------------- Handel

/** Mit wem wird gehandelt: einem Schiff im Hafen oder einem Kontor */
export type Trader = { kind: "ship"; id: number } | { kind: "kontor"; city: CityId };

interface ResolvedTrader {
  hold: Hold;
  city: CityId;
  space: number;
  label: string;
}

function resolveTrader(state: GameState, t: Trader): ResolvedTrader | Result {
  if (state.gameOver) return fail("Das Spiel ist zu Ende.");
  if (t.kind === "ship") {
    const ship = shipById(state, t.id);
    if (!ship) return fail("Dieses Schiff gibt es nicht.");
    if (ship.location.kind !== "port") return fail(`Die „${ship.name}“ ist auf See.`);
    return { hold: ship, city: ship.location.city, space: freeSpace(ship), label: `der „${ship.name}“` };
  }
  const k = state.kontore[t.city];
  if (!k) return fail("Dort hast du kein Kontor.");
  return { hold: k, city: t.city, space: kontorFree(k), label: `dem Speicher in ${CITY_BY_ID[t.city].name}` };
}

export function traderSpace(state: GameState, t: Trader): number {
  const r = resolveTrader(state, t);
  return "ok" in r ? 0 : r.space;
}

export function buy(state: GameState, t: Trader, good: GoodId, qty: number): Result {
  const r = resolveTrader(state, t);
  if ("ok" in r) return r;
  const { city, hold } = r;
  if (isBlocked(state, city)) return fail(`In ${CITY_BY_ID[city].name} ruht der Handel.`);
  qty = Math.floor(qty);
  if (qty <= 0) return fail("Nichts zu kaufen.");
  const stock = state.markets[city][good];
  if (qty > Math.floor(stock)) return fail(`So viel ${GOOD_BY_ID[good].name} ist in ${CITY_BY_ID[city].name} nicht zu haben.`);
  if (qty > r.space) return fail(`In ${r.label} ist nur Platz für ${r.space} Last.`);
  const cost = buyCost(city, good, stock, qty);
  if (cost > state.player.money) return fail(`Dafür reicht dein Silber nicht (${cost} Mark).`);
  book(state, "einkauf", -cost);
  state.markets[city][good] = stock - qty;
  addGoods(hold, good, qty, cost);
  state.stats.bought += cost;
  observe(state, city);
  log(state, "trade", `In ${CITY_BY_ID[city].name} ${qty} Last ${GOOD_BY_ID[good].name} für ${cost} Mark gekauft.`);
  return ok(`${qty} Last ${GOOD_BY_ID[good].name} für ${cost} Mark gekauft.`);
}

/** Erlös nach Akzise */
export function netSale(state: GameState, city: CityId, good: GoodId, stock: number, qty: number): number {
  const gross = sellRevenue(city, good, stock, qty);
  return Math.round(gross * (1 - salesTaxRate(state, city)));
}

export function sell(state: GameState, t: Trader, good: GoodId, qty: number): Result {
  const r = resolveTrader(state, t);
  if ("ok" in r) return r;
  const { city, hold } = r;
  if (isBlocked(state, city)) return fail(`In ${CITY_BY_ID[city].name} ruht der Handel.`);
  qty = Math.floor(qty);
  const have = hold.cargo[good] ?? 0;
  if (qty <= 0 || have <= 0) return fail("Nichts zu verkaufen.");
  qty = Math.min(qty, have);
  const stock = state.markets[city][good];
  const gross = sellRevenue(city, good, stock, qty);
  const tax = Math.round(gross * salesTaxRate(state, city));
  const costShare = removeGoods(hold, good, qty);
  book(state, "verkauf", gross);
  if (tax) book(state, "steuern", -tax);
  state.markets[city][good] = stock + qty;
  state.stats.sold += gross;
  if (state.campaign && city !== "skanoer") {
    const tally = (state.campaign.tally ??= {});
    tally[good] = (tally[good] ?? 0) + qty;
  }
  observe(state, city);
  const profit = gross - tax - costShare;
  const profitText = profit >= 0 ? `Gewinn ${profit} Mark` : `Verlust ${-profit} Mark`;
  log(state, "trade", `In ${CITY_BY_ID[city].name} ${qty} Last ${GOOD_BY_ID[good].name} für ${gross} Mark verkauft${tax ? `, ${tax} Mark Akzise` : ""} (${profitText}).`);
  return ok(`${qty} Last ${GOOD_BY_ID[good].name} für ${gross - tax} Mark verkauft – ${profitText}.`);
}

// ---------------------------------------------------------------- Schiffe

function requirePort(state: GameState, shipId: number): Ship | Result {
  const ship = shipById(state, shipId);
  if (!ship) return fail("Dieses Schiff gibt es nicht.");
  if (ship.location.kind !== "port") return fail(`Die „${ship.name}“ ist auf See.`);
  if (state.gameOver) return fail("Das Spiel ist zu Ende.");
  return ship;
}

export function sailProblems(state: GameState, ship: Ship, to: CityId): string[] {
  const problems: string[] = [];
  if (ship.location.kind !== "port") return ["Das Schiff ist auf See."];
  const from = ship.location.city;
  if (from === to) problems.push("Das Schiff liegt bereits dort.");
  if (isFrozen(from, state.day)) problems.push(`Der Hafen von ${CITY_BY_ID[from].name} ist zugefroren.`);
  if (isFrozen(to, state.day)) problems.push(`Der Hafen von ${CITY_BY_ID[to].name} ist zugefroren.`);
  const blockedFrom = isBlocked(state, from);
  if (blockedFrom) problems.push(`${blockedFrom.title} – kein Schiff darf auslaufen.`);
  const blockedTo = isBlocked(state, to);
  if (blockedTo) problems.push(`${blockedTo.title} – dort darf niemand anlegen.`);
  if (ship.condition < 15) problems.push("Das Schiff ist zu leck für eine Seereise.");
  return problems;
}

export function setSail(state: GameState, shipId: number, to: CityId): Result {
  const ship = requirePort(state, shipId);
  if ("ok" in ship) return ship;
  if (ship.location.kind !== "port") return fail("Auf See.");
  const problems = sailProblems(state, ship, to);
  if (problems.length) return fail(problems[0]);
  const from = ship.location.city;
  const days = travelDays(ship, to, state.day);
  ship.location = { kind: "sea", from, to, departDay: state.day, arriveDay: state.day + days };
  state.stats.voyages++;
  const winter = isWinterSeason(state.day) ? " Trotz der Winterzeit – Gott schütze die Mannschaft!" : "";
  log(state, "voyage", `Die „${ship.name}“ läuft von ${CITY_BY_ID[from].name} nach ${CITY_BY_ID[to].name} aus. Erwartete Ankunft: ${formatDate(state.day + days)}.${winter}`);
  return ok(`Die „${ship.name}“ hat Segel gesetzt – Ankunft in etwa ${days} Tagen.`);
}

/** Ohne Werft lässt sich ein Schiff nur notdürftig flicken (bis Zustand 50, teurer). */
export const PATCH_LIMIT = 50;
export function repairTarget(ship: Ship): number {
  if (ship.location.kind !== "port") return ship.condition;
  return CITY_BY_ID[ship.location.city].shipyard ? 100 : Math.max(ship.condition, PATCH_LIMIT);
}
export function repairCost(ship: Ship): number {
  const target = repairTarget(ship);
  const yard = ship.location.kind === "port" && CITY_BY_ID[ship.location.city].shipyard;
  return Math.round((target - ship.condition) * SHIP_TYPES[ship.type].price * 0.004 * (yard ? 1 : 1.6));
}

export function repair(state: GameState, shipId: number): Result {
  const ship = requirePort(state, shipId);
  if ("ok" in ship) return ship;
  if (ship.location.kind !== "port") return fail("Auf See.");
  const city = CITY_BY_ID[ship.location.city];
  const target = repairTarget(ship);
  if (ship.condition >= target) {
    return fail(city.shipyard ? "Das Schiff ist in bestem Zustand." : `${city.name} hat keine Werft – mehr als notdürftiges Flicken ist hier nicht möglich.`);
  }
  const cost = repairCost(ship);
  if (cost > state.player.money) return fail(`Die Ausbesserung kostet ${cost} Mark – so viel hast du nicht.`);
  book(state, "schiffe", -cost);
  ship.condition = target;
  if (city.shipyard) {
    log(state, "trade", `Die „${ship.name}“ wurde in ${city.name} für ${cost} Mark kalfatert und ausgebessert.`);
    return ok(`Ausgebessert für ${cost} Mark.`);
  }
  log(state, "trade", `Ohne Werft ließ der Schiffer die „${ship.name}“ in ${city.name} für ${cost} Mark notdürftig abdichten. Für eine gründliche Ausbesserung muss sie in eine Werftstadt.`);
  return ok(`Notdürftig geflickt für ${cost} Mark.`);
}

export function suggestShipName(state: GameState): string {
  const used = new Set(state.ships.map((s) => s.name));
  const free = SHIP_NAMES.filter((n) => !used.has(n));
  return free.length ? pick(state, free) : `Sünte Marie ${state.nextId}`;
}

export function buyShip(state: GameState, city: CityId, type: ShipTypeId, name?: string): Result {
  if (state.gameOver) return fail("Das Spiel ist zu Ende.");
  const c = CITY_BY_ID[city];
  if (!c.shipyard) return fail(`${c.name} hat keine Werft.`);
  if (!hasPresence(state, city)) return fail(`Du hast in ${c.name} niemanden, der den Kauf abwickelt.`);
  const t = SHIP_TYPES[type];
  if (state.player.money < t.price) return fail(`Eine ${t.name} kostet ${t.price} Mark.`);
  book(state, "schiffe", -t.price);
  const shipName = (name ?? "").trim().slice(0, 40) || suggestShipName(state);
  state.ships.push({
    id: nextId(state), name: shipName, type, cargo: {}, cost: {}, condition: 100, guards: 0,
    location: { kind: "port", city },
  });
  cue(state, "stapellauf", { schiff: shipName, typ: t.name, stadt: c.name });
  log(state, "story", `Auf der Werft in ${c.name} wird die ${t.name} „${shipName}“ für ${t.price} Mark erworben und auf ihren Namen getauft.`);
  return ok(`Die ${t.name} „${shipName}“ gehört nun dir.`);
}

export function sellShip(state: GameState, shipId: number): Result {
  const ship = requirePort(state, shipId);
  if ("ok" in ship) return ship;
  if (holdTotal(ship) > 0) return fail("Erst die Ladung löschen.");
  if (state.ships.length === 1) return fail("Das letzte Schiff verkauft ein Kaufmann nicht.");
  const value = shipValue(ship);
  book(state, "schiffe", value);
  state.ships = state.ships.filter((s) => s !== ship);
  log(state, "trade", `Die „${ship.name}“ wird für ${value} Mark verkauft.`);
  return ok(`Verkauft für ${value} Mark.`);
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

/** Vermögensstufen – sie bringen Ansehen */
export const MILESTONES: { worth: number; text: string }[] = [
  { worth: 2500, text: "Auf dem Markt grüßen dich die Krämer nun mit gezogenem Hut. Das Haus {family} ist wieder wer." },
  { worth: 5000, text: "In der Schiffergesellschaft spricht man von dir. Ein Ratsherr hat sich nach deinem Befinden erkundigt." },
  { worth: 10000, text: "Die Zirkelbrüder laden dich zu ihrem Gelage. Man munkelt, du könntest bald im Rat sitzen." },
  { worth: 25000, text: "Dein Name hat Gewicht von Brügge bis Nowgorod. Selbst auf dem Hansetag fällt er." },
  { worth: 50000, text: "Fürsten borgen sich Geld beim Haus {family}. Ein Reichtum, wie ihn Lübeck selten sah." },
];

export function nextMilestone(state: GameState): number | undefined {
  return MILESTONES.find((m) => !state.milestones.includes(m.worth))?.worth;
}

function checkMilestones(state: GameState): void {
  const worth = netWorth(state);
  for (const m of MILESTONES) {
    if (worth >= m.worth && !state.milestones.includes(m.worth)) {
      state.milestones.push(m.worth);
      changeReputation(state, 5);
      log(state, "story", `${m.text.replace("{family}", state.player.familyName)} (+5 Ansehen)`);
    }
  }
}

function arrive(state: GameState, ship: Ship): void {
  if (ship.location.kind !== "sea") return;
  const { to, from, departDay } = ship.location;
  const days = state.day - departDay;
  pirateAttack(state, ship, days, piracyFactor(state, from, to));
  const risk = (days / 7) * (isWinterSeason(state.day) ? 0.07 : 0.015);
  if (nextRandom(state) < risk) {
    const damage = randInt(state, 15, 35);
    ship.condition = Math.max(0, ship.condition - damage);
    // Das erste Schiff der Kampagne trägt die Geschichte: Es kommt an, aber mit leeren Händen
    if (ship.condition <= 0 && state.campaign && ship === state.ships[0]) {
      ship.condition = 22;
      ship.cargo = {};
      ship.cost = {};
      ship.location = { kind: "port", city: to };
      observe(state, to);
      cue(state, "sturm", { schiff: ship.name, nach: CITY_BY_ID[to].name }, true);
      log(state, "warning", `Ohne Mast und mit gebrochenem Ruder treibt die „${ship.name}“ nach ${CITY_BY_ID[to].name}. Die Mannschaft lebt. Die Ladung liegt auf dem Meeresgrund.`);
      return;
    }
    if (ship.condition <= 0) {
      state.ships = state.ships.filter((s) => s.id !== ship.id);
      cue(state, "untergang", { schiff: ship.name, von: CITY_BY_ID[from].name, nach: CITY_BY_ID[to].name });
      log(state, "warning", `Schreckliche Kunde: Die „${ship.name}“ ist auf der Fahrt von ${CITY_BY_ID[from].name} nach ${CITY_BY_ID[to].name} im Sturm gesunken – mit Mann und Ladung.`);
      return;
    }
    const lost: string[] = [];
    for (const g of GOODS) {
      const q = ship.cargo[g.id] ?? 0;
      if (q <= 0) continue;
      const loss = Math.floor(q * (0.1 + nextRandom(state) * 0.3));
      if (loss <= 0) continue;
      removeGoods(ship, g.id, loss);
      lost.push(`${loss} Last ${g.name}`);
    }
    const lostText = lost.length ? ` Über Bord gegangen: ${lost.join(", ")}.` : "";
    cue(state, "sturm", { schiff: ship.name, nach: CITY_BY_ID[to].name }, true);
    log(state, "warning", `Die „${ship.name}“ geriet in schweres Wetter und erreicht ${CITY_BY_ID[to].name} beschädigt (Zustand ${ship.condition}).${lostText}`);
  } else {
    log(state, "voyage", `Die „${ship.name}“ hat in ${CITY_BY_ID[to].name} festgemacht.`);
  }
  ship.condition = Math.max(1, ship.condition - Math.ceil(days / 6));
  ship.location = { kind: "port", city: to };
  book(state, "steuern", -harborFee(ship));
  observe(state, to);
}

function processDay(state: GameState): void {
  const d = dateOf(state.day);

  if (d.month === 1 && d.day === 1) {
    rollLedger(state);
    state.player.donationsThisYear = 0;
    if (!state.player.spouse) generateSuitors(state);
  }
  if (d.day === 1) {
    log(state, "chronicle", pick(state, MONTH_FLAVOR[d.month]));
    const prev = ((d.month + 10) % 12) + 1;
    const freezing = CITIES.filter((c) => c.iceMonths?.includes(d.month) && !c.iceMonths.includes(prev));
    const thawing = CITIES.filter((c) => c.iceMonths?.includes(prev) && !c.iceMonths.includes(d.month));
    if (freezing.length) cue(state, "eis", { orte: freezing.map((c) => c.name).join(", ") }, true);
    if (freezing.length) log(state, "warning", `Das Eis schließt die Häfen von ${freezing.map((c) => c.name).join(", ")}.`);
    if (thawing.length) log(state, "news", `Das Eis ist gebrochen: ${thawing.map((c) => c.name).join(", ")} ${thawing.length > 1 ? "sind" : "ist"} wieder zu erreichen.`);
  }
  for (const f of FIXED_DAYS) {
    if (f.month === d.month && f.day === d.day && (f.year === undefined || f.year === d.year)) log(state, "chronicle", f.text);
  }
  if (d.month === 11 && d.day === 11) {
    const schoss = schossAmount(state);
    book(state, "steuern", -schoss);
    log(state, "trade", `Zu Martini fordert die Kämmerei den Schoß: ${schoss} Mark Steuer auf das Vermögen des Hauses.`);
  }
  checkHistory(state);
  checkElections(state);
  holdCourt(state);

  for (const ship of [...state.ships]) {
    const loc = ship.location;
    if (loc.kind !== "sea" || loc.arriveDay > state.day) continue;
    if (isFrozen(loc.to, state.day)) {
      if (!loc.icebound) log(state, "warning", `Die „${ship.name}“ liegt vor ${CITY_BY_ID[loc.to].name} im Eis fest und muss auf Tauwetter warten.`);
      loc.icebound = true;
      loc.arriveDay = state.day + 1;
      continue;
    }
    if (isBlocked(state, loc.to)) {
      if (!loc.icebound) log(state, "warning", `Die „${ship.name}“ darf ${CITY_BY_ID[loc.to].name} nicht anlaufen und wartet auf Reede.`);
      loc.icebound = true;
      loc.arriveDay = state.day + 1;
      continue;
    }
    arrive(state, ship);
  }
  rivalArrivals(state);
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
  for (let i = 0; i < 7 && !state.gameOver; i++) {
    state.day++;
    processDay(state);
  }
  if (state.gameOver) return ok(formatDate(state.day));
  const wages = weeklyWages(state);
  book(state, "heuer", -wages);
  runProduction(state);
  runLoans(state);
  weeklyEvents(state);
  driftMarkets(state.markets, monthOf(state.day), () => gauss(state), (c, g) => marketMultiplier(state, c, g));
  weeklyRivals(state);
  for (const city of presentCities(state)) observe(state, city);
  weeklyRumor(state);
  weeklyReputation(state);
  weeklyFamily(state);
  checkMilestones(state);

  if (state.player.money < 0 && !state.gameOver) {
    log(state, "warning", `Die Kasse ist leer (${state.player.money} Mark). Löhne und Heuer bleiben unbezahlt – Gläubiger werden unruhig, das Ansehen leidet.`);
    if (state.player.money < -1000) {
      cue(state, "bankrott", { haus: state.player.familyName });
      state.gameOver = "Bankrott. Die Gläubiger lassen das Kontor versiegeln, die Schiffe werden versteigert.";
      log(state, "warning", state.gameOver);
    }
  }
  if (!state.gameOver && state.ships.length === 0 && state.player.money < SHIP_TYPES.schnigge.price) {
    cue(state, "bankrott", { haus: state.player.familyName });
    state.gameOver = "Ohne Schiff und ohne Silber ist der Handel am Ende. Das Haus muss aufgegeben werden.";
    log(state, "warning", state.gameOver);
  }
  advanceCampaign(state, true);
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
