// Phase 2: Kontore (Lager in fremden Städten) und Betriebe.
import { CITY_BY_ID, GOOD_BY_ID, SHIP_TYPES, type CityId, type GoodId, type ShipTypeId } from "./data";
import { monthOf } from "./calendar";
import {
  addGoods, book, fail, holdTotal, log, nextId, ok, removeGoods,
  type GameState, type Kontor, type Result, type Workshop, type WorkshopType,
} from "./state";

export const WORKER_WAGE = 3;
export const MAX_WORKERS = 8;
export const KONTOR_EXPANSION = { capacity: 60, price: 500 };

export function kontorPrice(city: CityId): number {
  return [0, 900, 1400, 2000][CITY_BY_ID[city].size];
}

export const START_KONTOR_CAPACITY = 60;
export const NEW_KONTOR_CAPACITY = 60;

export interface WorkshopSpec {
  type: WorkshopType;
  name: string;
  price: number;
  input?: { good: GoodId; qty: number };
  output: { good: GoodId; qty: number };
  /** Produktionsdurchgänge je Arbeiter und Woche */
  ratePerWorker: number;
  cities: CityId[];
  /** nur in diesen Monaten tätig */
  months?: number[];
  description: string;
}

export const WORKSHOPS: Record<WorkshopType, WorkshopSpec> = {
  brauerei: {
    type: "brauerei", name: "Brauhaus", price: 900,
    input: { good: "getreide", qty: 2 }, output: { good: "bier", qty: 3 }, ratePerWorker: 0.25,
    cities: ["luebeck", "hamburg", "wismar", "rostock", "bremen", "danzig"],
    description: "Aus zwei Last Korn werden drei Last Hopfenbier.",
  },
  weberei: {
    type: "weberei", name: "Webstube", price: 1400,
    input: { good: "wolle", qty: 1 }, output: { good: "tuch", qty: 1 }, ratePerWorker: 0.25,
    cities: ["bruegge", "london", "luebeck", "danzig"],
    description: "Weber verarbeiten englische Wolle zu Tuch.",
  },
  vitte: {
    type: "vitte", name: "Vitte auf Schonen", price: 600,
    input: { good: "salz", qty: 1 }, output: { good: "hering", qty: 2 }, ratePerWorker: 0.4,
    cities: ["skanoer"], months: [8, 9, 10],
    description: "Eine Fischerbude auf Schonen. Nur zur Heringszeit (August bis Oktober) wird gefangen und eingesalzen.",
  },
  holzhof: {
    type: "holzhof", name: "Holzhof", price: 700,
    output: { good: "holz", qty: 3 }, ratePerWorker: 0.4,
    cities: ["danzig", "riga", "stockholm"],
    description: "Holzfäller und Teerschweler im Hinterland liefern Bauholz, Pech und Teer.",
  },
  hammerwerk: {
    type: "hammerwerk", name: "Hammerwerk", price: 1200,
    input: { good: "holz", qty: 2 }, output: { good: "eisen", qty: 1 }, ratePerWorker: 0.35,
    cities: ["stockholm"],
    description: "Mit Holzkohle wird schwedisches Erz zu Osemund-Eisen geschmiedet.",
  },
};

export function workshopValue(w: Workshop): number {
  return Math.round(WORKSHOPS[w.type].price * 0.6);
}

export function kontorValue(k: Kontor): number {
  const base = k.city === "luebeck" ? 1500 : kontorPrice(k.city);
  const extra = ((k.capacity - NEW_KONTOR_CAPACITY) / KONTOR_EXPANSION.capacity) * KONTOR_EXPANSION.price;
  return Math.round((base + Math.max(0, extra)) * 0.7);
}

export function kontorFree(k: Kontor): number {
  return k.capacity - holdTotal(k);
}

export function newKontor(city: CityId, capacity: number): Kontor {
  return { city, capacity, cargo: {}, cost: {}, workshops: [] };
}

/** Ist jemand vor Ort (Schiff im Hafen oder Kontor)? */
export function hasPresence(state: GameState, city: CityId): boolean {
  return !!state.kontore[city] || state.ships.some((s) => s.location.kind === "port" && s.location.city === city);
}

export function buyKontor(state: GameState, city: CityId): Result {
  if (state.kontore[city]) return fail(`Du hast in ${CITY_BY_ID[city].name} bereits ein Kontor.`);
  if (!hasPresence(state, city)) return fail(`Um in ${CITY_BY_ID[city].name} ein Haus zu kaufen, muss eines deiner Schiffe dort liegen.`);
  const price = kontorPrice(city);
  if (state.player.money < price) return fail(`Ein Kontorhaus in ${CITY_BY_ID[city].name} kostet ${price} Mark.`);
  book(state, "immobilien", -price);
  state.kontore[city] = newKontor(city, NEW_KONTOR_CAPACITY);
  log(state, "story", `In ${CITY_BY_ID[city].name} erwirbt das Haus ${state.player.familyName} ein Kontor mit Speicher. Ein Faktor führt dort fortan die Geschäfte.`);
  return ok(`Kontor in ${CITY_BY_ID[city].name} für ${price} Mark erworben.`);
}

export function expandKontor(state: GameState, city: CityId): Result {
  const k = state.kontore[city];
  if (!k) return fail("Dort hast du kein Kontor.");
  if (state.player.money < KONTOR_EXPANSION.price) return fail(`Der Anbau kostet ${KONTOR_EXPANSION.price} Mark.`);
  book(state, "immobilien", -KONTOR_EXPANSION.price);
  k.capacity += KONTOR_EXPANSION.capacity;
  log(state, "trade", `Der Speicher in ${CITY_BY_ID[city].name} wird um ${KONTOR_EXPANSION.capacity} Last erweitert.`);
  return ok(`Speicher erweitert – jetzt ${k.capacity} Last.`);
}

