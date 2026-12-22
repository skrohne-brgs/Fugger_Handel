// Beginn der Kampagne und der Wechsel ins freie Spiel.
import { dateOf, formatDate, monthOf } from "../calendar";
import { CITIES } from "../data";
import { marketMultiplier, skipHistory } from "../events";
import { FEMALE_NAMES, generateSuitors, MALE_NAMES } from "../family";
import { deserialize, newGame, observe, serialize } from "../game";
import { netWorth } from "../finance";
import { driftMarkets, initialMarkets } from "../market";
import { gauss, nextRandom, pick } from "../rng";
import { cue } from "../scenes";
import { ageOf, log, type GameState, type Gender } from "../state";
import { chapterByNumber, chapterOf, freshCampaign } from "./campaign";
import { deliver, KAPITEL_1_SCHULDEN, KAPITEL_1_SILBER } from "./kapitel1";

export function newCampaign(firstName: string, familyName: string, seed = Date.now(), gender: Gender = "m"): GameState {
  const s = newGame(firstName, familyName, seed, gender);
  s.journal = [];
  s.scenes = [];
  s.player.money = KAPITEL_1_SILBER;
  s.campaign = freshCampaign(1, s.day);
  s.campaign.debts = Object.entries(KAPITEL_1_SCHULDEN).map(([id, amount]) => ({ id, amount }));
  s.stats.startWorth = netWorth(s);
  cue(s, "k1-auftakt", { name: `${firstName} ${familyName}`, haus: familyName });
  log(s, "story", `${firstName} ${familyName} tritt das Erbe des Oheims Bertram an: das Kontor in der Mengstraße, die alte Kogge „Sünte Marie“, zehn Last Salz – und seine Schulden.`);
  log(s, "chronicle", "Der Krieg mit dem Dänenkönig ist so gut wie vorüber. In Stralsund verhandeln die Ratssendboten der Städte über den Frieden.");
  deliver(s, "testament");
  deliver(s, "glaeubiger");
  return s;
}

// ---------------------------------------------------------------- Zeitsprung

/**
 * Jahre vergehen, ohne dass sie gespielt werden: Das Haus läuft weiter, Kinder werden geboren,
 * Kredite abgelöst, und alle Schiffe liegen wieder in Lübeck.
 */
export function passTime(s: GameState, toDay: number): void {
  const p = s.player;
  const years = Math.max(0, (toDay - s.day) / 365);
  const gain = Math.round(years * Math.min(900, Math.max(120, netWorth(s) * 0.05)));
  p.money += gain - s.loans.reduce((a, l) => a + l.principal, 0);
  s.loans = [];
  s.trials = [];
  p.candidacy = undefined;
  p.votesBought = 0;
  p.donationsThisYear = 0;
  p.lastFeastDay = Math.min(p.lastFeastDay, toDay - 84);

  // Kinder kommen auch in den Jahren zur Welt, die niemand erzählt
  const mother = p.gender === "f" ? p.birthDay : p.spouse?.birthDay;
  if (p.spouse && mother !== undefined) {
    for (let day = s.day + 300; day < toDay; day += 365) {
      const age = Math.floor((day - mother) / 365);
      if (age >= 42 || p.children.length >= 4 || nextRandom(s) > 0.35) continue;
      const gender: Gender = nextRandom(s) < 0.5 ? "m" : "f";
      const names = (gender === "m" ? MALE_NAMES : FEMALE_NAMES).filter((n) => !p.children.some((c) => c.name === n));
      p.children.push({ name: pick(s, names), gender, birthDay: day });
    }
  }

  s.day = toDay;
  s.ledger = { year: dateOf(toDay).year, entries: {} };
  s.lastLedger = undefined;
  for (const ship of s.ships) {
    ship.location = { kind: "port", city: "luebeck" };
    ship.condition = Math.max(90, ship.condition);
    ship.guards = 0;
    delete ship.layupUntil;
  }
  for (const k of Object.values(s.kontore)) for (const w of k?.workshops ?? []) delete w.closedUntil;
  for (const r of s.rivals) {
    r.grudge = Math.round(r.grudge / 2);
    r.money = Math.min(20000, Math.max(1500, r.money + Math.round(years * 400)));
    r.reputation = Math.min(65, r.reputation + years * 2);
    if (years > 3) r.rank = Math.max(r.rank, 2);
    for (const ship of r.ships) Object.assign(ship, { location: { kind: "port", city: r.home }, cargo: {}, cost: {}, condition: 95, layupUntil: undefined });
  }
  skipHistory(s);
  s.effects = s.effects.filter((e) => e.until > toDay);
  if (!p.spouse) generateSuitors(s);
}

/** Preise neu einpendeln, wenn Jahre vergangen sind und die Lage sich geändert hat */
function settleMarkets(s: GameState): void {
  s.markets = initialMarkets(monthOf(s.day), () => gauss(s));
  for (let i = 0; i < 8; i++) driftMarkets(s.markets, monthOf(s.day), () => gauss(s), (c, g) => marketMultiplier(s, c, g));
  for (const c of CITIES) if (s.kontore[c.id] || c.id === "luebeck") observe(s, c.id);
}

/** Das nächste Kapitel beginnt mit allem, was das Haus bis hierher erworben hat. */
export function nextChapter(from: GameState): GameState | undefined {
  const s = deserialize(serialize(from));
  const next = s?.campaign && s.campaign.status === "geschafft" ? chapterByNumber(s.campaign.chapter + 1) : undefined;
  if (!s?.campaign || !next) return undefined;
  passTime(s, next.start);
  Object.assign(s.campaign, { chapter: next.number, status: "laufend", startDay: s.day, debts: [], paid: 0, tally: {}, delivered: {} });
  s.scenes = [];
  next.begin?.(s);
  settleMarkets(s);
  s.stats.startWorth = netWorth(s);
  log(s, "chronicle", `${formatDate(s.day)}: Das ${["", "erste", "zweite", "dritte", "vierte", "fünfte", "sechste"][next.number]} Kapitel beginnt. ${s.player.firstName} ${s.player.familyName} ist ${ageOf(s, s.player.birthDay)} Jahre alt.`);
  cue(s, next.opening, { haus: s.player.familyName, name: s.player.firstName });
  return s;
}

export function hasNextChapter(s: GameState): boolean {
  return chapterByNumber((chapterOf(s)?.number ?? 99) + 1) !== undefined;
}

/** Eine Kopie des Spielstands ohne Kampagne – zum Weiterspielen ohne Aufträge */
export function toFreeGame(s: GameState): GameState | undefined {
  const copy = deserialize(serialize(s));
  if (!copy) return undefined;
  delete copy.campaign;
  copy.scenes = [];
  copy.flags = copy.flags.filter((f) => f !== "sieg-gefeiert");
  return copy;
}
