// Zentrale Typen des Spielstands und kleine Hilfen, die alle Module teilen.
import type { SceneCue } from "./scenes";
import type { CityId, GoodId, ShipTypeId } from "./data";
import type { Markets } from "./market";
import type { Campaign } from "./campaign/types";

export const SAVE_VERSION = 2;
export const HOME_CITY: CityId = "luebeck";

export type Gender = "m" | "f";

export type Location =
  | { kind: "port"; city: CityId }
  | { kind: "sea"; from: CityId; to: CityId; departDay: number; arriveDay: number; icebound?: boolean };

/** Alles, was Waren aufnimmt: Schiffsladeraum oder Kontorlager */
export interface Hold {
  cargo: Partial<Record<GoodId, number>>;
  /** Einstandskosten der Ware (für Ø-Einkaufspreis) */
  cost: Partial<Record<GoodId, number>>;
}

export interface Ship extends Hold {
  id: number;
  name: string;
  type: ShipTypeId;
  /** Zustand 0–100 */
  condition: number;
  /** angeheuerte Bewaffnete gegen Seeräuber */
  guards: number;
  location: Location;
  /** liegt bis zu diesem Tag auf der Werft fest */
  layupUntil?: number;
}

export type WorkshopType = "brauerei" | "weberei" | "vitte" | "holzhof" | "hammerwerk";

export interface Workshop {
  id: number;
  type: WorkshopType;
  workers: number;
  /** angefangene Produktionsdurchgänge */
  progress: number;
  /** stand die Werkstatt in der letzten Woche still? (für Meldungen) */
  idle?: boolean;
  /** Stillstand bis zu diesem Tag (z. B. nach einem Brand) */
  closedUntil?: number;
}

export interface Kontor extends Hold {
  city: CityId;
  capacity: number;
  workshops: Workshop[];
}

export interface PriceInfo {
  day: number;
  buy: Record<GoodId, number>;
  sell: Record<GoodId, number>;
  supply: Record<GoodId, string>;
}

export type JournalKind = "story" | "trade" | "voyage" | "news" | "warning" | "chronicle" | "family" | "politics";

export interface JournalEntry {
  day: number;
  kind: JournalKind;
  text: string;
}

export interface Person {
  name: string;
  gender: Gender;
  birthDay: number;
}

export interface Suitor extends Person {
  id: number;
  family: string;
  city: CityId;
  dowry: number;
  /** nötiges Ansehen für ein Ja */
  prestige: number;
  affection: number;
}

export interface Loan {
  id: number;
  lender: string;
  principal: number;
  /** Zins je Woche, z. B. 0.006 */
  rate: number;
  dueDay: number;
  extended: boolean;
}

export type LedgerCategory =
  | "verkauf" | "einkauf" | "produktion" | "heuer" | "zinsen" | "steuern" | "schiffe"
  | "immobilien" | "gesellschaft" | "familie" | "hinterzimmer" | "kredite" | "sonstiges";

export interface LedgerYear {
  year: number;
  entries: Partial<Record<LedgerCategory, number>>;
}

export interface Trial {
  id: number;
  charge: string;
  /** 1 = leicht, 3 = schwer */
  severity: number;
  courtDay: number;
  bribe: number;
}

export type ElectionOffice = "rat" | "buergermeister" | "hansetag";

export interface ActiveEffect {
  id: number;
  kind: string;
  title: string;
  cities: CityId[];
  /** Waren, deren Gleichgewichtsvorrat verändert wird (leer = alle) */
  goods: GoodId[];
  /** Faktor auf den Gleichgewichtsvorrat (<1 = knapp/teuer, >1 = reichlich/billig) */
  eqMult: number;
  /** Hafen gesperrt? */
  blocked?: boolean;
  /** Seeräubergefahr-Faktor */
  piracy?: number;
  until: number;
}

export interface Rival {
  id: number;
  family: string;
  head: string;
  home: CityId;
  color: string;
  money: number;
  reputation: number;
  rank: number;
  ships: Ship[];
  /** Neigung zu Intrigen 0..1 */
  malice: number;
  /** Groll gegen den Spieler 0..100 – wächst durch Konkurrenz und Anschläge */
  grudge: number;
}

