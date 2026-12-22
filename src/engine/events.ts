// Phase 7: Ereignisse – Seuchen, Brände, Ernten, Fehden und die große Geschichte.
import { cue } from "./scenes";
import { dateOf, dayNumberOf } from "./calendar";
import { CITIES, CITY_BY_ID, GOODS, type CityId, type GoodId } from "./data";
import { nextRandom, pick, randInt } from "./rng";
import { changeReputation } from "./society";
import { holdTotal, log, nextId, removeGoods, type ActiveEffect, type GameState } from "./state";

const BALTIC: CityId[] = ["luebeck", "wismar", "rostock", "stralsund", "danzig", "riga", "reval", "nowgorod", "visby", "stockholm", "skanoer"];
const GRAIN_EAST: CityId[] = ["danzig", "riga", "reval", "stralsund", "rostock"];

export function activeEffects(state: GameState): ActiveEffect[] {
  return state.effects.filter((e) => e.until > state.day);
}

/** Faktor auf den Gleichgewichtsvorrat einer Ware in einer Stadt */
export function marketMultiplier(state: GameState, city: CityId, good: GoodId): number {
  let m = 1;
  for (const e of state.effects) {
    if (e.until <= state.day || e.eqMult === 1) continue;
    if (e.cities.length && !e.cities.includes(city)) continue;
    if (e.goods.length && !e.goods.includes(good)) continue;
    m *= e.eqMult;
  }
  return m;
}

export function isBlocked(state: GameState, city: CityId): ActiveEffect | undefined {
  return state.effects.find((e) => e.blocked && e.until > state.day && e.cities.includes(city));
}

export function piracyFactor(state: GameState, from: CityId, to: CityId): number {
  let f = 1;
  for (const e of state.effects) {
    if (!e.piracy || e.until <= state.day) continue;
    if (e.cities.includes(from) || e.cities.includes(to)) f = Math.max(f, e.piracy);
  }
  return f;
}

function addEffect(state: GameState, e: Omit<ActiveEffect, "id">): ActiveEffect {
  const effect = { ...e, id: nextId(state) };
  state.effects.push(effect);
  return effect;
}

function kontorLoss(state: GameState, city: CityId, min: number, max: number): string {
  const k = state.kontore[city];
  if (!k || holdTotal(k) === 0) return "";
  const lost: string[] = [];
  for (const g of GOODS) {
    const q = k.cargo[g.id] ?? 0;
    if (q <= 0) continue;
    const take = Math.round(q * (min + nextRandom(state) * (max - min)));
    if (take <= 0) continue;
    removeGoods(k, g.id, take);
    lost.push(`${take} Last ${g.name}`);
  }
  return lost.length ? ` In deinem Speicher verdorben: ${lost.join(", ")}.` : "";
}

function weightedCity(state: GameState, exclude: CityId[] = []): CityId {
  const pool: CityId[] = [];
  for (const c of CITIES) if (!exclude.includes(c.id)) for (let i = 0; i < c.size; i++) pool.push(c.id);
  return pick(state, pool);
}

// ---------------------------------------------------------------- Zufallsereignisse

type RandomEvent = (state: GameState, month: number) => boolean;

