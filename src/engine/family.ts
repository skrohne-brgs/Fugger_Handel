// Phase 5: Familie – Alter, Brautwerbung, Kinder, Tod und Erbfolge.
import { cue } from "./scenes";
import { formatDate } from "./calendar";
import { CITIES, CITY_BY_ID } from "./data";
import { nextRandom, pick, randInt } from "./rng";
import { changeReputation } from "./society";
import {
  ageOf, book, fail, HOME_CITY, log, nextId, ok,
  type GameState, type Gender, type Person, type Result, type Suitor,
} from "./state";

export const MALE_NAMES = [
  "Hinrik", "Johann", "Hermann", "Gerd", "Tidemann", "Klaus", "Godeke", "Marquard",
  "Jakob", "Lambert", "Arnd", "Wolter", "Detlev", "Evert", "Hartwig", "Bernd",
];
export const FEMALE_NAMES = [
  "Gesche", "Telse", "Margarete", "Alheid", "Wobbeke", "Elisabeth", "Mette", "Taleke",
  "Grete", "Abelke", "Hille", "Beke", "Engel", "Katharina", "Gertrud", "Lucke",
];
const SUITOR_FAMILIES = [
  "Bonhorst", "Kerckhof", "Schepenstede", "van Lunen", "Westhof", "Wedemer",
  "Rodenborch", "Swartekop", "Brekewolt", "van Hasselt", "Hoveken", "Lange",
];

function randomName(state: GameState, gender: Gender): string {
  return pick(state, gender === "m" ? MALE_NAMES : FEMALE_NAMES);
}

export function generateSuitors(state: GameState): void {
  const gender: Gender = state.player.gender === "m" ? "f" : "m";
  const cities = CITIES.filter((c) => c.status === "hansestadt");
  state.suitors = [];
  for (let i = 0; i < 3; i++) {
    const prestige = randInt(state, 0, 12) + i * randInt(state, 8, 22);
    state.suitors.push({
      id: nextId(state),
      name: randomName(state, gender),
      gender,
      family: pick(state, SUITOR_FAMILIES),
      city: i === 0 ? HOME_CITY : pick(state, cities).id,
      birthDay: state.day - randInt(state, 16, 27) * 365 - randInt(state, 0, 364),
      dowry: 150 + prestige * 70 + randInt(state, 0, 300),
      prestige,
      affection: 0,
    });
  }
}

export function suitorLabel(s: Suitor): string {
  return `${s.name} ${s.family} aus ${CITY_BY_ID[s.city].name}`;
}

export function giftEffect(s: Suitor, amount: number): number {
  return Math.round((6 + amount / 12) * (30 / (30 + s.prestige)));
}

export function sendGift(state: GameState, suitorId: number, amount: number): Result {
  const s = state.suitors.find((x) => x.id === suitorId);
  if (!s) return fail("Diese Werbung ist nicht mehr möglich.");
  if (state.player.spouse) return fail("Du bist bereits verheiratet.");
  if (state.player.money < amount) return fail("So viel Silber hast du nicht.");
  book(state, "familie", -amount);
  const gain = giftEffect(s, amount);
  s.affection = Math.min(100, s.affection + gain);
  log(state, "family", `Ein Geschenk im Wert von ${amount} Mark geht an ${suitorLabel(s)}. Die Zuneigung wächst (${s.affection}/100).`);
  return ok(`Geschenk überbracht – Zuneigung ${s.affection}/100.`);
}

export function weddingCost(s: Suitor): number {
  return 150 + s.prestige * 12;
}

