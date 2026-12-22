// Ablauf der Kampagne: stellt Briefe zu, prüft Ziele und Fristen, wertet Entscheidungen aus.
import { book, fail, log, ok, type GameState, type Result } from "../state";
import { KAPITEL_1 } from "./kapitel1";
import type { Campaign, Chapter, Choice, Goal, Letter, LetterRecord } from "./types";

const CHAPTERS: Chapter[] = [KAPITEL_1];

export function chapterOf(s: GameState): Chapter | undefined {
  return s.campaign && CHAPTERS.find((c) => c.number === s.campaign!.chapter);
}

export function freshCampaign(chapter: number, day: number): Campaign {
  return { chapter, status: "laufend", startDay: day, debts: [], paid: 0, letters: [], facts: [], goals: [], beats: [] };
}

// ---------------------------------------------------------------- Briefe

export function letterDef(s: GameState, id: string): Letter | undefined {
  return chapterOf(s)?.letters[id];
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

export function mainGoalsDone(s: GameState): boolean {
  return chapterOf(s)?.goals.every((g) => !g.main || goalDone(s, g.id)) ?? false;
}

/** Wie oft kann die Woche noch beendet werden, bevor die Frist verstreicht? */
export function weeksLeft(s: GameState): number {
  const c = chapterOf(s);
  return c ? Math.max(0, Math.floor((c.deadline - s.day) / 7)) : 0;
}

function settleGoals(s: GameState): void {
  for (const g of visibleGoals(s)) {
    if (goalDone(s, g.id) || !g.done(s)) continue;
    s.campaign!.goals.push(g.id);
    g.reward?.give(s);
    log(s, "story", `Auftrag erfüllt: ${g.title}.${g.reward ? ` (${g.reward.text})` : ""}`);
  }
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
