// Phase 6: Das Hinterzimmer – Bestechung, Sabotage, Seeräuber und Gericht.
import { cue } from "./scenes";
import { formatDate } from "./calendar";
import { CITY_BY_ID, GOODS } from "./data";
import { nextRandom, randInt } from "./rng";
import { changeReputation, loseOffice } from "./society";
import {
  book, fail, log, nextId, ok, removeGoods,
  type GameState, type Result, type Rival, type Ship,
} from "./state";

export const GUARD_HIRE = 20;
export const GUARD_WAGE = 2;

export function maxGuards(ship: Ship): number {
  return ship.type === "kogge" ? 10 : 5;
}

export function setGuards(state: GameState, shipId: number, guards: number): Result {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship) return fail("Dieses Schiff gibt es nicht.");
  if (ship.location.kind !== "port") return fail("Bewaffnete heuert man im Hafen an.");
  const target = Math.max(0, Math.min(maxGuards(ship), Math.round(guards)));
  const extra = target - ship.guards;
  if (extra > 0) {
    const cost = extra * GUARD_HIRE;
    if (state.player.money < cost) return fail(`Handgeld für ${extra} Bewaffnete: ${cost} Mark.`);
    book(state, "heuer", -cost);
  }
  ship.guards = target;
  return ok(`Die „${ship.name}“ hat nun ${target} Bewaffnete an Bord.`);
}

export function weeklyGuardWages(state: GameState): number {
  return state.ships.reduce((s, x) => s + x.guards * GUARD_WAGE, 0);
}

// ---------------------------------------------------------------- Gericht

export function openTrial(state: GameState, charge: string, severity: number): void {
  const courtDay = state.day + randInt(state, 14, 28);
  state.trials.push({ id: nextId(state), charge, severity, courtDay, bribe: 0 });
  log(state, "warning", `Anklage vor dem Rat: ${charge}! Der Gerichtstag ist am ${formatDate(courtDay)}.`);
}

export function acquittalChance(state: GameState, trialId: number): number {
  const t = state.trials.find((x) => x.id === trialId);
  if (!t) return 0;
  const office = state.player.rank >= 4 ? 0.3 : state.player.rank >= 3 ? 0.2 : 0;
  const bribe = Math.min(0.4, t.bribe / (t.bribe + 300 * t.severity) * 0.6);
  return Math.min(0.9, 0.3 - t.severity * 0.05 + office + bribe);
}

export function bribeJudge(state: GameState, trialId: number, amount: number): Result {
  const t = state.trials.find((x) => x.id === trialId);
  if (!t) return fail("Dieses Verfahren gibt es nicht.");
  if (state.player.money < amount) return fail("So viel Silber hast du nicht.");
  book(state, "hinterzimmer", -amount);
  t.bribe += amount;
  // auch das kann auffliegen
  if (nextRandom(state) < 0.08) {
    t.severity = Math.min(3, t.severity + 1);
    log(state, "warning", "Ein Schöffe hat die Bestechung ausgeplaudert – die Anklage wiegt nun schwerer!");
    return ok("Das Geld wurde genommen – doch die Sache ist ruchbar geworden.");
  }
  return ok(`Ein Beutel mit ${amount} Mark wechselt diskret den Besitzer.`);
}

/** Gerichtstage abhalten (Berechnung vor dem Entfernen aus der Liste) */
export function holdCourt(state: GameState): void {
  for (const t of [...state.trials]) {
    if (t.courtDay > state.day) continue;
    const chance = acquittalChance(state, t.id);
    state.trials = state.trials.filter((x) => x !== t);
    if (nextRandom(state) < chance) {
      changeReputation(state, -2);
      cue(state, "gericht-frei", { klage: t.charge, name: state.player.firstName });
      log(state, "politics", `Gerichtstag in der Sache „${t.charge}“: ${state.player.firstName} ${state.player.familyName} wird freigesprochen. Ganz ohne Gerede geht es dennoch nicht ab.`);
    } else {
      const fine = t.severity * 450;
      book(state, "hinterzimmer", -fine);
      changeReputation(state, -t.severity * 7);
      cue(state, "gericht-schuldig", { klage: t.charge, name: state.player.firstName, busse: String(fine) });
      log(state, "warning", `Gerichtstag in der Sache „${t.charge}“: schuldig! Das Gericht verhängt eine Buße von ${fine} Mark. Das Ansehen des Hauses ist beschädigt.`);
      if (t.severity >= 2) loseOffice(state);
    }
  }
}

