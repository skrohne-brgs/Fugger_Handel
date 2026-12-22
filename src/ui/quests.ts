// Auftragsbuch, Merkzettel auf der Karte und der Rückblick am Ende eines Kapitels.
import { formatDate } from "../engine/calendar";
import {
  availableAt, chapterOf, deliveredQty, goalDone, letterDef, mainGoalsDone, openDebt, visibleGoals, weeksLeft,
} from "../engine/campaign/campaign";
import { personAt } from "../engine/campaign/personen";
import { hasNextChapter } from "../engine/campaign/start";
import type { Goal } from "../engine/campaign/types";
import { CITY_BY_ID, GOOD_BY_ID } from "../engine/data";
import { netWorth } from "../engine/finance";
import type { GameState } from "../engine/state";
import { portraitUrl } from "./letters";
import type { Track } from "./music";
import type { PictureId } from "./pictures";
import { escapeHtml, mark } from "./util";

const ORDINALS = ["", "Erstes", "Zweites", "Drittes", "Viertes", "Fünftes", "Sechstes"];

export function chapterLabel(s: GameState): string {
  const c = chapterOf(s);
  return c ? `${ORDINALS[c.number]} Kapitel: ${c.title}` : "";
}

function weeksText(n: number): string {
  return n === 0 ? "letzte Woche" : n === 1 ? "noch 1 Woche" : `noch ${n} Wochen`;
}

function barHtml(value: number, target: number, unit: string): string {
  return `<div class="bars single"><div class="bar rep"><span style="width:${Math.round((100 * value) / Math.max(1, target))}%"></span></div><span class="bar-label">${value} von ${target} ${unit}</span></div>`;
}

/** Wie viel lässt sich gerade abliefern? */
function deliverable(s: GameState, g: Goal): number {
  const d = g.delivery;
  return d && !goalDone(s, g.id) ? Math.min(d.qty - deliveredQty(s, g.id), availableAt(s, d.city, d.good)) : 0;
}

/** Liegt für einen Auftrag Ware am richtigen Ort bereit? */
export function readyToDeliver(s: GameState): boolean {
  return s.campaign?.status === "laufend" && visibleGoals(s).some((g) => deliverable(s, g) > 0);
}

function deliveryHtml(s: GameState, g: Goal): string {
  const d = g.delivery!;
  const n = deliverable(s, g);
  const good = GOOD_BY_ID[d.good].name;
  const city = CITY_BY_ID[d.city].name;
  return `${barHtml(deliveredQty(s, g.id), d.qty, `Last ${good}`)}
    <div class="delivery"><small class="muted">${mark(d.pay)} je Last, zahlbar in ${city}</small>
    <button class="trade" data-action="deliver" data-goal="${g.id}" ${n > 0 ? "" : "disabled"}>${n > 0 ? `${n} Last abliefern` : "nichts vor Ort"}</button></div>`;
}

function goalHtml(s: GameState, g: Goal): string {
  const done = goalDone(s, g.id);
  const p = g.progress?.(s);
  const bar = g.delivery ? deliveryHtml(s, g) : p ? barHtml(p.value, p.target, p.unit ?? "") : "";
  return `<li class="goal ${done ? "done" : ""} ${g.main ? "main" : ""}"><b>${escapeHtml(g.title)}</b>${done ? `<span class="badge home">erfüllt</span>` : ""}
    ${done ? "" : `<p>${escapeHtml(g.text(s))}</p>${bar}${g.reward ? `<small class="muted">Belohnung: ${escapeHtml(g.reward.text)}</small>` : ""}`}</li>`;
}

function debtsHtml(s: GameState): string {
  if (!s.campaign!.debts.length) return "";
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
  const end = c.finish ?? { label: "Kapitel abschließen", note: "Offene Nebenaufträge verfallen mit dem Kapitel. Spätestens zu Martini endet es von selbst." };
  const finish = mainGoalsDone(s) && s.campaign.status === "laufend"
    ? `<div class="offer finish"><div><b>Das Hauptziel ist erreicht.</b><br /><small class="muted">${escapeHtml(end.note)}</small></div><button class="primary" data-action="finish-chapter">${escapeHtml(end.label)}</button></div>`
    : "";
  const closed = [...s.campaign.letters].filter((l) => l.closed).reverse();
  const row = (l: (typeof closed)[number]) => {
    const def = letterDef(s, l.id);
    if (!def) return "";
    const who = personAt(def.from, l.day);
    return `<li><button class="link-row" data-action="reread" data-letter="${l.id}"><img src="${portraitUrl(who.portrait)}" alt="" loading="lazy" /><span><b>${escapeHtml(def.title)}</b><small>${who.name}, ${formatDate(l.day)}</small></span></button></li>`;
  };
  const letters = closed.filter((l) => l.id in c.letters).map(row).join("");
  const older = closed.filter((l) => !(l.id in c.letters)).map(row).join("");
  return `<section class="panel"><h2>${chapterLabel(s)}</h2>
      <p class="deadline ${weeksLeft(s) < 13 ? "warn" : ""}">Frist: ${formatDate(c.deadline)}, ${weeksText(weeksLeft(s))}</p>
      ${finish}<ul class="goals">${order.map((g) => goalHtml(s, g)).join("")}</ul></section>
    ${debtsHtml(s)}
    <section class="panel"><h2>Briefe und Gespräche</h2><ul class="letters">${letters}</ul>${older ? `<details><summary>Aus früheren Kapiteln</summary><ul class="letters">${older}</ul></details>` : ""}</section>`;
}

