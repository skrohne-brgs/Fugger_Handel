// Kleine Werkzeuge, mit denen alle Kapitel ihre Geschichte erzählen.
import { dayNumberOf } from "../calendar";
import { SHIP_TYPES, type CityId, type GoodId } from "../data";
import { SHIP_NAMES } from "../chronicle";
import { log, nextId, type ActiveEffect, type GameState, type Ship } from "../state";
import type { Letter } from "./types";

/** Alle Briefe aller Kapitel; wird beim Laden von campaign.ts gefüllt */
export const LETTER_BOOK: Record<string, Letter> = {};

export const has = (s: GameState, ...facts: string[]) => facts.some((f) => s.campaign!.facts.includes(f));
export const learn = (s: GameState, fact: string) => {
  if (!has(s, fact)) s.campaign!.facts.push(fact);
};
export const happened = (s: GameState, beat: string) => s.campaign!.beats.includes(beat);
export const done = (s: GameState, goal: string) => s.campaign!.goals.includes(goal);
export const since = (s: GameState, y: number, m: number, d: number) => s.day >= dayNumberOf(y, m, d);
/** Gelesen, beantwortet und weggelegt */
export const answered = (s: GameState, id: string) => s.campaign!.letters.some((l) => l.id === id && l.closed);
/** Vor wie vielen Tagen kam dieser Brief? */
export const age = (s: GameState, id: string) => s.day - (s.campaign!.letters.find((l) => l.id === id)?.day ?? s.day);
export const inPort = (s: GameState, city: CityId) => s.ships.some((x) => x.location.kind === "port" && x.location.city === city);
export const present = (s: GameState, city: CityId) => inPort(s, city) || s.kontore[city] !== undefined;
export const sir = (s: GameState) => `${s.player.gender === "f" ? "Frau" : "Herr"} ${s.player.familyName}`;
/** je nach gewählter Hauptfigur */
export const mf = (s: GameState, m: string, f: string) => (s.player.gender === "f" ? f : m);

export function deliver(s: GameState, id: string): void {
  s.campaign!.letters.push({ id, day: s.day, text: LETTER_BOOK[id].body(s) });
}

export function grudge(s: GameState, family: string, by: number): void {
  const r = s.rivals.find((x) => x.family === family);
  if (r) r.grudge = Math.max(0, Math.min(100, r.grudge + by));
}

export const tymmeStays = (s: GameState) => !has(s, "tymme-entlassen");

/** verkaufte Menge einer Ware seit Beginn des Kapitels, ohne Schonen selbst */
export const sold = (s: GameState, good: GoodId) => s.campaign!.tally?.[good] ?? 0;
export function count(s: GameState, key: string, by: number): void {
  const t = (s.campaign!.tally ??= {});
  t[key] = (t[key] ?? 0) + by;
}

export function effect(s: GameState, e: Omit<ActiveEffect, "id">): void {
  s.effects = s.effects.filter((x) => x.kind !== e.kind);
  s.effects.push({ ...e, id: nextId(s) });
}

/** Mindestausstattung zu Beginn eines Kapitels: Niemand soll an alten Sünden scheitern */
export function ensure(s: GameState, money: number, ships: number): void {
  if (s.player.money < money) s.player.money = money;
  while (s.ships.length < ships) {
    const used = new Set(s.ships.map((x) => x.name));
    const name = SHIP_NAMES.find((n) => !used.has(n)) ?? "Sünte Gertrud";
    const ship: Ship = {
      id: nextId(s), name, type: "kogge", cargo: {}, cost: {}, condition: 95, guards: 0,
      location: { kind: "port", city: "luebeck" },
    };
    s.ships.push(ship);
    log(s, "story", `Zum Haus gehört nun auch die ${SHIP_TYPES.kogge.name} „${name}“.`);
  }
}
