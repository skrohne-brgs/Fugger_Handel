import { describe, expect, it } from "vitest";
import { endWeek, newGame } from "../src/engine/game";
import { die } from "../src/engine/family";
import { cue, takeScenes, type SceneCue, type SceneId } from "../src/engine/scenes";
import { SCENES, shotSeconds } from "../src/ui/scenes";
import { PICTURES, cityPicture } from "../src/ui/pictures";
import { CITIES } from "../src/engine/data";
import { dayNumberOf } from "../src/engine/calendar";
import { checkHistory } from "../src/engine/events";

function texts(c: SceneCue): string[] {
  const scene = SCENES[c.id];
  return [scene.title(c.vars), ...scene.shots.map((s) => s.text(c.vars))];
}

const FILES = import.meta.glob("../src/assets/bilder/*.webp", { query: "?url" });

function expectComplete(c: SceneCue): void {
  for (const t of texts(c)) {
    expect(t, c.id).not.toMatch(/undefined|NaN/);
    expect(t.length).toBeGreaterThan(2);
    expect(shotSeconds(t)).toBeLessThanOrEqual(12);
  }
}

describe("Filmsequenzen", () => {
  it("beginnt jedes Spiel mit dem Erbe", () => {
    const s = newGame("Jakob", "Holste", 1);
    const cues = takeScenes(s);
    expect(cues.map((c) => c.id)).toEqual(["erbe"]);
    expect(texts(cues[0]).join(" ")).toContain("Jakob Holste");
    expect(takeScenes(s)).toEqual([]);
    expect(s.album).toHaveLength(1);
  });

  it("zu jedem Gemälde gibt es eine Datei, zu jeder Stadt ein Bild", () => {
    const used = new Set<string>([...Object.values(SCENES).flatMap((x) => x.shots.map((s) => s.pic)), ...CITIES.map((c) => cityPicture(c.id))]);
    for (const id of [...Object.keys(PICTURES), ...used]) expect(FILES[`../src/assets/bilder/${id}.webp`], id).toBeDefined();
  });

  it("zeigt Alltägliches nur beim ersten Mal und nie mehr als drei Filme auf einmal", () => {
    const s = newGame("Jakob", "Holste", 1);
    takeScenes(s);
    cue(s, "eis", { orte: "Riga" }, true);
    cue(s, "eis", { orte: "Riga" }, true);
    expect(takeScenes(s)).toHaveLength(1);
    for (let i = 0; i < 5; i++) cue(s, "pest", { stadt: "Riga" });
    expect(takeScenes(s)).toHaveLength(3);
  });

  it("erzählt den Tod des Hausherrn und die Erbfolge", () => {
    const s = newGame("Jakob", "Holste", 3);
    takeScenes(s);
    die(s, "an einem hitzigen Fieber");
    const cues = takeScenes(s);
    expect(cues.map((c) => c.id)).toEqual(["trauer", "erbfolge"]);
    expect(texts(cues[0])[0]).toBe("Jakob Holste");
    expect(texts(cues[1]).join(" ")).toContain(s.player.firstName);
  });

  it("verfilmt die großen Ereignisse der Geschichte", () => {
    const s = newGame("Gesche", "Holste", 5, "f");
    takeScenes(s);
    const dates = [[1375, 10, 20], [1384, 9, 16], [1390, 4, 1], [1401, 10, 20]] as const;
    const ids = dates.flatMap(([y, m, d]) => {
      s.day = dayNumberOf(y, m, d);
      checkHistory(s);
      const cues = takeScenes(s);
      cues.forEach(expectComplete);
      return cues.map((c) => c.id);
    });
    expect(ids).toEqual(["kaiser", "knochenhauer", "vitalienbrueder", "stoertebeker"] satisfies SceneId[]);
  });

  it("füllt im laufenden Spiel alle Texte vollständig aus", () => {
    const s = newGame("Gesche", "Holste", 2, "f");
    const seen = new Set<SceneId>();
    for (let w = 0; w < 52 * 5; w++) {
      s.player.money = Math.max(s.player.money, 5000);
      endWeek(s);
      for (const c of takeScenes(s)) {
        seen.add(c.id);
        expectComplete(c);
      }
    }
    expect(seen.has("eis")).toBe(true);
    expect(seen.size).toBeGreaterThan(2);
  }, 30_000);
});
