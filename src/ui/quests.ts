// Auftragsbuch, Merkzettel auf der Karte und der Rückblick am Ende eines Kapitels.
import { formatDate } from "../engine/calendar";
import {
  chapterOf, goalDone, letterDef, mainGoalsDone, openDebt, visibleGoals, weeksLeft,
} from "../engine/campaign/campaign";
import { PERSONS } from "../engine/campaign/personen";
import type { Goal } from "../engine/campaign/types";
import { netWorth } from "../engine/finance";
import type { GameState } from "../engine/state";
import { portraitUrl } from "./letters";
import { escapeHtml, mark } from "./util";

const ORDINALS = ["", "Erstes", "Zweites", "Drittes", "Viertes", "Fünftes", "Sechstes"];

export function chapterLabel(s: GameState): string {
  const c = chapterOf(s);
  return c ? `${ORDINALS[c.number]} Kapitel: ${c.title}` : "";
}

function weeksText(n: number): string {
  return n === 0 ? "letzte Woche" : n === 1 ? "noch 1 Woche" : `noch ${n} Wochen`;
}

function goalHtml(s: GameState, g: Goal): string {
  const done = goalDone(s, g.id);
  const p = g.progress?.(s);
  const bar = p && !done
    ? `<div class="bars single"><div class="bar rep"><span style="width:${Math.round((100 * p.value) / Math.max(1, p.target))}%"></span></div><span class="bar-label">${p.value} von ${p.target} ${p.unit ?? ""}</span></div>`
    : "";
  return `<li class="goal ${done ? "done" : ""} ${g.main ? "main" : ""}"><b>${escapeHtml(g.title)}</b>${done ? `<span class="badge home">erfüllt</span>` : ""}
    ${done ? "" : `<p>${escapeHtml(g.text(s))}</p>${bar}${g.reward ? `<small class="muted">Belohnung: ${escapeHtml(g.reward.text)}</small>` : ""}`}</li>`;
}

function debtsHtml(s: GameState): string {
  const c = chapterOf(s)!;
  const rows = s.campaign!.debts.map((d) => {
    const who = c.creditors[d.id];
    if (d.amount <= 0) return `<div class="debt settled"><div><b>${escapeHtml(who.name)}</b></div><span class="badge home">erledigt</span></div>`;
    const pay = [100, 500].filter((a) => a < d.amount).map((a) =>
      `<button class="trade" data-action="pay-debt" data-debt="${d.id}" data-amount="${a}" ${s.player.money >= a ? "" : "disabled"}>${a}</button>`).join("");
    return `<div class="debt"><div><b>${escapeHtml(who.name)}</b><small class="muted">${escapeHtml(who.note)}</small></div>
      <div class="debt-pay"><span class="debt-sum">${mark(d.amount)}</span><div class="btn-group">${pay}<button class="trade" data-action="pay-debt" data-debt="${d.id}" data-amount="${d.amount}" ${s.player.money >= d.amount ? "" : "disabled"}>alles</button></div></div></div>`;
  });
  return `<section class="panel"><h2>Die Gläubiger</h2>${rows.join("")}</section>`;
}

export function questsHtml(s: GameState): string {
  const c = chapterOf(s);
  if (!c || !s.campaign) return "";
  const goals = visibleGoals(s);
  const order = [...goals.filter((g) => g.main), ...goals.filter((g) => !g.main && !goalDone(s, g.id)), ...goals.filter((g) => !g.main && goalDone(s, g.id))];
  const finish = mainGoalsDone(s) && s.campaign.status === "laufend"
    ? `<div class="offer finish"><div><b>Das Hauptziel ist erreicht.</b><br /><small class="muted">Offene Nebenaufträge verfallen mit dem Kapitel. Spätestens zu Martini endet es von selbst.</small></div><button class="primary" data-action="finish-chapter">Kapitel abschließen</button></div>`
    : "";
  const letters = [...s.campaign.letters].filter((l) => l.closed).reverse().map((l) => {
    const def = letterDef(s, l.id);
    if (!def) return "";
    return `<li><button class="link-row" data-action="reread" data-letter="${l.id}"><img src="${portraitUrl(def.from)}" alt="" loading="lazy" /><span><b>${escapeHtml(def.title)}</b><small>${PERSONS[def.from].name}, ${formatDate(l.day)}</small></span></button></li>`;
  }).join("");
  return `<section class="panel"><h2>${chapterLabel(s)}</h2>
      <p class="deadline ${weeksLeft(s) < 13 ? "warn" : ""}">Frist: ${formatDate(c.deadline)}, ${weeksText(weeksLeft(s))}</p>
      ${finish}<ul class="goals">${order.map((g) => goalHtml(s, g)).join("")}</ul></section>
    ${debtsHtml(s)}
    <section class="panel"><h2>Briefe und Gespräche</h2><ul class="letters">${letters}</ul></section>`;
}

/** Kleiner Zettel auf der Karte: Was ist als Nächstes zu tun? */
export function trackerHtml(s: GameState): string {
  const c = chapterOf(s);
  if (!c || s.campaign?.status !== "laufend") return "";
  const next = visibleGoals(s).filter((g) => !g.main && !goalDone(s, g.id)).slice(0, 2);
  const debt = openDebt(s);
  return `<button class="tracker" data-action="tab" data-tab="auftraege" title="Auftragsbuch öffnen">
    <b>${debt > 0 ? `${mark(debt)} Schulden` : "Schuldenfrei"}</b><small>${weeksText(weeksLeft(s))} bis Martini</small>
    ${next.map((g) => `<span>${escapeHtml(g.title)}</span>`).join("")}</button>`;
}

/** Ende eines Kapitels, gewonnen oder verloren */
export function chapterEndHtml(s: GameState): string {
  const c = chapterOf(s)!;
  if (s.campaign!.status === "geschafft") {
    const side = c.goals.filter((g) => !g.main);
    return `<div class="letter chapter-end"><h1>${escapeHtml(c.title)}</h1><p class="subtitle">${ORDINALS[c.number]} Kapitel abgeschlossen, ${formatDate(s.day)}</p>
      <div class="letter-body"><p>Das Haus ${escapeHtml(s.player.familyName)} besitzt ein Reinvermögen von ${mark(netWorth(s))}. Von ${side.length} Nebenaufträgen hast du ${side.filter((g) => goalDone(s, g.id)).length || "keinen"} erfüllt.</p>
      ${c.review(s).map((t) => `<p>${escapeHtml(t)}</p>`).join("")}</div>
      <p class="muted">Das zweite Kapitel ist noch nicht geschrieben. Dieser Stand bleibt dafür aufgehoben.</p>
      <div class="actions"><button data-action="retry-ask">Kapitel wiederholen</button><button data-action="to-free">Als freies Spiel weiterführen</button><button class="primary" data-action="menu" autofocus>Zum Hauptmenü</button></div></div>`;
  }
  return `<div class="dialog"><h3>${s.gameOver ? `Das Ende des Hauses ${escapeHtml(s.player.familyName)}` : "Die Frist ist verstrichen"}</h3>
    <p>${escapeHtml(s.gameOver ?? `Zu Martini waren noch ${mark(openDebt(s))} offen. Hermen Stenvort hat das Haus in der Mengstraße übernommen.`)}</p>
    <p class="muted">Du kannst das Kapitel von vorn beginnen. Andere Entscheidungen führen zu einem anderen Verlauf.</p>
    <div class="actions"><button data-action="menu">Zum Hauptmenü</button><button class="primary" data-action="retry" autofocus>Kapitel wiederholen</button></div></div>`;
}