export function propose(state: GameState, suitorId: number): Result {
  const s = state.suitors.find((x) => x.id === suitorId);
  const p = state.player;
  if (!s) return fail("Diese Werbung ist nicht mehr möglich.");
  if (p.spouse) return fail("Du bist bereits verheiratet.");
  if (s.affection < 100) return fail(`${s.name} ist dir noch nicht genug zugetan (${s.affection}/100).`);
  if (p.reputation < s.prestige) {
    s.affection = 70;
    log(state, "family", `Die Familie ${s.family} weist den Antrag zurück: Das Haus ${p.familyName} sei nicht angesehen genug (verlangt: Ansehen ${s.prestige}).`);
    return fail(`Abgelehnt – die Familie ${s.family} verlangt Ansehen ${s.prestige}.`);
  }
  const cost = weddingCost(s);
  if (p.money < cost) return fail(`Die Hochzeit kostet ${cost} Mark.`);
  book(state, "familie", -cost);
  book(state, "familie", s.dowry);
  p.spouse = { name: s.name, gender: s.gender, birthDay: s.birthDay };
  changeReputation(state, 4 + s.prestige / 8);
  state.suitors = [];
  cue(state, "hochzeit", { name: p.firstName, gatte: s.name, haus: p.familyName, familie: s.family });
  log(state, "family", `Hochzeit! ${p.firstName} ${p.familyName} und ${suitorLabel(s)} geben sich in St. Marien das Jawort. Die Mitgift beträgt ${s.dowry} Mark, das Fest kostet ${cost} Mark.`);
  return ok(`Verheiratet mit ${s.name} – Mitgift ${s.dowry} Mark.`);
}

// ---------------------------------------------------------------- Leben und Sterben

/** jährliche Sterbewahrscheinlichkeit */
function annualDeath(age: number): number {
  return Math.min(0.5, 0.003 * Math.exp((age - 25) * 0.08));
}

function plagueAtHome(state: GameState): boolean {
  return state.effects.some((e) => e.kind === "pest" && e.cities.includes(HOME_CITY) && e.until > state.day);
}

export function weeklyFamily(state: GameState): void {
  const p = state.player;
  const plague = plagueAtHome(state) ? 4 : 1;

  // Kinder werden geboren
  if (p.spouse && p.children.length < 8) {
    const mother = p.gender === "f" ? p.birthDay : p.spouse.gender === "f" ? p.spouse.birthDay : undefined;
    if (mother !== undefined) {
      const age = ageOf(state, mother);
      if (age >= 16 && age < 42 && nextRandom(state) < 0.3 / 52) {
        const gender: Gender = nextRandom(state) < 0.5 ? "m" : "f";
        const child: Person = { name: randomName(state, gender), gender, birthDay: state.day };
        p.children.push(child);
        cue(state, "geburt", { kind: child.name, art: gender === "m" ? "Ein Sohn" : "Eine Tochter", haus: p.familyName });
        log(state, "family", `Freudige Kunde: ${gender === "m" ? "Ein Sohn" : "Eine Tochter"} ist geboren! Das Kind wird auf den Namen ${child.name} getauft.`);
        if (nextRandom(state) < 0.02 && !(state.campaign && p.gender === "f")) {
          log(state, "family", `Doch die Geburt war schwer – ${p.gender === "f" ? p.firstName : p.spouse.name} erholt sich nicht mehr und stirbt im Kindbett.`);
          if (p.gender === "f") return die(state, "im Kindbett");
          p.spouse = undefined;
        }
      }
    }
  }
  // Kindersterblichkeit
  for (const c of [...p.children]) {
    const age = ageOf(state, c.birthDay);
    if (age < 6 && nextRandom(state) < (0.03 * plague) / 52) {
      p.children = p.children.filter((x) => x !== c);
      log(state, "family", `Trauer im Haus ${p.familyName}: Das Kind ${c.name} ist gestorben. Es wurde nur ${age === 0 ? "wenige Monate" : `${age} Jahre`} alt.`);
    }
    if (age === 16 && state.day - c.birthDay - 16 * 365 < 7) {
      log(state, "family", `${c.name} ist nun sechzehn Jahre alt und ${c.gender === "m" ? "lernt" : "lernt"} im Kontor das Kaufmannshandwerk.`);
    }
  }
  // Tod des Ehepartners
  if (p.spouse && nextRandom(state) < (annualDeath(ageOf(state, p.spouse.birthDay)) * plague) / 52) {
    cue(state, "trauer", { name: p.spouse.name, haus: p.familyName });
    log(state, "family", `${p.spouse.name}, ${p.spouse.gender === "f" ? "die Ehefrau" : "der Ehemann"} von ${p.firstName}, ist ${plague > 1 ? "an der Pest" : "nach kurzer Krankheit"} gestorben.`);
    p.spouse = undefined;
    if (!state.suitors.length) generateSuitors(state);
  }
  // Tod des Hausherrn – in der Kampagne bestimmt die Geschichte, wer stirbt
  if (!state.campaign && nextRandom(state) < (annualDeath(ageOf(state, p.birthDay)) * plague) / 52) {
    const age = ageOf(state, p.birthDay);
    die(state, plague > 1 ? "an der Pest" : age < 45 ? "an einem hitzigen Fieber" : age < 60 ? "nach kurzer, schwerer Krankheit" : "nach einem erfüllten Leben");
  }
}

