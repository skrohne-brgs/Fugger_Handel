import { describe, expect, it } from "vitest";
import { dayNumberOf } from "../src/engine/calendar";
import { isBlocked, marketMultiplier, weeklyEvents } from "../src/engine/events";
import { die, propose, sendGift } from "../src/engine/family";
import { creditLimit, ledgerSum, loanOffers, netWorth, repayLoan, takeLoan, totalDebt } from "../src/engine/finance";
import { acquittalChance, bribeJudge, buyVotes, holdCourt, openTrial, runScheme, setGuards } from "../src/engine/intrigue";
import { buyKontor, buildWorkshop, expandKontor, runProduction, setWorkers, transfer } from "../src/engine/production";
import { rivalWorth } from "../src/engine/rivals";
import { donate, endow, holdFeast, joinSociety, registerCandidacy } from "../src/engine/society";
import { buy, endWeek, newGame, sell, setSail, type GameState } from "../src/engine/game";

const game = (): GameState => newGame("Jakob", "Holste", 7);

describe("Phase 2: Kontore und Betriebe", () => {
  it("Umladen zwischen Schiff und Kontor", () => {
    const s = game();
    const ship = s.ships[0];
    expect(transfer(s, ship.id, "salz", 10, true).ok).toBe(true);
    expect(s.kontore.luebeck!.cargo.salz).toBe(10);
    expect(ship.cargo.salz).toBeUndefined();
    expect(transfer(s, ship.id, "salz", 4, false).ok).toBe(true);
    expect(ship.cargo.salz).toBe(4);
  });

  it("Handel direkt aus dem Kontor", () => {
    const s = game();
    expect(buy(s, { kind: "kontor", city: "luebeck" }, "bier", 5).ok).toBe(true);
    expect(s.kontore.luebeck!.cargo.bier).toBe(5);
    expect(sell(s, { kind: "kontor", city: "luebeck" }, "bier", 5).ok).toBe(true);
  });

  it("ein Brauhaus braut Bier aus Korn", () => {
    const s = game();
    s.player.money = 5000;
    expect(buildWorkshop(s, "luebeck", "brauerei").ok).toBe(true);
    const w = s.kontore.luebeck!.workshops[0];
    setWorkers(s, "luebeck", w.id, 8);
    s.kontore.luebeck!.cargo.getreide = 10;
    s.kontore.luebeck!.cost.getreide = 160;
    runProduction(s);
    expect(s.kontore.luebeck!.cargo.bier).toBe(6);
    expect(s.kontore.luebeck!.cargo.getreide).toBe(6);
    runProduction(s);
    runProduction(s);
    runProduction(s); // Korn ist alle -> Stillstand
    expect(s.kontore.luebeck!.cargo.getreide ?? 0).toBeLessThan(2);
    expect(w.idle).toBe(true);
  });

  it("Betriebe nur am richtigen Ort und mit Kontor", () => {
    const s = game();
    s.player.money = 20000;
    expect(buildWorkshop(s, "luebeck", "hammerwerk").ok).toBe(false);
    expect(buildWorkshop(s, "stockholm", "hammerwerk").ok).toBe(false); // kein Kontor
    expect(buyKontor(s, "danzig").ok).toBe(false); // kein Schiff dort
    expect(expandKontor(s, "luebeck").ok).toBe(true);
    expect(s.kontore.luebeck!.capacity).toBe(120);
  });
});

describe("Phase 3: Finanzen", () => {
  it("Kredit aufnehmen, verzinsen, tilgen", () => {
    const s = game();
    const offers = loanOffers(s);
    expect(offers.length).toBeGreaterThan(0);
    const before = netWorth(s);
    expect(takeLoan(s, offers[0]).ok).toBe(true);
    expect(totalDebt(s)).toBe(offers[0].amount);
    expect(netWorth(s)).toBe(before); // Geld rein, Schuld rein
    const money = s.player.money;
    endWeek(s);
    expect(s.ledger.entries.zinsen).toBeLessThan(0);
    expect(repayLoan(s, s.loans[0].id).ok).toBe(true);
    expect(totalDebt(s)).toBe(0);
    expect(s.player.money).toBeLessThan(money);
  });
  it("Kreditrahmen ist begrenzt", () => {
    const s = game();
    expect(creditLimit(s)).toBeLessThan(10000);
  });
  it("Jahresbilanz rollt zum Neujahr", () => {
    const s = game();
    while (s.ledger.year === 1370) endWeek(s);
    expect(s.lastLedger?.year).toBe(1370);
    expect(Number.isFinite(ledgerSum(s.lastLedger!.entries))).toBe(true);
  });
});

describe("Phase 4: Ansehen und Politik", () => {
  it("Spenden, Feste, Stiftungen bringen Ansehen", () => {
    const s = game();
    s.player.money = 20000;
    const r0 = s.player.reputation;
    donate(s, 400);
    holdFeast(s);
    expect(holdFeast(s).ok).toBe(false); // nur einmal im Vierteljahr
    endow(s, "fenster");
    expect(s.player.reputation).toBeGreaterThan(r0 + 20);
  });
  it("Aufstieg bis in den Rat", () => {
    const s = game();
    s.player.money = 30000;
    s.player.reputation = 50;
    expect(joinSociety(s, 2).ok).toBe(false); // erst Stufe 1
    expect(joinSociety(s, 1).ok).toBe(true);
    expect(registerCandidacy(s).ok).toBe(false); // zu jung
    s.player.birthDay -= 5 * 365;
    expect(registerCandidacy(s).ok).toBe(true);
    s.player.reputation = 100;
    s.day = dayNumberOf(1371, 2, 20);
    endWeek(s);
    expect(s.player.rank).toBe(3);
  });
});