// ---------------------------------------------------------------- Ränke gegen Rivalen

export interface Scheme {
  id: "geruecht" | "sabotage" | "kaperei" | "stimmen";
  name: string;
  cost: number;
  risk: number;
  description: string;
}

export const SCHEMES: Scheme[] = [
  { id: "geruecht", name: "Gerüchte streuen", cost: 150, risk: 0.2, description: "Ein paar Krüge Bier für die Schwätzer am Hafen – bald glaubt man, das Haus sei unredlich." },
  { id: "sabotage", name: "Ein Schiff anbohren lassen", cost: 300, risk: 0.25, description: "Hafenknechte bohren ein Schiff des Rivalen an. Es muss lange auf die Werft." },
  { id: "kaperei", name: "Seeräuber anheuern", cost: 650, risk: 0.3, description: "Ein Kaperkapitän lauert einem Schiff des Rivalen auf. Die Hälfte der Beute gehört dir." },
];

function discovered(state: GameState, risk: number, charge: string, severity: number, rival: Rival): boolean {
  if (nextRandom(state) >= risk) return false;
  rival.grudge = Math.min(100, rival.grudge + 30);
  openTrial(state, charge, severity);
  return true;
}

export function runScheme(state: GameState, schemeId: Scheme["id"], rivalId: number): Result {
  const scheme = SCHEMES.find((s) => s.id === schemeId);
  const rival = state.rivals.find((r) => r.id === rivalId);
  if (!scheme || !rival) return fail("Das lässt sich nicht einfädeln.");
  if (state.player.money < scheme.cost) return fail(`Dafür brauchst du ${scheme.cost} Mark.`);
  book(state, "hinterzimmer", -scheme.cost);
  rival.grudge = Math.min(100, rival.grudge + 8);

  if (scheme.id === "geruecht") {
    const loss = randInt(state, 5, 11);
    rival.reputation = Math.max(0, rival.reputation - loss);
    log(state, "politics", `In den Schenken erzählt man sich üble Dinge über das Haus ${rival.family}.`);
    discovered(state, scheme.risk, `Verleumdung des Hauses ${rival.family}`, 1, rival);
    return ok(`Das Haus ${rival.family} verliert an Ansehen (−${loss}).`);
  }

  if (scheme.id === "sabotage") {
    const target = rival.ships.find((s) => s.location.kind === "port");
    if (!target) return ok("Alle Schiffe des Rivalen sind auf See – das Geld ist verloren.");
    target.condition = Math.max(5, target.condition - randInt(state, 35, 60));
    target.location = { kind: "port", city: target.location.kind === "port" ? target.location.city : rival.home };
    target.layupUntil = state.day + 28;
    log(state, "news", `In ${CITY_BY_ID[target.location.kind === "port" ? target.location.city : rival.home].name} ist die „${target.name}“ des Hauses ${rival.family} leckgeschlagen. Man rätselt über die Ursache.`);
    discovered(state, scheme.risk, `Anschlag auf ein Schiff des Hauses ${rival.family}`, 2, rival);
    return ok(`Die „${target.name}“ liegt vier Wochen auf der Werft.`);
  }

  // Kaperei
  const atSea = rival.ships.filter((s) => s.location.kind === "sea");
  const target = atSea[0] ?? rival.ships[0];
  if (!target) return ok("Der Rivale hat keine Schiffe – das Handgeld ist verloren.");
  if (nextRandom(state) < 0.6) {
    let loot = 0;
    for (const g of GOODS) {
      const q = target.cargo[g.id] ?? 0;
      if (q <= 0) continue;
      const cost = removeGoods(target, g.id, q);
      loot += cost;
    }
    const share = Math.round(loot * 0.5 + 100);
    book(state, "hinterzimmer", share);
    target.condition = Math.max(10, target.condition - 30);
    log(state, "news", `Seeräuber haben die „${target.name}“ des Hauses ${rival.family} ausgeplündert!`);
    discovered(state, scheme.risk, `Anstiftung zur Seeräuberei`, 3, rival);
    return ok(`Die Kaperer bringen dir ${share} Mark Anteil an der Beute.`);
  }
  log(state, "news", `Die „${target.name}“ des Hauses ${rival.family} konnte Seeräubern entkommen.`);
  discovered(state, scheme.risk * 1.3, `Anstiftung zur Seeräuberei`, 3, rival);
  return ok("Der Überfall ist misslungen.");
}

