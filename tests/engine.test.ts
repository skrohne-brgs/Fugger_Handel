import { describe, expect, it } from "vitest";
import { dateOf, dayNumberOf, formatDate, isWinterSeason } from "../src/engine/calendar";
import { CITIES, GOODS, type CityId } from "../src/engine/data";
import {
  buy, buyShip, cargoTotal, deserialize, endWeek, freeSpace, isFrozen, newGame,
  netWorth, sell, serialize, setSail, shipById, type GameState,
} from "../src/engine/game";
import { buyCost, equilibriumStock, maxAffordable, sellRevenue, unitBuyPrice, unitSellPrice } from "../src/engine/market";
import { findRoute } from "../src/engine/routes";

const game = (): GameState => newGame("Jakob", "Holste", 42);

describe("Kalender", () => {
  it("rechnet Tage und Daten hin und zurück", () => {
    const n = dayNumberOf(1371, 11, 11);
    expect(dateOf(n)).toMatchObject({ year: 1371, month: 11, day: 11 });
    expect(formatDate(dayNumberOf(1370, 4, 1))).toBe("1. April Anno 1370");
  });
  it("kennt die Winterruhe von Martini bis Petri Stuhlfeier", () => {
    expect(isWinterSeason(dayNumberOf(1370, 11, 10))).toBe(false);
    expect(isWinterSeason(dayNumberOf(1370, 11, 11))).toBe(true);
    expect(isWinterSeason(dayNumberOf(1371, 2, 21))).toBe(true);
    expect(isWinterSeason(dayNumberOf(1371, 2, 22))).toBe(false);
  });
});

describe("Seewege", () => {
  it("findet zwischen allen Häfen eine Route", () => {
    for (const a of CITIES) for (const b of CITIES) {
      if (a.id === b.id) continue;
      const r = findRoute(a.id, b.id);
      expect(r.distance).toBeGreaterThan(0);
      expect(r.path[0]).toEqual([a.lon, a.lat]);
    }
  });
  it("nach Bergen ist es weiter als nach Wismar", () => {
    expect(findRoute("luebeck", "bergen").distance).toBeGreaterThan(findRoute("luebeck", "wismar").distance * 5);
  });
});

describe("Markt", () => {
  it("Kaufen ist teurer als Verkaufen, knappe Ware teurer als reichliche", () => {
    for (const c of CITIES) for (const g of GOODS) {
      const s = equilibriumStock(c.id, g.id, 6);
      expect(unitBuyPrice(c.id, g.id, s)).toBeGreaterThanOrEqual(unitSellPrice(c.id, g.id, s));
      expect(unitBuyPrice(c.id, g.id, s / 2)).toBeGreaterThanOrEqual(unitBuyPrice(c.id, g.id, s));
    }
  });
  it("große Mengen verteuern den Kauf und drücken den Verkauf", () => {
    expect(buyCost("danzig", "getreide", 200, 40)).toBeGreaterThan(unitBuyPrice("danzig", "getreide", 200) * 40);
    expect(sellRevenue("bergen", "getreide", 20, 40)).toBeLessThan(unitSellPrice("bergen", "getreide", 20) * 40);
  });
  it("maxAffordable hält Geld und Laderaum ein", () => {
    const q = maxAffordable("luebeck", "salz", 300, 500, 40);
    expect(buyCost("luebeck", "salz", 300, q)).toBeLessThanOrEqual(500);
    expect(q).toBeLessThanOrEqual(40);
  });
});

describe("Spielablauf", () => {
  it("startet in Lübeck mit Kogge, Salz und Silber", () => {
    const s = game();
    expect(s.ships).toHaveLength(1);
    expect(s.ships[0].location).toEqual({ kind: "port", city: "luebeck" });
    expect(s.player.money).toBe(1000);
    expect(s.knowledge.luebeck).toBeDefined();
    expect(s.kontore.luebeck).toBeDefined();
    expect(s.rivals).toHaveLength(3);
    expect(s.suitors).toHaveLength(3);
  });

  it("Kauf und Verkauf verbuchen Geld, Ladung und Markt", () => {
    const s = game();
    const ship = s.ships[0];
    const before = s.player.money;
    const stock = s.markets.luebeck.salz;
    const cost = buyCost("luebeck", "salz", stock, 5);
    expect(buy(s, { kind: "ship", id: ship.id }, "salz", 5).ok).toBe(true);
    expect(s.player.money).toBe(before - cost);
    expect(s.ledger.entries.einkauf).toBe(-cost);
    expect(ship.cargo.salz).toBe(15);
    expect(s.markets.luebeck.salz).toBeCloseTo(stock - 5);
    const r = sell(s, { kind: "ship", id: ship.id }, "salz", 15);
    expect(r.ok).toBe(true);
    expect(ship.cargo.salz).toBeUndefined();
    expect(cargoTotal(ship)).toBe(0);
  });

  it("verweigert Kauf ohne Geld oder Laderaum", () => {
    const s = game();
    const ship = s.ships[0];
    expect(buy(s, { kind: "ship", id: ship.id }, "salz", freeSpace(ship) + 1).ok).toBe(false);
    s.player.money = 5;
    expect(buy(s, { kind: "ship", id: ship.id }, "pelze", 1).ok).toBe(false);
  });

  it("Schiffe segeln, kommen an und sehen neue Preise", () => {
    const s = game();
    const ship = s.ships[0];
    expect(setSail(s, ship.id, "danzig").ok).toBe(true);
    expect(buy(s, { kind: "ship", id: ship.id }, "salz", 1).ok).toBe(false); // auf See
    for (let i = 0; i < 6 && ship.location.kind === "sea"; i++) endWeek(s);
    const arrived = shipById(s, ship.id);
    expect(arrived?.location).toEqual({ kind: "port", city: "danzig" });
    expect(s.knowledge.danzig?.day).toBe(s.day);
  });

  it("zugefrorene Häfen sind nicht erreichbar", () => {
    const s = game();
    s.day = dayNumberOf(1371, 1, 10);
    expect(isFrozen("riga", s.day)).toBe(true);
    expect(setSail(s, s.ships[0].id, "riga").ok).toBe(false);
    expect(setSail(s, s.ships[0].id, "hamburg").ok).toBe(true);
  });

  it("ein Schiff kaufen geht nur mit Werft und Silber", () => {
    const s = game();
    expect(buyShip(s, "luebeck", "kogge").ok).toBe(false); // zu wenig Geld
    s.player.money = 5000;
    expect(buyShip(s, "wismar", "schnigge").ok).toBe(false); // keine Werft, niemand dort
    expect(buyShip(s, "luebeck", "schnigge", "Die Möwe").ok).toBe(true);
    expect(s.ships.map((x) => x.name)).toContain("Die Möwe");
  });

  it("läuft zehn Jahre stabil durch und bleibt speicherbar", { timeout: 30000 }, () => {
    const s = game();
    s.player.money = 1_000_000;
    const ids: CityId[] = ["danzig", "bergen", "bruegge", "riga", "luebeck"];
    for (let w = 0; w < 520; w++) {
      const ship = s.ships[0];
      if (ship && ship.location.kind === "port") setSail(s, ship.id, ids[w % ids.length]);
      endWeek(s);
    }
    for (const c of CITIES) for (const g of GOODS) {
      const v = s.markets[c.id][g.id];
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
    }
    expect(Number.isFinite(netWorth(s))).toBe(true);
    const copy = deserialize(serialize(s));
    expect(copy?.day).toBe(s.day);
  });
});