/** Das Oberhaupt stirbt – Erbfolge */
export function die(state: GameState, cause: string): void {
  const p = state.player;
  const age = ageOf(state, p.birthDay);
  cue(state, "trauer", { name: `${p.firstName} ${p.familyName}`, haus: p.familyName, alter: String(age) });
  log(state, "story", `${p.firstName} ${p.familyName} ist am ${formatDate(state.day)} ${cause} verstorben, im Alter von ${age} Jahren. Die Glocken von St. Marien läuten.`);
  const heirs = [...p.children].sort((a, b) => a.birthDay - b.birthDay);
  const heir = heirs[0];
  if (heir) {
    const siblings = heirs.slice(1);
    if (siblings.length && p.money > 0) {
      const share = Math.round(p.money * Math.min(0.4, siblings.length * 0.08));
      book(state, "familie", -share);
      log(state, "family", `Die Geschwister ${siblings.map((s) => s.name).join(", ")} erhalten ihr Erbteil von zusammen ${share} Mark.`);
    }
    const heirAge = ageOf(state, heir.birthDay);
    succeed(state, heir, 0.6);
    p.children = [];
    log(state, "story", heirAge < 16
      ? `${heir.name} ist erst ${heirAge} Jahre alt. Unter der Vormundschaft des Rates führt der alte Faktor die Geschäfte im Namen des jungen Erben.`
      : `${heir.name} ${p.familyName}, ${heirAge} Jahre alt, übernimmt das Haus. Möge ${heir.gender === "m" ? "er" : "sie"} es mehren!`);
    p.spouse = undefined;
  } else if (p.spouse) {
    const spouse = p.spouse;
    p.spouse = undefined;
    succeed(state, spouse, 0.7);
    log(state, "story", `${spouse.name} führt als ${spouse.gender === "f" ? "Witwe" : "Witwer"} das Haus ${p.familyName} weiter.`);
  } else {
    // Kein Kind, kein Gatte: wie einst beim Oheim erbt ein Neffe oder eine Nichte –
    // doch die Kirche verlangt ein großes Seelgerät, und das Ansehen ist größtenteils dahin.
    const gender: Gender = nextRandom(state) < 0.5 ? "m" : "f";
    const relative: Person = {
      name: randomName(state, gender), gender,
      birthDay: state.day - (19 + Math.floor(nextRandom(state) * 8)) * 365,
    };
    if (p.money > 0) {
      const soulGift = Math.round(p.money * 0.4);
      book(state, "familie", -soulGift);
      log(state, "family", `Für das Seelenheil des Verstorbenen fallen ${soulGift} Mark als Seelgerät an St. Marien.`);
    }
    succeed(state, relative, 0.35);
    log(state, "story", `Ohne Kinder und Gatten bleibt nur die Verwandtschaft: ${relative.gender === "m" ? "Ein Neffe" : "Eine Nichte"} aus dem Holsteinischen, ${relative.name}, ${ageOf(state, relative.birthDay)} Jahre alt, reist an und übernimmt das Haus ${p.familyName}. Wie damals, als alles mit einem Testament begann.`);
  }
  generateSuitors(state);
}

function succeed(state: GameState, heir: Person, keepReputation: number): void {
  const p = state.player;
  p.firstName = heir.name;
  p.gender = heir.gender;
  p.birthDay = heir.birthDay;
  p.generation++;
  p.reputation = p.reputation * keepReputation;
  if (p.rank > 2) p.rank = 2;
  p.rankSince = state.day;
  p.candidacy = undefined;
  p.votesBought = 0;
  cue(state, "erbfolge", { name: heir.name, haus: p.familyName, generation: String(p.generation) });
}