/** Kleiner Zettel auf der Karte: Was ist als Nächstes zu tun? */
export function trackerHtml(s: GameState): string {
  const c = chapterOf(s);
  if (!c || s.campaign?.status !== "laufend") return "";
  const debt = openDebt(s);
  const open = visibleGoals(s).filter((g) => !goalDone(s, g.id));
  // Hauptziele mit eigenem Zähler stehen schon in der Überschrift
  const next = [...open.filter((g) => g.main && !g.progress && c.tracker), ...open.filter((g) => !g.main)].slice(0, 3);
  const head = c.tracker?.(s) ?? (debt > 0 ? `${mark(debt)} Schulden` : "Schuldenfrei");
  return `<button class="tracker" data-action="tab" data-tab="auftraege" title="Auftragsbuch öffnen">
    <b>${escapeHtml(head)}</b><small>${weeksText(weeksLeft(s))} ${c.until}</small>
    ${next.map((g) => `<span>${escapeHtml(g.title)}${g.delivery ? ` (${deliveredQty(s, g.id)}/${g.delivery.qty})` : ""}</span>`).join("")}</button>`;
}

const END_PICTURES: PictureId[] = ["haus", "haus", "vitte", "kaiser", "eis", "seite", "flotte"];

/** Bild und Musik hinter dem Rückblick */
export function chapterEndPicture(s: GameState): PictureId {
  return s.campaign?.status === "geschafft" ? END_PICTURES[s.campaign.chapter] ?? "haus" : "bankrott";
}

export function chapterEndMusic(s: GameState): Track {
  if (s.campaign?.status !== "geschafft") return "trauer";
  if (s.campaign.facts.includes("ende-macht")) return "hinterzimmer";
  return [4, 5].includes(s.campaign.chapter) ? "winter" : "triumph";
}

/** Ende eines Kapitels, gewonnen oder verloren */
export function chapterEndHtml(s: GameState): string {
  const c = chapterOf(s)!;
  if (s.campaign!.status === "geschafft") {
    const side = c.goals.filter((g) => !g.main && (goalDone(s, g.id) || (g.visible?.(s) ?? true)));
    const kept = side.filter((g) => goalDone(s, g.id)).length;
    const more = hasNextChapter(s);
    const next = more
      ? `<button data-action="menu">Zum Hauptmenü</button><button class="primary" data-action="next-chapter" autofocus>Weiter zum ${ORDINALS[c.number + 1].toLowerCase().replace(/es$/, "en")} Kapitel</button>`
      : `<button class="primary" data-action="menu" autofocus>Zum Hauptmenü</button>`;
    return `<div class="letter chapter-end"><h1>${escapeHtml(c.title)}</h1><p class="subtitle">${more ? `${ORDINALS[c.number]} Kapitel abgeschlossen` : "Ende der Kampagne"}, ${formatDate(s.day)}</p>
      <div class="letter-body"><p>Das Haus ${escapeHtml(s.player.familyName)} besitzt ein Reinvermögen von ${mark(netWorth(s))}.${side.length ? ` Erfüllte Nebenaufträge: ${kept} von ${side.length}.` : ""}</p>
      ${c.review(s).map((t) => `<p>${escapeHtml(t)}</p>`).join("")}</div>
      ${more ? "" : `<p class="muted">Diese Geschichte hat drei Enden. Eines davon war deins.</p>`}
      <div class="actions"><button data-action="retry-ask">Kapitel wiederholen</button><button data-action="to-free">Als freies Spiel weiterführen</button>${next}</div></div>`;
  }
  return `<div class="dialog"><h3>${s.gameOver ? `Das Ende des Hauses ${escapeHtml(s.player.familyName)}` : "Die Frist ist verstrichen"}</h3>
    <p>${escapeHtml(s.gameOver ?? c.failText(s))}</p>
    <p class="muted">Du kannst das Kapitel von vorn beginnen. Andere Entscheidungen führen zu einem anderen Verlauf.</p>
    <div class="actions"><button data-action="menu">Zum Hauptmenü</button><button class="primary" data-action="retry" autofocus>Kapitel wiederholen</button></div></div>`;
}
