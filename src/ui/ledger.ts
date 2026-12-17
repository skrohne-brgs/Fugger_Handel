// Reiter „Kontobuch“: Vermögen, laufende Kosten, Jahresbilanz und Kredite.
import { dateOf, dayNumberOf, formatDate } from "../engine/calendar";
import { GOODS, SHIP_TYPES } from "../engine/data";
import {
  LEDGER_LABELS, creditLimit, ledgerSum, loanOffers, netWorth, schossAmount, shipValue, totalDebt, weeklyInterest,
} from "../engine/finance";
import type { GameState } from "../engine/game";
import { weeklyGuardWages } from "../engine/intrigue";
import { kontorValue, weeklyWorkshopWages, workshopValue } from "../engine/production";
import type { LedgerCategory } from "../engine/state";
import { mark, num } from "./util";

export function weeklyCosts(s: GameState): { label: string; amount: number }[] {
  return [
    { label: "Heuer der Schiffsleute", amount: s.ships.reduce((a, x) => a + SHIP_TYPES[x.type].wages, 0) },
    { label: "Sold der Bewaffneten", amount: weeklyGuardWages(s) },
    { label: "Löhne der Betriebe", amount: weeklyWorkshopWages(s) },
    { label: "Zinsen", amount: weeklyInterest(s) },
  ].filter((c) => c.amount > 0);
}

export function ledgerHtml(s: GameState): string {
  return assetsHtml(s) + accountsHtml(s) + loansHtml(s);
}

function assetsHtml(s: GameState): string {
  let ships = 0;
  let goods = 0;
  let houses = 0;
  for (const x of s.ships) {
    ships += shipValue(x);
    for (const g of GOODS) goods += x.cost[g.id] ?? 0;
  }
  for (const k of Object.values(s.kontore)) {
    if (!k) continue;
    houses += kontorValue(k) + k.workshops.reduce((a, w) => a + workshopValue(w), 0);
    for (const g of GOODS) goods += k.cost[g.id] ?? 0;
  }
  const debt = totalDebt(s);
  const costs = weeklyCosts(s);
  const costSum = costs.reduce((a, c) => a + c.amount, 0);
  const d = dateOf(s.day);
  const martini = dayNumberOf(d.month > 11 || (d.month === 11 && d.day > 11) ? d.year + 1 : d.year, 11, 11);
  return `<section class="panel"><h2>Vermögen</h2>
    <table class="ledger">
      <tr><th>Silber in der Truhe</th><td class="num">${num(s.player.money)}</td></tr>
      <tr><th>Schiffe</th><td class="num">${num(ships)}</td></tr>
      <tr><th>Kontore und Betriebe</th><td class="num">${num(houses)}</td></tr>
      <tr><th>Waren (zum Einstandspreis)</th><td class="num">${num(goods)}</td></tr>
      ${debt ? `<tr class="neg"><th>Schulden</th><td class="num">−${num(debt)}</td></tr>` : ""}
      <tr class="total"><th>Reinvermögen</th><td class="num">${mark(netWorth(s))}</td></tr>
    </table>
    <h3 class="sub">Laufende Kosten je Woche</h3>
    <table class="ledger">
      ${costs.map((c) => `<tr><th>${c.label}</th><td class="num">${num(c.amount)}</td></tr>`).join("") || `<tr><th class="muted">keine</th><td></td></tr>`}
      <tr class="total"><th>Zusammen</th><td class="num">${mark(costSum)}</td></tr>
    </table>
    <p class="muted small">Zu Martini (${formatDate(martini)}) wird der Schoß fällig, die Vermögenssteuer der Stadt: nach heutigem Stand etwa ${mark(schossAmount(s))}.</p>
  </section>`;
}

function accountsHtml(s: GameState): string {
  const cats = Object.keys(LEDGER_LABELS) as LedgerCategory[];
  const cur = s.ledger.entries;
  const last = s.lastLedger?.entries;
  const rows = cats
    .filter((c) => cur[c] || last?.[c])
    .map((c) => {
      const a = cur[c] ?? 0;
      const b = last?.[c] ?? 0;
      return `<tr class="${c === "kredite" ? "muted" : ""}"><th>${LEDGER_LABELS[c]}</th><td class="num ${a < 0 ? "neg" : ""}">${a ? num(a) : ""}</td>${last ? `<td class="num ${b < 0 ? "neg" : ""}">${b ? num(b) : ""}</td>` : ""}</tr>`;
    })
    .join("");
  const sumA = ledgerSum(cur);
  const sumB = last ? ledgerSum(last) : 0;
  return `<section class="panel"><h2>Kontobuch</h2>
    <table class="ledger">
      <thead><tr><th></th><th class="num">${s.ledger.year}</th>${last ? `<th class="num">${s.lastLedger!.year}</th>` : ""}</tr></thead>
      <tbody>${rows || `<tr><th class="muted">Noch keine Buchungen in diesem Jahr.</th><td></td></tr>`}</tbody>
      <tfoot><tr class="total"><th>Gewinn / Verlust</th><td class="num ${sumA < 0 ? "neg" : ""}">${num(sumA)}</td>${last ? `<td class="num ${sumB < 0 ? "neg" : ""}">${num(sumB)}</td>` : ""}</tr></tfoot>
    </table>
    <p class="muted small">Kredite zählen nicht zum Gewinn – sie sind nur geliehen.</p>
  </section>`;
}

function loansHtml(s: GameState): string {
  const loans = s.loans.map((l) => {
    const due = l.dueDay - s.day;
    return `<div class="offer"><div><b>${l.lender}</b>: ${mark(l.principal)} zu ${(l.rate * 5200).toFixed(0)} % im Jahr<br/>
      <small class="${due < 28 ? "warn" : "muted"}">fällig am ${formatDate(l.dueDay)}${l.extended ? " (bereits verlängert)" : ""} · Zins ${num(l.principal * l.rate)} Mark/Woche</small></div>
      <button data-action="repay" data-loan="${l.id}" ${s.player.money >= l.principal ? "" : "disabled"}>Tilgen</button></div>`;
  }).join("");
  const offers = loanOffers(s).map((o, i) => `<div class="offer"><div><b>${o.lender}</b><br/><small class="muted">${mark(o.amount)} zu ${(o.rate * 5200).toFixed(0)} % im Jahr, Laufzeit ${o.weeks} Wochen</small></div>
    <button data-action="take-loan" data-index="${i}">Leihen</button></div>`).join("");
  return `<section class="panel"><h2>Kredite</h2>
    ${loans || `<p class="muted">Das Haus ist schuldenfrei.</p>`}
    <h3 class="sub">Angebote</h3>
    ${offers || `<p class="muted">Niemand leiht dir derzeit Geld.</p>`}
    <p class="muted small">Kreditrahmen: ${mark(creditLimit(s))}. Wer bei Fälligkeit nicht zahlt, bekommt einmal Aufschub – danach pfänden die Gläubiger.</p>
  </section>`;
}