const RANDOM_EVENTS: { weight: number; run: RandomEvent }[] = [
  {
    weight: 2,
    run: (state) => {
      const city = weightedCity(state);
      if (state.effects.some((e) => e.kind === "pest" && e.until > state.day)) return false;
      const weeks = randInt(state, 10, 20);
      const until = state.day + weeks * 7;
      addEffect(state, { kind: "pest", title: `Pest in ${CITY_BY_ID[city].name}`, cities: [city], goods: [], eqMult: 1.25, until });
      addEffect(state, { kind: "pest-wachs", title: "Totenkerzen", cities: [city], goods: ["wachs"], eqMult: 0.6, until });
      const k = state.kontore[city];
      let extra = "";
      if (k) for (const w of k.workshops) if (w.workers > 0) {
        const dead = Math.ceil(w.workers / 2);
        w.workers -= dead;
        extra = " Auch in deinen Betrieben sterben Arbeiter.";
      }
      cue(state, "pest", { stadt: CITY_BY_ID[city].name });
      log(state, "warning", `Der Schwarze Tod ist zurück: In ${CITY_BY_ID[city].name} wütet die Pest. Die Straßen sind leer, man kauft nur noch Kerzen für die Toten.${extra}${city === "luebeck" ? " Gott schütze dein Haus!" : ""}`);
      return true;
    },
  },
  {
    weight: 2,
    run: (state) => {
      const city = weightedCity(state);
      const loss = kontorLoss(state, city, 0.2, 0.6);
      const k = state.kontore[city];
      if (k) for (const w of k.workshops) w.closedUntil = state.day + 28;
      addEffect(state, { kind: "brand", title: `Wiederaufbau in ${CITY_BY_ID[city].name}`, cities: [city], goods: ["holz"], eqMult: 0.45, until: state.day + 70 });
      cue(state, "brand", { stadt: CITY_BY_ID[city].name });
      log(state, "warning", `Feuer! In ${CITY_BY_ID[city].name} brennt ein ganzes Viertel nieder. Für den Wiederaufbau wird Holz knapp.${loss}${k?.workshops.length ? " Deine Betriebe dort ruhen einen Monat." : ""}`);
      return true;
    },
  },
  {
    weight: 2,
    run: (state, month) => {
      if (month < 7 || month > 9) return false;
      if (state.effects.some((e) => e.kind === "ernte" && e.until > state.day)) return false;
      const bad = nextRandom(state) < 0.55;
      addEffect(state, {
        kind: "ernte", title: bad ? "Missernte im Osten" : "Reiche Ernte im Osten",
        cities: GRAIN_EAST, goods: ["getreide"], eqMult: bad ? 0.45 : 1.6, until: state.day + 26 * 7,
      });
      log(state, bad ? "warning" : "news", bad
        ? "Hagel und Regen haben in Preußen und Livland die Ernte vernichtet. Das Korn wird teuer werden – Hunger droht."
        : "In Preußen und Livland biegen sich die Halme. Eine reiche Ernte – das Korn wird billig sein.");
      return true;
    },
  },
  {
    weight: 1,
    run: (state, month) => {
      if (month !== 8 || state.effects.some((e) => e.kind === "hering" && e.until > state.day)) return false;
      addEffect(state, { kind: "hering", title: "Der Hering bleibt aus", cities: ["skanoer"], goods: ["hering"], eqMult: 0.35, until: dayNumberOf(dateOf(state.day).year, 10, 31) });
      log(state, "warning", "Die Heringsschwärme bleiben dem Sund in diesem Jahr fern. Die Fischer auf Schonen ziehen leere Netze ein.");
      return true;
    },
  },
  {
    weight: 2,
    run: (state) => {
      const city = weightedCity(state, ["luebeck"]);
      if (isBlocked(state, city)) return false;
      const weeks = randInt(state, 6, 12);
      const texts: Partial<Record<CityId, string>> = {
        london: "Der König von England lässt den Stalhof schließen und die Waren der Hansekaufleute beschlagnahmen.",
        bruegge: "Streit mit dem Grafen von Flandern: Die Hanse verlegt ihr Kontor aus Brügge – der Handel ruht.",
        nowgorod: "Der Peterhof in Nowgorod ist geschlossen – die Russen werfen den Deutschen Betrug vor.",
        bergen: "Die Norweger haben die Deutsche Brücke abgeriegelt. Kein Schiff darf löschen.",
        stockholm: "Fehde mit dem schwedischen König – Stockholm ist für die Hansen gesperrt.",
      };
      const text = texts[city] ?? `Eine Fehde mit dem Landesherrn sperrt den Hafen von ${CITY_BY_ID[city].name}.`;
      addEffect(state, { kind: "sperre", title: `Handelssperre: ${CITY_BY_ID[city].name}`, cities: [city], goods: [], eqMult: 1, blocked: true, until: state.day + weeks * 7 });
      log(state, "warning", `${text} (etwa ${weeks} Wochen)`);
      return true;
    },
  },
  {
    weight: 2,
    run: (state) => {
      const city = weightedCity(state);
      addEffect(state, { kind: "fest", title: `Fürstenhochzeit in ${CITY_BY_ID[city].name}`, cities: [city], goods: ["wein", "tuch", "pelze"], eqMult: 0.5, until: state.day + 42 });
      log(state, "news", `In ${CITY_BY_ID[city].name} wird eine Fürstenhochzeit gefeiert. Wein, Tuch und Pelze sind gesucht wie nie.`);
      return true;
    },
  },
  {
    weight: 1,
    run: (state, month) => {
      if (month > 2 && month < 11) return false;
      const cities: CityId[] = ["hamburg", "bremen", "bruegge"];
      const city = pick(state, cities);
      const loss = kontorLoss(state, city, 0.1, 0.35);
      cue(state, "sturmflut", { stadt: CITY_BY_ID[city].name });
      log(state, "warning", `Eine Sturmflut überschwemmt die Speicher von ${CITY_BY_ID[city].name}.${loss}`);
      return true;
    },
  },
];

// ---------------------------------------------------------------- Geschichte

interface HistoricEvent {
  key: string;
  year: number;
  month: number;
  day: number;
  run: (state: GameState) => void;
}

