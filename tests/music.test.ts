import { describe, expect, it } from "vitest";
import { newGame } from "../src/engine/game";
import { mapScore, soundUrl } from "../src/ui/music";
import { backRoom, cityRoom, houseRoom, ledgerRoom } from "../src/ui/room";
import { SCENES } from "../src/ui/scenes";

describe("Musik", () => {
  const s = newGame("Jakob", "Holste", 1);

  it("hat zu jedem Film, Raum und Monat eine Datei", () => {
    const tracks = new Set([
      ...Object.values(SCENES).map((x) => x.music),
      ...[houseRoom(s), ledgerRoom(s), backRoom(s)].map((r) => r.music!),
      ...Array.from({ length: 12 }, (_, i) => mapScore(i + 1)).flat(),
      "triumph", "trauer", "wiegenlied",
    ]);
    for (const t of [...tracks, "k-muenze", "k-glocke", "k-fehler", "k-zupf"]) expect(soundUrl(t), t).toBeTruthy();
    expect(tracks.size).toBe(12);
  });

  it("spielt nur im Winter das Winterstück", () => {
    const winter = Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => mapScore(m).includes("winter"));
    expect(winter).toEqual([1, 2, 12]);
  });

  it("lässt im Hafen die Musik der Karte weiterlaufen und singt dem Kind im Haus ein Wiegenlied", () => {
    expect(cityRoom(s, "luebeck").music).toBeUndefined();
    expect(houseRoom(s).music).toBe("haus");
    s.player.children.push({ ...({} as (typeof s.player.children)[number]), name: "Hinrik", birthDay: s.day - 30 });
    expect(houseRoom(s).music).toBe("wiegenlied");
  });
});
