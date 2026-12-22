import { describe, expect, it } from "vitest";
import {
  advanceCampaign, answerLetter, chapterOf, closeLetter, finishChapter, letterChoices, letterDef, openDebt, openLetter, payDebt, visibleGoals, weeksLeft,
} from "../src/engine/campaign/campaign";
import { KAPITEL_1_SCHULDEN } from "../src/engine/campaign/kapitel1";
import { PERSONS } from "../src/engine/campaign/personen";
import { newCampaign, toFreeGame } from "../src/engine/campaign/start";
import { deserialize, endWeek, serialize, type GameState } from "../src/engine/game";
import { takeScenes } from "../src/engine/scenes";
import { portraitUrl, letterHtml, letterPicture } from "../src/ui/letters";
import { PICTURES } from "../src/ui/pictures";
import { chapterEndHtml, questsHtml, trackerHtml } from "../src/ui/quests";
import { SCENES } from "../src/ui/scenes";

const TOTAL = Object.values(KAPITEL_1_SCHULDEN).reduce((a, b) => a + b, 0);
const start = (seed = 7, gender: "m" | "f" = "m") => newCampaign("Gesche", "Holste", seed, gender);

/** beantwortet alle offenen Briefe; `pick` wählt die Antwort */
function read(s: GameState, pick: Record<string, string> = {}): void {
  for (let l = openLetter(s); l; l = openLetter(s)) {
    const cs = letterChoices(s, l.id);
    if (cs.length) expect(answerLetter(s, l.id, pick[l.id] ?? cs[0].id).ok, l.id).toBe(true);
    expect(closeLetter(s, l.id).ok).toBe(true);
    advanceCampaign(s, false);
  }
}
function weeks(s: GameState, n: number, pick: Record<string, string> = {}): void {
  for (let i = 0; i < n && s.campaign!.status === "laufend"; i++) {
    s.player.money = Math.max(s.player.money, 4000);
    endWeek(s);
    read(s, pick);
  }
}
const ids = (s: GameState) => s.campaign!.letters.map((l) => l.id);
const moor = (s: GameState, city: "stralsund" | "danzig") => (s.ships[0].location = { kind: "port", city });