describe("Phase 5: Familie", () => {
  it("Werben und heiraten", () => {
    const s = game();
    s.player.money = 50000;
    s.player.reputation = 100;
    const suitor = s.suitors[0];
    for (let i = 0; i < 30 && suitor.affection < 100; i++) sendGift(s, suitor.id, 300);
    expect(propose(s, suitor.id).ok).toBe(true);
    expect(s.player.spouse?.name).toBe(suitor.name);
    expect(s.suitors).toHaveLength(0);
  });
  it("Erbfolge an das älteste Kind", () => {
    const s = game();
    s.player.children = [
      { name: "Telse", gender: "f", birthDay: s.day - 20 * 365 },
      { name: "Godeke", gender: "m", birthDay: s.day - 18 * 365 },
    ];
    s.player.rank = 4;
    die(s, "an einem Fieber");
    expect(s.player.firstName).toBe("Telse");
    expect(s.player.gender).toBe("f");
    expect(s.player.generation).toBe(2);
    expect(s.player.rank).toBe(2);
    expect(s.gameOver).toBeUndefined();
  });
  it("ohne Kinder und Gatten erbt die Verwandtschaft, mit Verlust", () => {
    const s = game();
    s.player.reputation = 40;
    const money = s.player.money;
    die(s, "an einem Fieber");
    expect(s.gameOver).toBeUndefined();
    expect(s.player.generation).toBe(2);
    expect(s.player.money).toBeLessThan(money);
    expect(s.player.reputation).toBeLessThan(20);
  });
});

describe("Phase 6: Hinterzimmer", () => {
  it("Gerichtsverfahren mit Bestechung", () => {
    const s = game();
    s.player.money = 10000;
    openTrial(s, "Betrug", 1);
    const t = s.trials[0];
    const before = acquittalChance(s, t.id);
    bribeJudge(s, t.id, 600);
    expect(acquittalChance(s, s.trials[0].id)).toBeGreaterThanOrEqual(before);
    s.day = s.trials[0].courtDay;
    holdCourt(s);
    expect(s.trials).toHaveLength(0);
  });
  it("Ränke gegen Rivalen und Stimmenkauf", () => {
    const s = game();
    s.player.money = 10000;
    const r = s.rivals[0];
    const rep = r.reputation;
    expect(runScheme(s, "geruecht", r.id).ok).toBe(true);
    expect(r.reputation).toBeLessThan(rep);
    expect(buyVotes(s, 100).ok).toBe(false); // keine Kandidatur
  });
  it("Bewaffnete anheuern", () => {
    const s = game();
    expect(setGuards(s, s.ships[0].id, 4).ok).toBe(true);
    expect(s.ships[0].guards).toBe(4);
    expect(setGuards(s, s.ships[0].id, 99).ok).toBe(true);
    expect(s.ships[0].guards).toBe(10);
  });
});

describe("Phase 7: Ereignisse", () => {
  it("Ereignisse verändern Märkte und sperren Häfen", () => {
    const s = game();
    s.effects.push({ id: 999, kind: "sperre", title: "Sperre", cities: ["danzig"], goods: [], eqMult: 1, blocked: true, until: s.day + 30 });
    s.effects.push({ id: 998, kind: "ernte", title: "Missernte", cities: ["riga"], goods: ["getreide"], eqMult: 0.5, until: s.day + 30 });
    expect(isBlocked(s, "danzig")).toBeDefined();
    expect(marketMultiplier(s, "riga", "getreide")).toBe(0.5);
    expect(marketMultiplier(s, "riga", "salz")).toBe(1);
    expect(setSail(s, s.ships[0].id, "danzig").ok).toBe(false);
  });
  it("historische Ereignisse treten ein", () => {
    const s = game();
    s.day = dayNumberOf(1375, 10, 15);
    for (let i = 0; i < 3; i++) endWeek(s);
    expect(s.flags).toContain("karl1375");
    for (let i = 0; i < 50; i++) weeklyEvents(s);
  });
});

describe("Gesamtlauf", () => {
  it("dreißig Jahre mit Rivalen, Familie und Ereignissen bleiben stabil", { timeout: 60000 }, () => {
    const s = game();
    s.player.money = 5000;
    let maxRivalWorth = 0;
    for (let w = 0; w < 52 * 30 && !s.gameOver; w++) {
      // einfacher Spieler: Salz nach Osten
      const ship = s.ships[0];
      if (ship && ship.location.kind === "port") {
        if (ship.location.city === "luebeck") {
          buy(s, { kind: "ship", id: ship.id }, "salz", 20);
          setSail(s, ship.id, "danzig");
        } else {
          sell(s, { kind: "ship", id: ship.id }, "salz", 40);
          setSail(s, ship.id, "luebeck");
        }
      }
      endWeek(s);
      for (const r of s.rivals) maxRivalWorth = Math.max(maxRivalWorth, rivalWorth(r));
    }
    expect(Number.isFinite(s.player.money)).toBe(true);
    expect(Number.isFinite(netWorth(s))).toBe(true);
    for (const r of s.rivals) {
      expect(Number.isFinite(r.money)).toBe(true);
      expect(r.ships.length).toBeGreaterThan(0);
    }
    // Rivalen wachsen, aber nicht ins Unermessliche
    expect(maxRivalWorth).toBeGreaterThan(3000);
    expect(maxRivalWorth).toBeLessThan(500000);
  });
});
