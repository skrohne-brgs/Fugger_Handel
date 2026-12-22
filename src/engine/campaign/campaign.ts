// Ablauf der Kampagne: stellt Briefe zu, prüft Ziele und Fristen, wertet Entscheidungen aus.
import { CITY_BY_ID, GOOD_BY_ID, type CityId, type GoodId } from "../data";
import { book, fail, log, ok, removeGoods, type GameState, type Hold, type Result } from "../state";
import { LETTER_BOOK } from "./hilfen";
import { KAPITEL_1 } from "./kapitel1";
import { KAPITEL_2 } from "./kapitel2";
import { KAPITEL_3 } from "./kapitel3";
import { KAPITEL_4 } from "./kapitel4";
import { KAPITEL_5 } from "./kapitel5";
import { KAPITEL_6 } from "./kapitel6";
import type { Campaign, Chapter, Choice, Goal, Letter, LetterRecord } from "./types";

export const CHAPTERS: Chapter[] = [KAPITEL_1, KAPITEL_2, KAPITEL_3, KAPITEL_4, KAPITEL_5, KAPITEL_6];
for (const c of CHAPTERS) Object.assign(LETTER_BOOK, c.letters);

export function chapterByNumber(n: number): Chapter | undefined {
  return CHAPTERS.find((c) => c.number === n);
}

export function chapterOf(s: GameState): Chapter | undefined {
  return s.campaign && CHAPTERS.find((c) => c.number === s.campaign!.chapter);
}

export function freshCampaign(chapter: number, day: number): Campaign {
  return { chapter, status: "laufend", startDay: day, debts: [], paid: 0, letters: [], facts: [], goals: [], beats: [] };
}

// ---------------------------------------------------------------- Briefe

export function letterDef(s: GameState, id: string): Letter | undefined {
  // auch Briefe aus früheren Kapiteln bleiben lesbar
  return s.campaign ? LETTER_BOOK[id] : undefined;
}

/** Der älteste Brief, der noch auf dem Tisch liegt */
export function openLetter(s: GameState): LetterRecord | undefined {
  return s.campaign?.letters.find((l) => !l.closed);
}

export function letterChoices(s: GameState, id: string): Choice[] {
  return letterDef(s, id)?.choices?.(s) ?? [];
}

export function answerLetter(s: GameState, id: string, choiceId: string): Result {
  const record = s.campaign?.letters.find((l) => l.id === id);
  const choice = letterChoices(s, id).find((c) => c.id === choiceId);
  if (!record || !choice) return fail("Dieser Brief liegt nicht vor dir.");
  if (record.choice) return fail("Das ist bereits entschieden.");
  const cost = choice.cost ?? 0;
  if (cost > 0 && s.player.money < cost) return fail(`Dafür brauchst du ${cost} Mark.`);
  if (cost > 0) book(s, "sonstiges", -cost);
  record.choice = choice.id;
  choice.effect?.(s);
  record.outcome = choice.outcome(s);
  log(s, "story", record.outcome);
  return ok(choice.label);
}

export function closeLetter(s: GameState, id: string): Result {
  const record = s.campaign?.letters.find((l) => l.id === id);
  if (!record) return fail("Diesen Brief gibt es nicht.");
  if (!record.choice && letterChoices(s, id).length) return fail("Hier wird eine Antwort erwartet.");
  record.closed = true;
  return ok("");
}

// ---------------------------------------------------------------- Schulden

export function openDebt(s: GameState): number {
  return s.campaign?.debts.reduce((a, d) => a + d.amount, 0) ?? 0;
}

export function payDebt(s: GameState, id: string, amount: number): Result {
  const debt = s.campaign?.debts.find((d) => d.id === id);
  if (!debt || debt.amount <= 0) return fail("Diese Schuld ist nicht offen.");
  if (s.campaign!.status !== "laufend" || s.gameOver) return fail("Das Kapitel ist zu Ende.");
  const sum = Math.min(debt.amount, Math.floor(amount));
  if (sum <= 0) return fail("Nichts zu zahlen.");
  if (sum > s.player.money) return fail(`So viel Silber liegt nicht in der Truhe (${sum} Mark).`);
  book(s, "kredite", -sum);
  debt.amount -= sum;
  s.campaign!.paid += sum;
  const name = chapterOf(s)?.creditors[id]?.name ?? id;
  log(s, "trade", debt.amount > 0
    ? `${sum} Mark an ${name} gezahlt. Es bleiben ${debt.amount} Mark.`
    : `${sum} Mark an ${name} gezahlt. Diese Schuld des Oheims ist getilgt.`);
  return ok(debt.amount > 0 ? `${sum} Mark gezahlt.` : "Diese Schuld ist getilgt.");
}

// ---------------------------------------------------------------- Ziele

export function visibleGoals(s: GameState): Goal[] {
  return chapterOf(s)?.goals.filter((g) => g.visible?.(s) ?? true) ?? [];
}

export function goalDone(s: GameState, id: string): boolean {
  return s.campaign?.goals.includes(id) ?? false;
}