describe("Kampagne, Kapitel 1", () => {
  it("beginnt mit Testament, Gläubigern und Schulden im Vermögen", () => {
    const s = start();
    expect(ids(s)).toEqual(["testament", "glaeubiger"]);
    expect(takeScenes(s).map((c) => c.id)).toEqual(["k1-auftakt"]);
    expect(openDebt(s)).toBe(TOTAL);
    expect(weeksLeft(s)).toBeGreaterThan(80);
    expect(deserialize(serialize(s))!.campaign).toEqual(s.campaign);
  });

  it("stellt höchstens einen Brief je Woche zu und verlangt eine Antwort", () => {
    const s = start();
    read(s);
    for (let i = 0; i < 20; i++) {
      const before = s.campaign!.letters.length;
      endWeek(s);
      expect(s.campaign!.letters.length - before).toBeLessThanOrEqual(1);
      const l = openLetter(s);
      if (l && letterChoices(s, l.id).length) expect(closeLetter(s, l.id).ok).toBe(false);
      s.player.money = 4000;
      read(s);
    }
  });

  it("nimmt Teilzahlungen an und schließt erst nach der letzten Mark ab", () => {
    const s = start();
    read(s);
    s.player.money = 5000;
    expect(payDebt(s, "stenvort", 500).ok).toBe(true);
    expect(openDebt(s)).toBe(TOTAL - 500);
    expect(finishChapter(s).ok).toBe(false);
    for (const d of s.campaign!.debts) payDebt(s, d.id, 99999);
    expect(s.player.money).toBe(5000 - TOTAL);
    advanceCampaign(s, false);
    expect(ids(s)).toContain("quittung");
    expect(finishChapter(s).ok).toBe(true);
    expect(s.campaign!.status).toBe("geschafft");
    expect(takeScenes(s).map((c) => c.id)).toContain("k1-gerettet");
  });

  it("zahlt nie mehr, als in der Truhe liegt", () => {
    const s = start();
    s.player.money = 50;
    expect(payDebt(s, "hospital", 100).ok).toBe(false);
    expect(openDebt(s)).toBe(TOTAL);
  });

  it("führt die Spur über Stralsund und Tymme nach Danzig", () => {
    const s = start();
    read(s);
    weeks(s, 16);
    expect(visibleGoals(s).some((g) => g.id === "seite")).toBe(true);
    expect(ids(s)).not.toContain("stadtschreiber");
    moor(s, "stralsund");
    weeks(s, 1);
    expect(ids(s)).toContain("stadtschreiber");
    weeks(s, 3);
    expect(ids(s)).toContain("tymme");
    moor(s, "danzig");
    weeks(s, 3);
    expect(ids(s)).toContain("diele");
    expect(s.campaign!.goals).toContain("seite");
  });

  it("wer Tymme verprellt, wird vor der Sabotage nicht gewarnt", () => {
    const loyal = start();
    read(loyal);
    weeks(loyal, 62, { heuer: "zahlen" });
    expect(ids(loyal)).toContain("kai");
    const cold = start();
    read(cold);
    weeks(cold, 62, { heuer: "warten" });
    expect(ids(cold)).toContain("loecher");
    expect(ids(cold)).not.toContain("kai");
  });

  it("die bestrittene Forderung kostet Ansehen, nicht Silber", () => {
    const s = start();
    read(s);
    weeks(s, 18, { seilerin: "bestreiten" });
    expect(s.campaign!.debts.find((d) => d.id === "geseke")!.amount).toBe(0);
    expect(s.campaign!.paid).toBe(0);
    expect(s.campaign!.facts).toContain("geseke-betrogen");
  });

  it("schlägt zu Neujahr ein Zehntel auf und endet zu Martini ohne Zahlung", () => {
    const s = start();
    read(s);
    weeks(s, 41);
    expect(s.campaign!.debts.find((d) => d.id === "stenvort")!.amount).toBe(KAPITEL_1_SCHULDEN.stenvort * 1.1);
    weeks(s, 60);
    expect(s.campaign!.status).toBe("gescheitert");
    expect(s.day).toBeGreaterThan(chapterOf(s)!.deadline);
    expect(chapterEndHtml(s)).toContain("Kapitel wiederholen");
  });

  it("bietet einmal Rettung an, wenn kein Silber und keine Ware mehr da ist", () => {
    const s = start();
    read(s);
    s.ships[0].cargo = {};
    s.player.money = 60;
    endWeek(s);
    expect(ids(s)).toContain("erspartes");
  });

  it("die Hauptfigur stirbt nicht zufällig, und die „Sünte Marie“ sinkt nicht", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = start(seed, "f");
      read(s);
      for (let w = 0; w < 80; w++) {
        const ship = s.ships[0];
        ship.condition = 16;
        if (ship.location.kind === "port") ship.location = { kind: "sea", from: "luebeck", to: "danzig", departDay: s.day - 60, arriveDay: s.day + 3 };
        weeks(s, 1);
      }
      expect(s.ships[0].name).toBe("Sünte Marie");
      expect(s.player.generation).toBe(1);
      expect(s.gameOver).toBeUndefined();
    }
  });

  it("alle Briefe, Bilder und Texte sind vollständig", () => {
    const s = start();
    const chapter = chapterOf(s)!;
    for (const id of Object.keys(chapter.letters)) {
      const def = letterDef(s, id)!;
      expect(PERSONS[def.from]).toBeDefined();
      expect(portraitUrl(def.from), def.from).not.toBe("");
      expect(PICTURES[letterPicture(id)]).toBeDefined();
      const html = letterHtml(s, { id, day: s.day, text: def.body(s) });
      expect(html, id).not.toMatch(/undefined|NaN|\[object/);
      for (const c of letterChoices(s, id)) expect(c.outcome(s).length).toBeGreaterThan(40);
    }
    for (const id of ["k1-auftakt", "k1-seite", "k1-gerettet", "k1-verloren"] as const) {
      for (const shot of SCENES[id].shots) expect(shot.text({ haus: "Holste", name: "Gesche", seite: "" })).not.toMatch(/undefined/);
    }
    for (const html of [questsHtml(s), trackerHtml(s)]) expect(html).not.toMatch(/undefined|NaN/);
  });

  it("lässt sich als freies Spiel weiterführen, ohne die Kampagne zu verändern", () => {
    const s = start();
    const free = toFreeGame(s)!;
    expect(free.campaign).toBeUndefined();
    expect(s.campaign).toBeDefined();
    expect(endWeek(free).ok).toBe(true);
  });
});