/** Ware zwischen Schiff und Kontor im selben Hafen umladen */
export function transfer(state: GameState, shipId: number, good: GoodId, qty: number, toKontor: boolean): Result {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship || ship.location.kind !== "port") return fail("Das Schiff liegt nicht im Hafen.");
  const k = state.kontore[ship.location.city];
  if (!k) return fail("In diesem Hafen hast du kein Kontor.");
  const from = toKontor ? ship : k;
  const to = toKontor ? k : ship;
  const space = toKontor ? kontorFree(k) : shipFree(ship.type, holdTotal(ship));
  const q = Math.min(Math.floor(qty), from.cargo[good] ?? 0, space);
  if (q <= 0) return fail(toKontor ? "Im Speicher ist kein Platz." : "Im Laderaum ist kein Platz.");
  const cost = removeGoods(from, good, q);
  addGoods(to, good, q, cost);
  return ok(`${q} Last ${GOOD_BY_ID[good].name} ${toKontor ? "eingelagert" : "an Bord genommen"}.`);
}

function shipFree(type: ShipTypeId, load: number): number {
  return SHIP_TYPES[type].capacity - load;
}

export function buildWorkshop(state: GameState, city: CityId, type: WorkshopType): Result {
  const k = state.kontore[city];
  const spec = WORKSHOPS[type];
  if (!k) return fail("Ein Betrieb braucht ein Kontor in derselben Stadt.");
  if (!spec.cities.includes(city)) return fail(`In ${CITY_BY_ID[city].name} kann man kein ${spec.name} betreiben.`);
  if (k.workshops.length >= 3) return fail("Mehr als drei Betriebe kann ein Faktor nicht beaufsichtigen.");
  if (state.player.money < spec.price) return fail(`${spec.name} kostet ${spec.price} Mark.`);
  book(state, "immobilien", -spec.price);
  k.workshops.push({ id: nextId(state), type, workers: 0, progress: 0 });
  log(state, "story", `In ${CITY_BY_ID[city].name} wird ein ${spec.name} erworben. Nun gilt es, Gesellen zu finden.`);
  return ok(`${spec.name} in ${CITY_BY_ID[city].name} erworben – stelle Arbeiter ein.`);
}

export function setWorkers(state: GameState, city: CityId, workshopId: number, workers: number): Result {
  const w = state.kontore[city]?.workshops.find((x) => x.id === workshopId);
  if (!w) return fail("Diesen Betrieb gibt es nicht.");
  w.workers = Math.max(0, Math.min(MAX_WORKERS, Math.round(workers)));
  return ok(`${WORKSHOPS[w.type].name}: ${w.workers} Arbeiter.`);
}

export function sellWorkshop(state: GameState, city: CityId, workshopId: number): Result {
  const k = state.kontore[city];
  const w = k?.workshops.find((x) => x.id === workshopId);
  if (!k || !w) return fail("Diesen Betrieb gibt es nicht.");
  const value = workshopValue(w);
  book(state, "immobilien", value);
  k.workshops = k.workshops.filter((x) => x !== w);
  log(state, "trade", `${WORKSHOPS[w.type].name} in ${CITY_BY_ID[city].name} für ${value} Mark verkauft.`);
  return ok(`Verkauft für ${value} Mark.`);
}

export function weeklyWorkshopWages(state: GameState): number {
  let sum = 0;
  for (const k of Object.values(state.kontore)) for (const w of k!.workshops) sum += w.workers * WORKER_WAGE;
  return sum;
}

/** Wochenproduktion aller Betriebe */
export function runProduction(state: GameState): void {
  const month = monthOf(state.day);
  for (const k of Object.values(state.kontore)) {
    if (!k) continue;
    for (const w of k.workshops) {
      const spec = WORKSHOPS[w.type];
      if (w.workers <= 0) continue;
      book(state, "produktion", -w.workers * WORKER_WAGE);
      if (w.closedUntil && w.closedUntil > state.day) continue;
      if (spec.months && !spec.months.includes(month)) {
        w.progress = 0;
        continue;
      }
      w.progress += w.workers * spec.ratePerWorker;
      let made = 0;
      let lacking: string | undefined;
      while (w.progress >= 1) {
        if (spec.input && (k.cargo[spec.input.good] ?? 0) < spec.input.qty) {
          lacking = `es fehlt an ${GOOD_BY_ID[spec.input.good].name}`;
          break;
        }
        if (kontorFree(k) + (spec.input?.qty ?? 0) < spec.output.qty) {
          lacking = "der Speicher ist voll";
          break;
        }
        let inputCost = 0;
        if (spec.input) inputCost = removeGoods(k, spec.input.good, spec.input.qty);
        // Einstandswert der Erzeugnisse: Rohstoff + anteiliger Lohn
        const wageShare = (w.workers * WORKER_WAGE) / Math.max(1, w.workers * spec.ratePerWorker);
        addGoods(k, spec.output.good, spec.output.qty, inputCost + wageShare);
        w.progress -= 1;
        made += spec.output.qty;
      }
      if (lacking) {
        w.progress = Math.min(w.progress, 1);
        if (!w.idle) log(state, "warning", `${spec.name} in ${CITY_BY_ID[k.city].name} steht still – ${lacking}.`);
        w.idle = true;
      } else if (made > 0) {
        w.idle = false;
      }
    }
  }
}
