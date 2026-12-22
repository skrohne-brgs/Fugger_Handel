// Phase 3: Vermögen, Kredite, Steuern und das Kontobuch.
import { dateOf, formatDate } from "./calendar";
import { CITY_BY_ID, GOODS, SHIP_TYPES, type CityId } from "./data";
import { kontorValue, workshopValue } from "./production";
import { book, fail, log, nextId, ok, type GameState, type LedgerCategory, type Result, type Ship } from "./state";

export function shipValue(ship: Ship): number {
  return Math.round(SHIP_TYPES[ship.type].price * 0.6 * (ship.condition / 100));
}

export function totalDebt(state: GameState): number {
  const inherited = state.campaign?.debts.reduce((s, d) => s + d.amount, 0) ?? 0;
  return inherited + state.loans.reduce((s, l) => s + l.principal, 0);
}

/** Sachwerte: Schiffe, Ladung, Kontore, Betriebe, Lagerbestand */
export function assetValue(state: GameState): number {
  let v = 0;
  for (const s of state.ships) {
    v += shipValue(s);
    for (const g of GOODS) v += s.cost[g.id] ?? 0;
  }
  for (const k of Object.values(state.kontore)) {
    if (!k) continue;
    v += kontorValue(k);
    for (const w of k.workshops) v += workshopValue(w);
    for (const g of GOODS) v += k.cost[g.id] ?? 0;
  }
  return Math.round(v);
}

/** Reinvermögen = Silber + Sachwerte − Schulden */
export function netWorth(state: GameState): number {
  return Math.round(state.player.money + assetValue(state) - totalDebt(state));
}

// ---------------------------------------------------------------- Abgaben

/** Akzise auf Verkäufe, je nach Hafen */
export function salesTaxRate(state: GameState, city: CityId): number {
  const status = CITY_BY_ID[city].status;
  if (city === "luebeck" && state.player.rank >= 3) return 0;
  if (status === "hansestadt") return 0.02;
  if (status === "kontor") return 0.01;
  return 0.04;
}

/** Hafengeld beim Einlaufen */
export function harborFee(ship: Ship): number {
  return Math.round(3 + SHIP_TYPES[ship.type].capacity * 0.1);
}

/** Schoß – jährliche Vermögenssteuer zu Martini */
export function schossAmount(state: GameState): number {
  return Math.round(assetValue(state) * 0.01 + Math.max(0, state.player.money) * 0.0025);
}

// ---------------------------------------------------------------- Kredite

export interface LoanOffer {
  lender: string;
  amount: number;
  rate: number;
  weeks: number;
}

/** Wie viel Kredit gibt man dem Haus? */
export function creditLimit(state: GameState): number {
  const base = 800 + Math.max(0, netWorth(state)) * 0.6 + state.player.reputation * 40;
  return Math.max(0, Math.round(base - totalDebt(state)));
}

export function loanOffers(state: GameState): LoanOffer[] {
  const discount = state.player.rank * 0.0004 + state.player.reputation * 0.00002;
  const limit = creditLimit(state);
  const offers: LoanOffer[] = [
    { lender: "Wechsler am Kohlmarkt", amount: 500, rate: 0.006, weeks: 26 },
    { lender: "Rentenkauf beim Rat der Stadt", amount: 2000, rate: 0.0045, weeks: 52 },
    { lender: "Lombardische Bank zu Brügge", amount: 6000, rate: 0.007, weeks: 78 },
  ];
  return offers
    .map((o) => ({ ...o, rate: Math.max(0.0025, o.rate - discount) }))
    .filter((o) => o.amount <= limit);
}

export function takeLoan(state: GameState, offer: LoanOffer): Result {
  const match = loanOffers(state).find((o) => o.lender === offer.lender && o.amount === offer.amount);
  if (!match) return fail("Dieses Darlehen bekommst du nicht – deine Sicherheiten reichen nicht.");
  state.loans.push({
    id: nextId(state), lender: match.lender, principal: match.amount, rate: match.rate,
    dueDay: state.day + match.weeks * 7, extended: false,
  });
  book(state, "kredite", match.amount);
  log(state, "trade", `${match.lender} leiht dem Haus ${match.amount} Mark zu ${(match.rate * 5200).toFixed(0)} vom Hundert im Jahr, rückzahlbar bis ${formatDate(state.day + match.weeks * 7)}.`);
  return ok(`${match.amount} Mark geliehen.`);
}

