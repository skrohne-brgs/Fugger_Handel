import { describe, expect, it, vi } from "vitest";
import {
  advanceCampaign, answerLetter, CHAPTERS, closeLetter, deliverGoods, deliveredQty, finishChapter, goalDone, letterChoices, letterDef,
  mainGoalsDone, openLetter, visibleGoals,
} from "../src/engine/campaign/campaign";
import { LETTER_BOOK } from "../src/engine/campaign/hilfen";
import { votes } from "../src/engine/campaign/kapitel6";
import { PERSONS, personAt } from "../src/engine/campaign/personen";
import { hasNextChapter, newCampaign, nextChapter, toFreeGame } from "../src/engine/campaign/start";
import { CITY_BY_ID, GOOD_BY_ID, type CityId } from "../src/engine/data";
import { deserialize, endWeek, serialize, type GameState } from "../src/engine/game";
import { takeScenes } from "../src/engine/scenes";
import { letterHtml, letterPicture, portraitUrl } from "../src/ui/letters";
import { PICTURES } from "../src/ui/pictures";
import { chapterEndHtml, chapterEndPicture, questsHtml, trackerHtml } from "../src/ui/quests";
import { questRoom } from "../src/ui/room";
import { SCENES } from "../src/ui/scenes";

// Jeder Fall spielt ein bis zwei Jahre Woche für Woche
vi.setConfig({ testTimeout: 20000 });

