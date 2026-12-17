// Reiter „Hinterzimmer“: Gericht, Stimmenkauf, Ränke gegen die Rivalen, Lage der Hanse.
import { formatDate } from "../engine/calendar";
import { CITY_BY_ID } from "../engine/data";
import { activeEffects } from "../engine/events";
import type { GameState } from "../engine/game";
import { MAX_VOTE_BRIBE, SCHEMES, acquittalChance } from "../engine/intrigue";
import { rivalWorth } from "../engine/rivals";
import { FEMALE_NAMES } from "../engine/family";
import { RANKS, playerElectionScore } from "../engine/society";
import { escapeHtml, mark, num } from "./util";

export function backroomHtml(s: GameState): string {
  return trialsHtml(s) + votesHtml(s) + rivalsHtml(s) + situationHtml(s);
}

function trialsHtml(s: GameState): string {
  if (!s.trials.length) return "";
  const items = s.trials.map((t) => {
    const chance = Math.round(acquittalChance(s, t.id) * 100);
    const bribes = [100, 300, 800].map((a) => `<button class="trade" data-action="bribe" data-trial="${t.id}" data-amount="${a}" ${s.player.money >= a ? "" : "disabled"}>${a}</button>`).join("");
    return `<div class="trial">
      <div><b>${escapeHtml(t.charge)}</b> <small class="muted">${"⚖".repeat(t.severity)}</small></div>
      <div class="small">Gerichtstag: <b>${formatDate(t.courtDay)}</b> · Aussicht auf Freispruch: <b>${chance} %</b>${t.bribe ? ` · den Schöffen zugesteckt: ${mark(t.bribe)}` : ""}</div>
      <div class="ws-row"><span class="small">Schöffen bestechen</span><div class="btn-group">${bribes}</div></div>
    </div>`;
  }).join("");
  return `<section class="panel alert"><h2>Vor Gericht</h2>${items}
    <p class="muted small">Ein Schuldspruch kostet Strafe und Ansehen – und ein Ratsherr verliert sein Amt. Ratsherren und Bürgermeister finden bei ihren Amtsbrüdern eher Gnade.</p></section>`;
}

function votesHtml(s: GameState): string {
  const p = s.player;
  if (!p.candidacy) return "";
  const left = MAX_VOTE_BRIBE - p.votesBought;
  const btns = [200, 500, 1000].map((a) => `<button class="trade" data-action="buy-votes" data-amount="${a}" ${p.money >= a && left >= a ? "" : "disabled"}>${a}</button>`).join("");
  return `<section class="panel"><h2>Stimmen kaufen</h2>
    <p>Ein paar Ratsherren wären einer „Aufmerksamkeit“ nicht abgeneigt. Deine Stimmkraft: <b>${playerElectionScore(s).toFixed(0)}</b>.</p>
    <div class="ws-row"><span class="small">Silber verteilen</span><div class="btn-group">${btns}</div></div>
    <p class="muted small">Bisher ${mark(p.votesBought)}. Je mehr Geld fließt, desto eher fliegt es auf – dann droht ein Verfahren wegen Stimmenkaufs.</p></section>`;
}

function rivalsHtml(s: GameState): string {
  const cards = s.rivals.map((r) => {
    const atSea = r.ships.filter((x) => x.location.kind === "sea").length;
    const schemes = SCHEMES.map((sc) => `<button class="trade" data-action="scheme" data-scheme="${sc.id}" data-rival="${r.id}" ${s.player.money >= sc.cost ? "" : "disabled"} title="${escapeHtml(sc.description)} Risiko, aufzufliegen: ${Math.round(sc.risk * 100)} %">${sc.name} (${sc.cost})</button>`).join("");
    const mood = r.grudge > 60 ? "verfeindet" : r.grudge > 25 ? "misstrauisch" : "kühl";
    return `<div class="rival" style="--house:${r.color}">
      <div class="rival-head"><span class="crest" aria-hidden="true"></span><b>Haus ${escapeHtml(r.family)}</b> <small class="muted">aus ${CITY_BY_ID[r.home].name}</small></div>
      <div class="small">${escapeHtml(r.head)} · ${RANKS[r.rank].title[FEMALE_NAMES.includes(r.head.split(" ")[0]) ? "f" : "m"]} · Ansehen ${Math.round(r.reputation)}</div>
      <div class="small">${r.ships.length} ${r.ships.length === 1 ? "Schiff" : "Schiffe"}${atSea ? `, ${atSea} auf See` : ""} · Vermögen geschätzt ${mark(Math.round(rivalWorth(r) / 500) * 500)} · Haltung: ${mood}</div>
      <details><summary>Ränke schmieden</summary><div class="scheme-list">${schemes}</div></details>
    </div>`;
  }).join("");
  return `<section class="panel"><h2>Die Rivalen</h2>${cards}
    <p class="muted small">Wer andere angreift, macht sich Feinde – und Feinde schlagen zurück.</p></section>`;
}

function situationHtml(s: GameState): string {
  const fx = activeEffects(s);
  const items = fx.map((e) => `<li><b>${escapeHtml(e.title)}</b> – ${e.cities.map((c) => CITY_BY_ID[c].name).join(", ")} <small class="muted">bis etwa ${formatDate(e.until)}</small></li>`).join("");
  return `<section class="panel"><h2>Lage in der Hanse</h2>${items ? `<ul class="situation">${items}</ul>` : `<p class="muted">Ruhige Zeiten – keine Seuchen, Sperren oder Fehden bekannt.</p>`}
    <p class="muted small">Handelsgewinne bisher: ${num(s.stats.sold - s.stats.bought)} Mark aus ${s.stats.voyages} Seereisen.</p></section>`;
}