export function repayLoan(state: GameState, loanId: number): Result {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return fail("Diesen Kredit gibt es nicht.");
  if (state.player.money < loan.principal) return fail(`Zur Tilgung brauchst du ${loan.principal} Mark.`);
  book(state, "kredite", -loan.principal);
  state.loans = state.loans.filter((l) => l !== loan);
  log(state, "trade", `Das Darlehen bei ${loan.lender} über ${loan.principal} Mark ist getilgt.`);
  return ok("Kredit getilgt.");
}

export function weeklyInterest(state: GameState): number {
  return Math.round(state.loans.reduce((s, l) => s + l.principal * l.rate, 0));
}

/** Zinsen zahlen, fällige Kredite eintreiben */
export function runLoans(state: GameState): void {
  const interest = weeklyInterest(state);
  if (interest > 0) book(state, "zinsen", -interest);
  for (const loan of [...state.loans]) {
    if (loan.dueDay > state.day) continue;
    if (state.player.money >= loan.principal) {
      book(state, "kredite", -loan.principal);
      state.loans = state.loans.filter((l) => l !== loan);
      log(state, "trade", `Das Darlehen bei ${loan.lender} ist fällig und wurde mit ${loan.principal} Mark beglichen.`);
    } else if (!loan.extended) {
      loan.extended = true;
      loan.dueDay = state.day + 12 * 7;
      loan.rate += 0.002;
      state.player.reputation = Math.max(0, state.player.reputation - 5);
      log(state, "warning", `Das Darlehen bei ${loan.lender} kann nicht zurückgezahlt werden. Der Gläubiger gewährt Aufschub bis ${formatDate(loan.dueDay)} – zu höherem Zins. Man spricht darüber in der Stadt.`);
    } else {
      // Pfändung: der Gläubiger nimmt sich, was da ist
      state.player.reputation = Math.max(0, state.player.reputation - 12);
      book(state, "kredite", -loan.principal);
      state.loans = state.loans.filter((l) => l !== loan);
      log(state, "warning", `${loan.lender} lässt pfänden! Die Schuld von ${loan.principal} Mark wird eingetrieben – das Ansehen des Hauses leidet schwer.`);
    }
  }
}

// ---------------------------------------------------------------- Kontobuch

export const LEDGER_LABELS: Record<LedgerCategory, string> = {
  verkauf: "Warenverkäufe",
  einkauf: "Wareneinkäufe",
  produktion: "Löhne der Betriebe",
  heuer: "Heuer der Schiffsleute",
  zinsen: "Zinsen",
  steuern: "Zölle, Akzise und Schoß",
  schiffe: "Schiffe und Ausbesserung",
  immobilien: "Kontore und Betriebe",
  gesellschaft: "Stiftungen, Feste, Gebühren",
  familie: "Familie, Mitgift, Erbteile",
  hinterzimmer: "Hinterzimmer und Gericht",
  kredite: "Kredite (Aufnahme / Tilgung)",
  sonstiges: "Sonstiges",
};

export function ledgerSum(entries: Partial<Record<LedgerCategory, number>>, withCredit = false): number {
  return Object.entries(entries).reduce((s, [k, v]) => (k === "kredite" && !withCredit ? s : s + (v ?? 0)), 0);
}

/** Jahreswechsel: Bilanz ziehen */
export function rollLedger(state: GameState): void {
  const y = dateOf(state.day).year;
  if (state.ledger.year === y) return;
  const result = ledgerSum(state.ledger.entries);
  log(state, "story", `Jahresbilanz ${state.ledger.year}: Das Haus ${state.player.familyName} hat ${result >= 0 ? `einen Überschuss von ${result}` : `einen Verlust von ${-result}`} Mark erwirtschaftet. Reinvermögen: ${netWorth(state)} Mark.`);
  state.lastLedger = state.ledger;
  state.ledger = { year: y, entries: {} };
}