export const MAX_VOTE_BRIBE = 4000;

export function buyVotes(state: GameState, amount: number): Result {
  if (!state.player.candidacy) return fail("Stimmen kauft man erst, wenn man kandidiert.");
  if (state.player.money < amount) return fail("So viel Silber hast du nicht.");
  if (state.player.votesBought + amount > MAX_VOTE_BRIBE) return fail("Mehr Stimmen sind nicht zu kaufen.");
  book(state, "hinterzimmer", -amount);
  state.player.votesBought += amount;
  return ok(`${amount} Mark wandern in die richtigen Taschen. Je mehr Geld, desto eher fliegt es auf.`);
}

// ---------------------------------------------------------------- Seeräuber

/** Überfall auf ein Schiff des Spielers während der Fahrt? */
export function pirateAttack(state: GameState, ship: Ship, days: number, piracy: number): void {
  const chance = (days / 7) * 0.012 * piracy;
  if (nextRandom(state) >= chance) return;
  const strength = randInt(state, 20, 80) * Math.min(2, 0.7 + piracy * 0.3);
  const defense = 12 + ship.guards * 9;
  const to = ship.location.kind === "sea" ? CITY_BY_ID[ship.location.to].name : "";
  if (defense >= strength) {
    log(state, "voyage", `Vor ${to} griffen Seeräuber die „${ship.name}“ an – doch die Bewaffneten schlugen sie in die Flucht!`);
    if (ship.guards > 0 && nextRandom(state) < 0.3) ship.guards--;
    return;
  }
  const lost: string[] = [];
  for (const g of GOODS) {
    const q = ship.cargo[g.id] ?? 0;
    if (q <= 0) continue;
    const take = Math.ceil(q * (0.3 + nextRandom(state) * 0.4));
    removeGoods(ship, g.id, take);
    lost.push(`${take} Last ${g.name}`);
  }
  ship.condition = Math.max(5, ship.condition - randInt(state, 5, 20));
  ship.guards = Math.max(0, ship.guards - randInt(state, 1, 3));
  cue(state, "seeraeuber", { schiff: ship.name, nach: to });
  log(state, "warning", `Seeräuber haben die „${ship.name}“ auf dem Weg nach ${to} überfallen!${lost.length ? ` Geraubt: ${lost.join(", ")}.` : " Zum Glück war wenig zu holen."}`);
}

/** Seeräuber überfallen ein Rivalenschiff (vereinfachte Variante) */
export function pirateAttackRival(state: GameState, ship: Ship, days: number, piracy: number): boolean {
  if (nextRandom(state) >= (days / 7) * 0.008 * piracy) return false;
  for (const g of GOODS) {
    const q = ship.cargo[g.id] ?? 0;
    if (q > 0) removeGoods(ship, g.id, Math.ceil(q / 2));
  }
  return true;
}
