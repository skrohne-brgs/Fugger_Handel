// Phase 4: Ansehen, Stand, Wahlen, Ämter – der Weg zum Sprecher des Hansetags.
import { cue } from "./scenes";
import { dateOf, dayNumberOf, formatDate } from "./calendar";
import { netWorth } from "./finance";
import { openTrial } from "./intrigue";
import { nextRandom } from "./rng";
import { ageOf, book, fail, log, ok, type ElectionOffice, type GameState, type Gender, type Result } from "./state";

export interface Rank {
  level: number;
  title: Record<Gender, string>;
  /** kurze Beschreibung der Vorteile */
  perks: string;
}

export const RANKS: Rank[] = [
  { level: 0, title: { m: "Kaufmann", f: "Kauffrau" }, perks: "Ein ehrbares Handelshaus – mehr noch nicht." },
  { level: 1, title: { m: "Bruder der Kaufleutekompanie", f: "Schwester der Kaufleutekompanie" }, perks: "Zugang zu den Fernhändlern der Stadt. Voraussetzung für ein Ratsamt." },
  { level: 2, title: { m: "Junker der Zirkelgesellschaft", f: "Dame der Zirkelgesellschaft" }, perks: "Der vornehmste Kreis Lübecks. Bessere Wahlaussichten, günstigere Kredite." },
  { level: 3, title: { m: "Ratsherr", f: "Ratsherrin" }, perks: "Keine Akzise in Lübeck, Schutz vor Gericht, wachsendes Ansehen." },
  { level: 4, title: { m: "Bürgermeister", f: "Bürgermeisterin" }, perks: "Führt den Rat der Königin der Hanse. Starker Schutz vor Gericht." },
  { level: 5, title: { m: "Sprecher des Hansetags", f: "Sprecherin des Hansetags" }, perks: "Die Stimme der Hanse. Das Ziel ist erreicht." },
];

export function rankTitle(state: GameState, level = state.player.rank): string {
  return RANKS[level].title[state.player.gender];
}

export function changeReputation(state: GameState, delta: number): void {
  state.player.reputation = Math.max(0, Math.min(100, state.player.reputation + delta));
}

// ---------------------------------------------------------------- Mitgliedschaften

export const MEMBERSHIPS = [
  { level: 1, name: "Kaufleutekompanie", fee: 400, reputation: 10, worth: 2000, married: false },
  { level: 2, name: "Zirkelgesellschaft", fee: 2000, reputation: 30, worth: 8000, married: true },
];

export function membershipRequirements(state: GameState, level: number): string[] {
  const m = MEMBERSHIPS.find((x) => x.level === level);
  if (!m) return ["unbekannt"];
  const p = state.player;
  const missing: string[] = [];
  if (p.rank !== level - 1) missing.push(p.rank >= level ? "bereits Mitglied" : "erst die vorige Stufe");
  if (p.reputation < m.reputation) missing.push(`Ansehen ${m.reputation}`);
  if (netWorth(state) < m.worth) missing.push(`Vermögen ${m.worth} Mark`);
  if (m.married && !p.spouse) missing.push("verheiratet");
  if (p.money < m.fee) missing.push(`${m.fee} Mark Eintrittsgeld`);
  return missing;
}

export function joinSociety(state: GameState, level: number): Result {
  const m = MEMBERSHIPS.find((x) => x.level === level);
  if (!m) return fail("Unbekannte Gesellschaft.");
  const missing = membershipRequirements(state, level);
  if (missing.length) return fail(`Noch nicht möglich: ${missing.join(", ")}.`);
  book(state, "gesellschaft", -m.fee);
  state.player.rank = level;
  state.player.rankSince = state.day;
  changeReputation(state, 5);
  cue(state, "zirkel", { gesellschaft: m.name, name: state.player.firstName });
  log(state, "politics", `${state.player.firstName} ${state.player.familyName} wird feierlich in die ${m.name} aufgenommen.`);
  return ok(`Aufgenommen in die ${m.name}.`);
}

// ---------------------------------------------------------------- Stiftungen & Feste

export const FOUNDATIONS = [
  { id: "vikarie", name: "Eine Vikarie in St. Jakobi", cost: 1000, reputation: 6, text: "Ein Priester liest fortan täglich eine Messe für das Seelenheil des Hauses {family}." },
  { id: "altar", name: "Ein Altar in der Schiffergesellschaft", cost: 1500, reputation: 9, text: "Die Schiffer danken dem Haus {family} mit einem Altar, der ihren Schutzheiligen geweiht ist." },
  { id: "fenster", name: "Ein Glasfenster in St. Marien", cost: 2500, reputation: 13, text: "Ein prächtiges Fenster in St. Marien zeigt fortan das Wappen des Hauses {family}." },
  { id: "armenhaus", name: "Ein Armenhaus (Gotteswohnungen)", cost: 4000, reputation: 20, text: "Zwölf Gotteswohnungen für arme Witwen tragen nun den Namen {family}. Die Stadt spricht mit Ehrfurcht davon." },
];