const HISTORY: HistoricEvent[] = [
  {
    key: "karl1375", year: 1375, month: 10, day: 20,
    run: (state) => {
      addEffect(state, { kind: "kaiser", title: "Der Kaiser in Lübeck", cities: ["luebeck"], goods: ["wein", "tuch", "pelze", "wachs"], eqMult: 0.5, until: state.day + 28 });
      const honored = state.player.rank >= 3;
      if (honored) changeReputation(state, 6);
      cue(state, "kaiser", { name: `${state.player.firstName} ${state.player.familyName}`, rat: honored ? "ja" : "" });
      log(state, "chronicle", `Kaiser Karl IV. zieht mit großem Gefolge in Lübeck ein und nennt die Ratsherren „Herren“ – eine Ehre, die sonst nur Fürsten gebührt.${honored ? " Als Mitglied des Rates wirst du dem Kaiser vorgestellt (+6 Ansehen)." : ""} Wein, Tuch und Pelze sind für die Feste gesucht.`);
    },
  },
  {
    key: "waldemar1375", year: 1375, month: 10, day: 24,
    run: (state) => log(state, "chronicle", "König Waldemar IV. von Dänemark ist gestorben. Die Städte atmen auf – doch wer folgt ihm auf den Thron?"),
  },
  {
    key: "knochenhauer1384", year: 1384, month: 9, day: 16,
    run: (state) => {
      cue(state, "knochenhauer");
      log(state, "chronicle", "In Lübeck wird eine Verschwörung der Knochenhauer gegen den Rat aufgedeckt. Die Rädelsführer werden hingerichtet, die Stadt ist in Aufruhr.");
    },
  },
  {
    key: "vitalien1390", year: 1390, month: 4, day: 1,
    run: (state) => {
      addEffect(state, { kind: "vitalien", title: "Vitalienbrüder auf der Ostsee", cities: BALTIC, goods: [], eqMult: 1, piracy: 3.5, until: dayNumberOf(1398, 4, 1) });
      addEffect(state, { kind: "belagerung", title: "Stockholm belagert", cities: ["stockholm"], goods: ["getreide", "bier", "salz"], eqMult: 0.45, until: dayNumberOf(1392, 9, 1) });
      cue(state, "vitalienbrueder");
      log(state, "chronicle", "Die Königin Margarethe belagert Stockholm. Mecklenburgische Kaperfahrer – man nennt sie Vitalienbrüder – versorgen die Stadt und plündern dabei jedes Schiff, das ihnen begegnet. Die Ostsee wird gefährlich!");
    },
  },
  {
    key: "bergen1393", year: 1393, month: 4, day: 20,
    run: (state) => {
      const loss = kontorLoss(state, "bergen", 0.5, 0.9);
      addEffect(state, { kind: "sperre", title: "Bergen geplündert", cities: ["bergen"], goods: [], eqMult: 1, blocked: true, until: state.day + 42 });
      log(state, "chronicle", `Die Vitalienbrüder überfallen Bergen und brennen Teile der Stadt nieder!${loss}`);
    },
  },
  {
    key: "gotland1398", year: 1398, month: 3, day: 20,
    run: (state) => {
      state.effects = state.effects.filter((e) => e.kind !== "vitalien");
      log(state, "chronicle", "Der Deutsche Orden erobert Gotland und vertreibt die Vitalienbrüder aus Visby. Die Ostsee ist wieder sicherer.");
    },
  },
  {
    key: "stoertebeker1401", year: 1401, month: 10, day: 20,
    run: (state) => {
      cue(state, "stoertebeker");
      log(state, "chronicle", "In Hamburg wird der Seeräuber Klaus Störtebeker mit seinen Gesellen auf dem Grasbrook enthauptet. Das Volk strömt in Scharen herbei.");
    },
  },
];

/** Diese Tage erzählt die Kampagne auf ihre Weise */
const TOLD_BY_CAMPAIGN = ["karl1375", "knochenhauer1384", "stoertebeker1401"];

/** Was in übersprungenen Jahren geschah, gilt als geschehen */
export function skipHistory(state: GameState): void {
  for (const h of HISTORY) {
    if (dayNumberOf(h.year, h.month, h.day) <= state.day && !state.flags.includes(h.key)) state.flags.push(h.key);
  }
}

export function checkHistory(state: GameState): void {
  const d = dateOf(state.day);
  for (const h of HISTORY) {
    if (state.flags.includes(h.key)) continue;
    if (h.year === d.year && h.month === d.month && h.day === d.day) {
      state.flags.push(h.key);
      if (!state.campaign || !TOLD_BY_CAMPAIGN.includes(h.key)) h.run(state);
    }
  }
}

export function weeklyEvents(state: GameState): void {
  state.effects = state.effects.filter((e) => e.until > state.day);
  if (nextRandom(state) > 0.07) return;
  const month = dateOf(state.day).month;
  const total = RANDOM_EVENTS.reduce((s, e) => s + e.weight, 0);
  for (let tries = 0; tries < 3; tries++) {
    let r = nextRandom(state) * total;
    for (const e of RANDOM_EVENTS) {
      r -= e.weight;
      if (r <= 0) {
        if (e.run(state, month)) return;
        break;
      }
    }
  }
}