/** Zählt nur, was schon im Auftragsbuch steht – Entscheidungen bringen neue Hauptziele */
export function mainGoalsDone(s: GameState): boolean {
  const main = visibleGoals(s).filter((g) => g.main);
  return main.length > 0 && main.every((g) => goalDone(s, g.id));
}

function reached(s: GameState, g: Goal): boolean {
  if (g.delivery && deliveredQty(s, g.id) < g.delivery.qty) return false;
  return g.done?.(s) ?? g.delivery !== undefined;
}

/** Wie oft kann die Woche noch beendet werden, bevor die Frist verstreicht? */
export function weeksLeft(s: GameState): number {
  const c = chapterOf(s);
  return c ? Math.max(0, Math.floor((c.deadline - s.day) / 7)) : 0;
}

function settleGoals(s: GameState): void {
  for (const g of visibleGoals(s)) {
    if (goalDone(s, g.id) || !reached(s, g)) continue;
    s.campaign!.goals.push(g.id);
    g.reward?.give(s);
    log(s, "story", `Auftrag erfüllt: ${g.title}.${g.reward ? ` (${g.reward.text})` : ""}`);
  }
}

// ---------------------------------------------------------------- Lieferungen

export function deliveredQty(s: GameState, goalId: string): number {
  return s.campaign?.delivered?.[goalId] ?? 0;
}

/** Eigene Laderäume am Ort: erst die Schiffe, dann der Speicher */
function holdsAt(s: GameState, city: CityId): Hold[] {
  const ships: Hold[] = s.ships.filter((x) => x.location.kind === "port" && x.location.city === city);
  const kontor = s.kontore[city];
  return kontor ? [...ships, kontor] : ships;
}

export function availableAt(s: GameState, city: CityId, good: GoodId): number {
  return holdsAt(s, city).reduce((a, h) => a + (h.cargo[good] ?? 0), 0);
}

export function deliverGoods(s: GameState, goalId: string): Result {
  const goal = visibleGoals(s).find((g) => g.id === goalId);
  const d = goal?.delivery;
  if (!s.campaign || !goal || !d || s.campaign.status !== "laufend" || s.gameOver) return fail("Hier wird nichts erwartet.");
  const open = d.qty - deliveredQty(s, goalId);
  const qty = Math.min(open, availableAt(s, d.city, d.good));
  if (open <= 0) return fail("Alles ist schon geliefert.");
  if (qty <= 0) return fail(`In ${CITY_BY_ID[d.city].name} hast du kein${d.good === "pelze" ? "e" : ""} ${GOOD_BY_ID[d.good].name} liegen.`);
  let left = qty;
  for (const h of holdsAt(s, d.city)) {
    const take = Math.min(left, h.cargo[d.good] ?? 0);
    if (take > 0) removeGoods(h, d.good, take);
    left -= take;
  }
  const sum = qty * d.pay;
  if (sum) book(s, "verkauf", sum);
  (s.campaign.delivered ??= {})[goalId] = deliveredQty(s, goalId) + qty;
  const rest = open - qty;
  log(s, "trade", `${qty} Last ${GOOD_BY_ID[d.good].name} an ${d.to} übergeben${sum ? ` und ${sum} Mark erhalten` : ""}.${rest ? ` Es fehlen noch ${rest}.` : ""}`);
  return ok(`${qty} Last ${GOOD_BY_ID[d.good].name} abgeliefert${rest ? `, es fehlen noch ${rest}` : ""}.`);
}

// ---------------------------------------------------------------- Ablauf

/**
 * Bringt die Geschichte voran. Nach jeder Handlung treten nur sofortige Wendepunkte ein,
 * zum Wochenwechsel höchstens ein weiterer – damit nie ein Stapel Briefe auf einmal kommt.
 */
export function advanceCampaign(s: GameState, weekly: boolean): void {
  const c = s.campaign;
  const chapter = chapterOf(s);
  if (!c || !chapter || c.status !== "laufend" || s.gameOver) return;
  if (weekly) chapter.weekly?.(s);
  settleGoals(s);
  let told = false;
  for (const b of chapter.beats) {
    if (c.beats.includes(b.id) || (!b.instant && (!weekly || told)) || !b.when(s)) continue;
    c.beats.push(b.id);
    b.run(s);
    if (!b.instant) told = true;
  }
  if (s.day > chapter.deadline) {
    if (mainGoalsDone(s)) finishChapter(s);
    else {
      c.status = "gescheitert";
      chapter.onFail(s);
    }
  }
}

export function finishChapter(s: GameState): Result {
  const chapter = chapterOf(s);
  if (!s.campaign || !chapter || s.campaign.status !== "laufend") return fail("Hier gibt es nichts abzuschließen.");
  if (!mainGoalsDone(s)) return fail("Das Hauptziel ist noch offen.");
  s.campaign.status = "geschafft";
  chapter.onWin(s);
  return ok(`Kapitel ${chapter.number} abgeschlossen.`);
}