export function donate(state: GameState, amount: number): Result {
  amount = Math.round(amount);
  if (amount < 20) return fail("Eine Spende sollte mindestens 20 Mark betragen.");
  if (state.player.money < amount) return fail("So viel Silber hast du nicht.");
  book(state, "gesellschaft", -amount);
  const gain = (0.35 * Math.sqrt(amount)) / (1 + state.player.donationsThisYear * 0.5);
  state.player.donationsThisYear++;
  changeReputation(state, gain);
  log(state, "politics", `Das Haus ${state.player.familyName} spendet ${amount} Mark für die Armen und die Kirche (+${gain.toFixed(1)} Ansehen).`);
  return ok(`Gespendet: ${amount} Mark (+${gain.toFixed(1)} Ansehen).`);
}

export function feastCost(state: GameState): number {
  return Math.round(250 + state.player.reputation * 8);
}

export function canFeast(state: GameState): boolean {
  return state.day - state.player.lastFeastDay >= 84;
}

export function holdFeast(state: GameState): Result {
  if (!canFeast(state)) return fail("Ein Gelage pro Vierteljahr – mehr wäre Prasserei.");
  const cost = feastCost(state);
  if (state.player.money < cost) return fail(`Ein standesgemäßes Gelage kostet ${cost} Mark.`);
  book(state, "gesellschaft", -cost);
  state.player.lastFeastDay = state.day;
  changeReputation(state, 5);
  cue(state, "gelage", { haus: state.player.familyName }, true);
  log(state, "politics", `Im Haus ${state.player.familyName} wird ein Gelage gegeben: Wildbret, Rheinwein und Spielleute. Die Gäste sprechen noch lange davon.`);
  return ok(`Ein glänzendes Fest (+5 Ansehen) für ${cost} Mark.`);
}

export function endow(state: GameState, foundationId: string): Result {
  const f = FOUNDATIONS.find((x) => x.id === foundationId);
  if (!f) return fail("Unbekannte Stiftung.");
  if (state.player.foundations.includes(f.id)) return fail("Diese Stiftung trägt bereits deinen Namen.");
  if (state.player.money < f.cost) return fail(`Die Stiftung kostet ${f.cost} Mark.`);
  book(state, "gesellschaft", -f.cost);
  state.player.foundations.push(f.id);
  changeReputation(state, f.reputation);
  log(state, "politics", f.text.replace("{family}", state.player.familyName));
  return ok(`${f.name} gestiftet (+${f.reputation} Ansehen).`);
}

// ---------------------------------------------------------------- Wahlen

export const OFFICE_NAMES: Record<ElectionOffice, string> = {
  rat: "Sitz im Rat",
  buergermeister: "Bürgermeisteramt",
  hansetag: "Sprecheramt des Hansetags",
};

const OFFICE_LEVEL: Record<ElectionOffice, number> = { rat: 3, buergermeister: 4, hansetag: 5 };
const OPPONENT_BASE: Record<ElectionOffice, number> = { rat: 36, buergermeister: 56, hansetag: 74 };

export function nextOffice(state: GameState): ElectionOffice | undefined {
  const r = state.player.rank;
  if (r === 1 || r === 2) return "rat";
  if (r === 3) return "buergermeister";
  if (r === 4) return "hansetag";
  return undefined;
}

export function officeRequirements(state: GameState, office: ElectionOffice): string[] {
  const p = state.player;
  const missing: string[] = [];
  const worth = netWorth(state);
  if (office === "rat") {
    if (p.rank < 1) missing.push("Mitglied der Kaufleutekompanie");
    if (p.reputation < 35) missing.push("Ansehen 35");
    if (worth < 6000) missing.push("Vermögen 6000 Mark");
    if (ageOf(state, p.birthDay) < 25) missing.push("Alter 25 Jahre");
  } else if (office === "buergermeister") {
    if (p.rank < 3) missing.push("Ratsmitglied");
    else if (state.day - p.rankSince < 365) missing.push("ein Jahr im Rat");
    if (p.reputation < 55) missing.push("Ansehen 55");
    if (worth < 15000) missing.push("Vermögen 15000 Mark");
  } else {
    if (p.rank < 4) missing.push("Bürgermeisteramt");
    if (p.reputation < 72) missing.push("Ansehen 72");
    if (worth < 35000) missing.push("Vermögen 35000 Mark");
  }
  if (state.trials.length) missing.push("kein laufendes Gerichtsverfahren");
  return missing;
}

/** Tag der nächsten Wahl für ein Amt */
export function nextElectionDay(state: GameState, office: ElectionOffice): number {
  const d = dateOf(state.day);
  if (office === "hansetag") {
    // Hansetag zu Johanni in geraden Jahren
    for (let y = d.year; y < d.year + 3; y++) {
      if (y % 2 !== 0) continue;
      const day = dayNumberOf(y, 6, 24);
      if (day > state.day) return day;
    }
  }
  // Ratssetzung zu Petri Stuhlfeier
  const thisYear = dayNumberOf(d.year, 2, 22);
  return thisYear > state.day ? thisYear : dayNumberOf(d.year + 1, 2, 22);
}