export interface GameState {
  version: number;
  rng: number;
  day: number;
  player: {
    firstName: string;
    familyName: string;
    gender: Gender;
    birthDay: number;
    money: number;
    reputation: number;
    rank: number;
    /** Tag, an dem der jetzige Rang erreicht wurde */
    rankSince: number;
    generation: number;
    spouse?: Person;
    children: Person[];
    /** angemeldete Kandidatur */
    candidacy?: ElectionOffice;
    /** bezahlte Stimmen für die nächste Wahl */
    votesBought: number;
    donationsThisYear: number;
    lastFeastDay: number;
    foundations: string[];
  };
  ships: Ship[];
  kontore: Partial<Record<CityId, Kontor>>;
  markets: Markets;
  /** Zuletzt bekannte Preise je Stadt (Kenntnis durch eigene Schiffe & Kontore) */
  knowledge: Partial<Record<CityId, PriceInfo>>;
  journal: JournalEntry[];
  nextId: number;
  stats: { voyages: number; bought: number; sold: number; startWorth: number; startDay: number };
  milestones: number[];
  loans: Loan[];
  ledger: LedgerYear;
  lastLedger?: LedgerYear;
  suitors: Suitor[];
  trials: Trial[];
  effects: ActiveEffect[];
  rivals: Rival[];
  /** einmalige Ereignisse, die schon geschehen sind */
  flags: string[];
  /** Filmsequenzen, die noch gezeigt werden sollen */
  scenes?: SceneCue[];
  /** gesehene Filmsequenzen – zum Wiedersehen in den „Erinnerungen“ */
  album?: SceneCue[];
  victory?: boolean;
  /** nur in der Kampagne vorhanden */
  campaign?: Campaign;
  gameOver?: string;
}

export interface Result {
  ok: boolean;
  message: string;
}

export const ok = (message: string): Result => ({ ok: true, message });
export const fail = (message: string): Result => ({ ok: false, message });

export function log(state: GameState, kind: JournalKind, text: string): void {
  state.journal.push({ day: state.day, kind, text });
  if (state.journal.length > 500) state.journal.splice(0, state.journal.length - 500);
}

export function nextId(state: GameState): number {
  return state.nextId++;
}

// ---------------------------------------------------------------- Geld & Kontobuch

/** Geld bewegen und im Kontobuch verbuchen (positiv = Einnahme) */
export function book(state: GameState, category: LedgerCategory, amount: number): void {
  const a = Math.round(amount);
  state.player.money += a;
  state.ledger.entries[category] = (state.ledger.entries[category] ?? 0) + a;
}

// ---------------------------------------------------------------- Laderaum

export function holdTotal(h: Hold): number {
  return Object.values(h.cargo).reduce((a, b) => a + (b ?? 0), 0);
}

export function addGoods(h: Hold, good: GoodId, qty: number, cost: number): void {
  h.cargo[good] = (h.cargo[good] ?? 0) + qty;
  h.cost[good] = (h.cost[good] ?? 0) + cost;
}

/** Ware entnehmen; liefert den anteiligen Einstandswert */
export function removeGoods(h: Hold, good: GoodId, qty: number): number {
  const have = h.cargo[good] ?? 0;
  const q = Math.min(qty, have);
  if (q <= 0) return 0;
  const share = Math.round(((h.cost[good] ?? 0) * q) / have);
  h.cargo[good] = have - q;
  h.cost[good] = (h.cost[good] ?? 0) - share;
  if (h.cargo[good] === 0) {
    delete h.cargo[good];
    delete h.cost[good];
  }
  return share;
}

export function avgCost(h: Hold, good: GoodId): number | undefined {
  const q = h.cargo[good] ?? 0;
  if (q <= 0) return undefined;
  return Math.round((h.cost[good] ?? 0) / q);
}

export function ageOf(state: GameState, birthDay: number): number {
  return Math.floor((state.day - birthDay) / 365);
}