type Picks = Record<string, string>;
const BROKEN = /undefined|NaN|\[object|Infinity/;

/** Kampagne mit abgeschlossenem Kapitel `n - 1`, dann Beginn von Kapitel `n` */
function chapter(n: number, facts: string[] = [], gender: "m" | "f" = "f", seed = 11): GameState {
  const s = newCampaign("Gesche", "Holste", seed, gender);
  for (const l of s.campaign!.letters) l.closed = true;
  s.campaign!.debts = [];
  s.campaign!.chapter = n - 1;
  s.campaign!.status = "geschafft";
  s.campaign!.facts.push(...facts);
  if (n > 2) s.day = CHAPTERS[n - 2].deadline;
  return nextChapter(s)!;
}

function read(s: GameState, pick: Picks): void {
  for (let l = openLetter(s); l; l = openLetter(s)) {
    expect(l.text.join(" "), l.id).not.toMatch(BROKEN);
    const cs = letterChoices(s, l.id);
    if (cs.length) expect(answerLetter(s, l.id, pick[l.id] ?? cs[0].id).ok, l.id).toBe(true);
    expect(l.outcome ?? "", l.id).not.toMatch(BROKEN);
    expect(closeLetter(s, l.id).ok).toBe(true);
    advanceCampaign(s, false);
  }
}

const moor = (s: GameState, city: CityId, i = 0) => (s.ships[i].location = { kind: "port", city });

/** Spielt Wochen mit gefüllter Truhe; `work` handelt nach jeder Woche */
function play(s: GameState, pick: Picks, work: (s: GameState) => void = () => undefined, max = 130): void {
  read(s, pick);
  for (let i = 0; i < max && s.campaign!.status === "laufend" && !s.gameOver; i++) {
    s.player.money = Math.max(s.player.money, 5000);
    for (const ship of s.ships) ship.condition = 100;
    work(s);
    advanceCampaign(s, false);
    read(s, pick);
    for (const html of [questsHtml(s), trackerHtml(s)]) expect(html).not.toMatch(BROKEN);
    expect(PICTURES[questRoom(s).picture]).toBeDefined();
    endWeek(s);
    read(s, pick);
  }
}

/** erfüllt alle sichtbaren Lieferaufträge */
function deliverAll(s: GameState, only?: (id: string) => boolean): void {
  for (const g of visibleGoals(s)) {
    if (!g.delivery || goalDone(s, g.id) || (only && !only(g.id))) continue;
    moor(s, g.delivery.city);
    s.ships[0].cargo = { [g.delivery.good]: g.delivery.qty };
    expect(deliverGoods(s, g.id).ok, g.id).toBe(true);
  }
}

function won(s: GameState): string[] {
  if (s.campaign!.status === "laufend") expect(finishChapter(s).ok).toBe(true);
  expect(s.campaign!.status).toBe("geschafft");
  const html = chapterEndHtml(s);
  expect(html).not.toMatch(BROKEN);
  expect(PICTURES[chapterEndPicture(s)]).toBeDefined();
  return takeScenes(s).map((c) => {
    for (const shot of SCENES[c.id].shots) expect(shot.text(c.vars), c.id).not.toMatch(BROKEN);
    return c.id;
  });
}

const herring = (s: GameState) => {
  if (s.day % 5 === 0) moor(s, "skanoer");
  s.campaign!.tally!.hering = (s.campaign!.tally!.hering ?? 0) + 4;
};

describe("Kampagne, alle Kapitel", () => {
  it("Kennungen sind eindeutig, Fristen und Orte stimmen", () => {
    const all = (f: (c: (typeof CHAPTERS)[number]) => string[]) => CHAPTERS.flatMap(f);
    for (const ids of [all((c) => Object.keys(c.letters)), all((c) => c.goals.map((g) => g.id)), all((c) => c.beats.map((b) => b.id))]) {
      expect(new Set(ids).size).toBe(ids.length);
    }
    CHAPTERS.forEach((c, i) => {
      expect(c.number).toBe(i + 1);
      expect(c.deadline).toBeGreaterThan(c.start);
      if (i) expect(c.start).toBeGreaterThan(CHAPTERS[i - 1].deadline);
      for (const g of c.goals) if (g.delivery) {
        expect(CITY_BY_ID[g.delivery.city]).toBeDefined();
        expect(GOOD_BY_ID[g.delivery.good]).toBeDefined();
      }
    });
  });

  it("jeder Brief hat Porträt, Bild und immer eine Antwort, die nichts kostet", () => {
    for (const gender of ["m", "f"] as const) {
      for (const c of CHAPTERS) {
        const s = c.number === 1 ? newCampaign("Jan", "Holste", 5, gender) : chapter(c.number, [], gender);
        for (const [id, def] of Object.entries(c.letters)) {
          expect(PERSONS[def.from]).toBeDefined();
          expect(portraitUrl(personAt(def.from, s.day).portrait), `${def.from} in Kapitel ${c.number}`).not.toBe("");
          expect(PICTURES[letterPicture(id)], id).toBeDefined();
          expect(letterHtml(s, { id, day: s.day, text: def.body(s) }), id).not.toMatch(BROKEN);
          const cs = letterChoices(s, id);
          if (cs.length) expect(cs.some((x) => !x.cost), id).toBe(true);
          for (const x of cs) expect(x.outcome(s), `${id}/${x.id}`).not.toMatch(BROKEN);
        }
      }
    }
  });

  it("wer Schulden hat, kann trotzdem antworten", () => {
    const s = chapter(2);
    s.player.money = -80;
    s.campaign!.letters.push({ id: "k2-gefallen", day: s.day, text: LETTER_BOOK["k2-gefallen"].body(s) });
    const html = letterHtml(s, s.campaign!.letters[s.campaign!.letters.length - 1]);
    expect(html).not.toContain("disabled");
    expect(answerLetter(s, "k2-gefallen", "ablehnen").ok).toBe(true);
  });

  it("ein abgeschlossenes Kapitel 1 geht nahtlos in Kapitel 2 über", () => {
    const s = newCampaign("Gesche", "Holste", 3, "f");
    s.player.money = 40;
    s.campaign!.status = "geschafft";
    delete s.campaign!.tally;
    for (const l of s.campaign!.letters) l.closed = true;
    const saved = deserialize(serialize(s))!;
    expect(hasNextChapter(saved)).toBe(true);
    const next = nextChapter(saved)!;
    expect(next.campaign!.chapter).toBe(2);
    expect(next.day).toBe(CHAPTERS[1].start);
    expect(next.player.money).toBeGreaterThanOrEqual(900);
    expect(saved.campaign!.chapter).toBe(1);
    expect(takeScenes(next).map((c) => c.id)).toEqual(["k2-auftakt"]);
    // alte Briefe bleiben lesbar
    expect(letterDef(next, "testament")).toBeDefined();
    expect(questsHtml(next)).toContain("Aus früheren Kapiteln");
    expect(nextChapter(next)).toBeUndefined();
  });

  it("Lieferungen gehen in Teilen, auch aus dem Speicher, und nie über das Ziel hinaus", () => {
    const s = chapter(3);
    read(s, {});
    moor(s, "luebeck");
    s.ships[0].cargo = { wein: 9 };
    s.kontore.luebeck!.cargo.wein = 30;
    const before = s.player.money;
    expect(deliverGoods(s, "k3-wein").ok).toBe(true);
    expect(deliveredQty(s, "k3-wein")).toBe(20);
    expect(s.ships[0].cargo.wein ?? 0).toBe(0);
    expect(s.kontore.luebeck!.cargo.wein).toBe(19);
    expect(s.player.money).toBe(before + 2000);
    expect(deliverGoods(s, "k3-wein").ok).toBe(false);
    s.ships[0].cargo = { tuch: 5 };
    moor(s, "danzig");
    expect(deliverGoods(s, "k3-tuch").ok).toBe(false);
  });
});

describe("Kampagne, Kapitel 2 bis 6", () => {
  it("Kapitel 2: gewonnen mit genug Hering, verloren ohne", () => {
    const s = chapter(2);
    play(s, { "k2-brand": "helfen" }, (x) => { herring(x); if (!goalDone(x, "k2-salz")) deliverAll(x, (id) => id === "k2-salz"); });
    expect(won(s)).toContain("k2-gewonnen");
    expect(s.campaign!.facts).toEqual(expect.arrayContaining(["lotse-gesehen", "morkerke-geholfen"]));
    expect(s.kontore.skanoer?.workshops.some((w) => w.type === "vitte")).toBe(true);
    const lazy = chapter(2);
    play(lazy, {});
    expect(lazy.campaign!.status).toBe("gescheitert");
    expect(chapterEndHtml(lazy)).toContain("Morkerke");
  });

  it("Kapitel 3: Lieferung erfüllt, Wunsch an den Kaiser, Einzug", () => {
    for (const wish of ["silber", "ehre", "abschrift"]) {
      const s = chapter(3);
      play(s, { "k3-wunsch": wish, "k3-magister": "wirtshaus" }, (x) => { if (x.day > CHAPTERS[2].start + 60) deliverAll(x); });
      expect(s.campaign!.letters.some((l) => l.id === "k3-wunsch")).toBe(true);
      expect(won(s)).toContain("k3-einzug");
    }
  });

  it("Kapitel 3: gefärbte Kaninchen öffnen den Auftrag wieder", () => {
    const s = chapter(3);
    read(s, {});
    moor(s, "luebeck");
    s.ships[0].cargo = { pelze: 6 };
    deliverGoods(s, "k3-pelze");
    advanceCampaign(s, false);
    expect(goalDone(s, "k3-pelze")).toBe(true);
    play(s, { "k3-pelze": "zugeben" }, undefined, 12);
    expect(goalDone(s, "k3-pelze")).toBe(false);
    expect(deliveredQty(s, "k3-pelze")).toBe(4);
  });

  it("nach vorzeitigem Abschluss läuft auch das freie Spiel weiter", () => {
    const s = chapter(3);
    play(s, {}, (x) => deliverAll(x), 10);
    won(s);
    expect(s.day).toBeGreaterThanOrEqual(CHAPTERS[2].deadline);
    expect(chapterEndHtml(s)).toContain("Weiter zum vierten Kapitel");
    const free = toFreeGame(s)!;
    for (let i = 0; i < 30; i++) expect(endWeek(free).ok).toBe(true);
    expect(free.gameOver).toBeUndefined();
  });

  it.each(["rat", "aufruhr", "mitte"])("Kapitel 4: Seite „%s“ führt zum Ende, mit jedem Schicksal für Klaus", (side) => {
    for (const klaus of ["schiff", "fuersprache", "ausliefern"]) {
      const s = chapter(4);
      expect(s.player.rank).toBeGreaterThanOrEqual(3);
      play(s, { "k4-hinrik": side, "k4-hintertuer": klaus }, (x) => deliverAll(x));
      expect(s.campaign!.facts).toContain(`seite-${side}`);
      expect(won(s)).toContain("k4-ende");
    }
  });

  it("Kapitel 4: wer nichts liefert, scheitert", () => {
    const idle = chapter(4);
    play(idle, {});
    expect(idle.campaign!.status).toBe("gescheitert");
  });

  it("Kapitel 4 lässt sich vor Alheyds Abschied nicht abschließen", () => {
    const s = chapter(4);
    play(s, {}, (x) => { deliverAll(x); if (!x.campaign!.beats.includes("k4-abschied")) expect(mainGoalsDone(x)).toBe(false); });
    expect(s.campaign!.status).toBe("geschafft");
  });

  it.each(["kampf", "handel"])("Kapitel 5: der Weg „%s“ führt zur zweiten Hälfte", (way) => {
    for (const facts of [["klaus-see"], ["klaus-tot", "klaus-verraten"]]) {
      const s = chapter(5, [...facts, "seite-weg"]);
      play(s, { "k5-angebot": way }, (x) => deliverAll(x));
      expect(s.campaign!.facts).toContain("zweite-haelfte");
      expect(won(s)).toEqual(expect.arrayContaining(["k5-seite", "k5-ende"]));
    }
  });

  it("Kapitel 6: drei Enden, danach keine Fortsetzung", () => {
    for (const [choice, film] of [["recht", "k6-recht"], ["gnade", "k6-gnade"], ["macht", "k6-macht"]]) {
      const s = chapter(6, ["iven-lebt", "iven-wort", "bertrams-brief", "tymme-zeuge", "kanzlei-abschrift"]);
      play(s, { "k6-diele": choice }, (x) => { deliverAll(x); if (x.campaign!.letters.some((l) => l.id === "k6-einladung")) moor(x, "danzig"); });
      expect(votes(s)).toBeGreaterThanOrEqual(6);
      expect(won(s)).toContain(film);
      expect(s.player.rank).toBe(5);
      expect(hasNextChapter(s)).toBe(false);
      expect(chapterEndHtml(s)).toContain("Ende der Kampagne");
    }
  });

  it("Kapitel 6: Grevenrade kommt, wenn man nicht nach Danzig fährt", () => {
    const s = chapter(6);
    play(s, {}, (x) => { x.ships.forEach((_, i) => moor(x, "luebeck", i)); });
    expect(s.campaign!.facts).toContain("grevenrade-kommt");
    expect(s.campaign!.letters.filter((l) => l.id === "k6-diele")).toHaveLength(1);
  });
});