export function registerCandidacy(state: GameState): Result {
  const office = nextOffice(state);
  if (!office) return fail("Es gibt kein höheres Amt mehr.");
  if (office === "hansetag" && state.campaign) return fail("Darüber entscheidet das letzte Kapitel der Kampagne.");
  const missing = officeRequirements(state, office);
  if (missing.length) return fail(`Noch nicht wählbar: ${missing.join(", ")}.`);
  state.player.candidacy = office;
  log(state, "politics", `Das Haus ${state.player.familyName} bewirbt sich um den ${OFFICE_NAMES[office]}. Die Wahl ist am ${formatDate(nextElectionDay(state, office))}.`);
  return ok(`Kandidatur angemeldet – Wahl am ${formatDate(nextElectionDay(state, office))}.`);
}

export function withdrawCandidacy(state: GameState): Result {
  state.player.candidacy = undefined;
  return ok("Kandidatur zurückgezogen.");
}

/** Wie stark ist der stärkste Gegenkandidat? */
function opponentScore(state: GameState, office: ElectionOffice): { score: number; name: string } {
  let best = { score: OPPONENT_BASE[office] + nextRandom(state) * 16, name: "ein Kandidat der alten Ratsfamilien" };
  for (const r of state.rivals) {
    if (r.rank < OFFICE_LEVEL[office] - 1) continue;
    const s = r.reputation + nextRandom(state) * 16;
    if (s > best.score) best = { score: s, name: `${r.head} vom Haus ${r.family}` };
  }
  return best;
}

export function playerElectionScore(state: GameState): number {
  return state.player.reputation + state.player.rank * 2 + Math.sqrt(state.player.votesBought) / 2;
}

function runElection(state: GameState, office: ElectionOffice): void {
  const p = state.player;
  const missing = officeRequirements(state, office);
  const bribed = p.votesBought;
  const mine = playerElectionScore(state) + nextRandom(state) * 16;
  p.candidacy = undefined;
  p.votesBought = 0;
  if (missing.length) {
    log(state, "politics", `Die Wahl zum ${OFFICE_NAMES[office]} findet ohne dich statt – du erfüllst die Bedingungen nicht mehr (${missing.join(", ")}).`);
    return;
  }
  const opp = opponentScore(state, office);
  // Gekaufte Stimmen können auffliegen
  if (bribed > 0 && nextRandom(state) < bribed / (bribed + 3000)) {
    openTrial(state, "Stimmenkauf bei der Ratswahl", bribed > 1500 ? 3 : 2);
  }
  if (mine > opp.score) {
    p.rank = OFFICE_LEVEL[office];
    p.rankSince = state.day;
    changeReputation(state, 6);
    if (office === "hansetag") {
      state.victory = true;
      cue(state, "hansetag", { name: `${p.firstName} ${p.familyName}`, haus: p.familyName });
      log(state, "story", `Auf dem Hansetag zu Lübeck wählen die Ratssendboten aus Köln, Danzig, Riga und Brügge ${p.firstName} ${p.familyName} zum Haupt der Versammlung – ${rankTitle(state)}! Das Haus ${p.familyName} steht auf dem Gipfel. Der Oheim wäre stolz.`);
    } else {
      cue(state, "wahl", { name: `${p.firstName} ${p.familyName}`, titel: rankTitle(state) });
      log(state, "politics", `Die Glocken von St. Marien läuten: ${p.firstName} ${p.familyName} ist gewählt und nun ${rankTitle(state)}! Der Gegenkandidat, ${opp.name}, unterliegt.`);
    }
  } else {
    changeReputation(state, -2);
    cue(state, "wahl-verloren", { amt: OFFICE_NAMES[office], gegner: opp.name });
    log(state, "politics", `Die Wahl zum ${OFFICE_NAMES[office]} ist verloren. ${opp.name[0].toUpperCase()}${opp.name.slice(1)} erhält die Stimmen.`);
  }
}

/** Tägliche Prüfung auf Wahltermine */
export function checkElections(state: GameState): void {
  const d = dateOf(state.day);
  const office = state.player.candidacy;
  if (!office) return;
  if (office === "hansetag") {
    if (d.month === 6 && d.day === 24 && d.year % 2 === 0) runElection(state, office);
  } else if (d.month === 2 && d.day === 22) {
    runElection(state, office);
  }
}

/** Wöchentliche Veränderung des Ansehens */
export function weeklyReputation(state: GameState): void {
  const p = state.player;
  // Ämter bringen Ansehen, sonst verblasst es langsam über einem Sockel
  if (p.rank >= 3) changeReputation(state, 0.12 * (p.rank - 2));
  const floor = 5 + p.rank * 4;
  if (p.reputation > floor) changeReputation(state, -(p.reputation - floor) * 0.002);
  if (p.money < 0) changeReputation(state, -0.8);
}

/** Wird bei einer Verurteilung aufgerufen */
export function loseOffice(state: GameState): void {
  if (state.player.rank >= 3) {
    log(state, "politics", `${state.player.firstName} ${state.player.familyName} muss den Ratsstuhl räumen.`);
    state.player.rank = 2;
    state.player.rankSince = state.day;
  }
}
