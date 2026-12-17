// Reiter „Haus & Rat“: Person, Familie, Brautwerbung, Stand, Stiftungen und Wahlen.
import { formatDate } from "../engine/calendar";
import { CITY_BY_ID } from "../engine/data";
import { giftEffect, weddingCost } from "../engine/family";
import { ageOf, type GameState } from "../engine/game";
import {
  FOUNDATIONS, MEMBERSHIPS, OFFICE_NAMES, RANKS, canFeast, feastCost, membershipRequirements,
  nextElectionDay, nextOffice, officeRequirements, rankTitle,
} from "../engine/society";
import { escapeHtml, mark } from "./util";

export function houseHtml(s: GameState): string {
  return personHtml(s) + familyHtml(s) + standingHtml(s) + electionHtml(s);
}

function repBar(value: number, label = "Ansehen"): string {
  return `<div class="bars single"><div class="bar rep" title="${label}"><span style="width:${Math.max(0, Math.min(100, value))}%"></span></div><span class="bar-label">${label} ${Math.round(value)}</span></div>`;
}

function personHtml(s: GameState): string {
  const p = s.player;
  const age = ageOf(s, p.birthDay);
  const gen = p.generation > 1 ? ` · ${p.generation}. Generation` : "";
  return `<section class="panel">
    <h2>${escapeHtml(p.firstName)} ${escapeHtml(p.familyName)}</h2>
    <p class="person-line"><b>${rankTitle(s)}</b> · ${age} Jahre${gen}</p>
    ${repBar(p.reputation)}
    <p class="muted small">Ansehen verblasst mit der Zeit, wenn man nichts dafür tut. Ämter, Stiftungen und Feste halten es hoch – Gerüchte und Gerichtsverfahren drücken es.</p>
  </section>`;
}

function familyHtml(s: GameState): string {
  const p = s.player;
  const spouse = p.spouse
    ? `<p>Verheiratet mit <b>${escapeHtml(p.spouse.name)}</b>, ${ageOf(s, p.spouse.birthDay)} Jahre.</p>`
    : `<p class="muted">Unverheiratet. Ohne Ehe gibt es keine Erben – und die Zirkelgesellschaft nimmt nur Verheiratete auf.</p>`;
  const kids = p.children.length
    ? `<ul class="kids">${p.children.map((c) => `<li>${c.gender === "m" ? "♂" : "♀"} <b>${escapeHtml(c.name)}</b>, ${ageOf(s, c.birthDay)} Jahre</li>`).join("")}</ul>`
    : p.spouse ? `<p class="muted small">Noch keine Kinder.</p>` : "";
  const heir = p.children.length
    ? `<p class="small">Erbe: <b>${escapeHtml([...p.children].sort((a, b) => a.birthDay - b.birthDay)[0].name)}</b> (das älteste Kind).</p>`
    : p.spouse ? `<p class="small">Stirbst du, führt ${escapeHtml(p.spouse.name)} das Haus weiter.</p>` : `<p class="small warn">Stirbst du ohne Erben, fällt das Haus an entfernte Verwandte – mit großem Verlust.</p>`;

  let suitors = "";
  if (!p.spouse && s.suitors.length) {
    suitors = `<h3 class="sub">Brautwerbung</h3><p class="muted small">Gewinne mit Geschenken die Zuneigung. Bei voller Zuneigung kannst du um ${p.gender === "m" ? "ihre" : "seine"} Hand anhalten – sofern dein Ansehen der Familie genügt.</p>` +
      s.suitors.map((su) => {
        const age = ageOf(s, su.birthDay);
        const gifts = [50, 150, 400].map((a) =>
          `<button class="trade" data-action="gift" data-suitor="${su.id}" data-amount="${a}" ${p.money >= a && su.affection < 100 ? "" : "disabled"} title="+${giftEffect(su, a)} Zuneigung">${a}</button>`).join("");
        const enough = p.reputation >= su.prestige;
        return `<div class="suitor">
          <div class="suitor-head"><b>${escapeHtml(su.name)} ${escapeHtml(su.family)}</b> <small class="muted">aus ${CITY_BY_ID[su.city].name}, ${age} Jahre</small></div>
          <div class="bars single"><div class="bar love" title="Zuneigung"><span style="width:${su.affection}%"></span></div><span class="bar-label">Zuneigung ${su.affection}/100</span></div>
          <div class="small">Mitgift ${mark(su.dowry)} · Hochzeit ${mark(weddingCost(su))} · verlangt Ansehen <span class="${enough ? "" : "warn"}">${su.prestige}</span></div>
          <div class="ws-row"><span class="small">Geschenk</span><div class="btn-group">${gifts}</div>
            <button class="primary small-btn" data-action="propose" data-suitor="${su.id}" ${su.affection >= 100 ? "" : "disabled"}>Antrag stellen</button></div>
        </div>`;
      }).join("");
  }
  return `<section class="panel"><h2>Familie</h2>${spouse}${kids}${heir}${suitors}</section>`;
}

function standingHtml(s: GameState): string {
  const p = s.player;
  const ladder = RANKS.map((r) => `<li class="${r.level === p.rank ? "current" : r.level < p.rank ? "done" : ""}"><b>${r.title[p.gender]}</b><small>${r.perks}</small></li>`).join("");
  const member = MEMBERSHIPS.filter((m) => m.level === p.rank + 1).map((m) => {
    const missing = membershipRequirements(s, m.level);
    return `<div class="offer"><div><b>${m.name}</b><br/><small class="muted">Ansehen ${m.reputation}, Vermögen ${m.worth} Mark${m.married ? ", verheiratet" : ""}</small>
      ${missing.length ? `<br/><small class="warn">Es fehlt: ${missing.join(", ")}</small>` : ""}</div>
      <button data-action="join" data-level="${m.level}" ${missing.length ? "disabled" : ""}>Beitreten (${mark(m.fee)})</button></div>`;
  }).join("");
  const feast = canFeast(s);
  const donations = [50, 200, 1000].map((a) => `<button class="trade" data-action="donate" data-amount="${a}" ${p.money >= a ? "" : "disabled"}>${a}</button>`).join("");
  const foundations = FOUNDATIONS.map((f) => {
    const has = p.foundations.includes(f.id);
    return `<div class="offer"><div><b>${f.name}</b> <small class="muted">+${f.reputation} Ansehen</small></div>
      ${has ? `<span class="badge home">gestiftet</span>` : `<button data-action="endow" data-id="${f.id}" ${p.money >= f.cost ? "" : "disabled"}>${mark(f.cost)}</button>`}</div>`;
  }).join("");
  return `<section class="panel"><h2>Stand und Ehre</h2>
    <ol class="ladder">${ladder}</ol>
    ${member}
    <div class="box">
      <h3>Wohltaten</h3>
      <div class="ws-row"><span>Spende für Arme und Kirche</span><div class="btn-group">${donations}</div></div>
      <p class="muted small">Viele Spenden im selben Jahr bringen immer weniger.${p.donationsThisYear ? ` Dieses Jahr: ${p.donationsThisYear} Spenden.` : ""}</p>
      <div class="offer"><div>Ein Gelage geben <small class="muted">+5 Ansehen, höchstens einmal im Vierteljahr</small></div>
        <button data-action="feast" ${feast && p.money >= feastCost(s) ? "" : "disabled"} title="${feast ? "" : `wieder ab ${formatDate(p.lastFeastDay + 84)}`}">${mark(feastCost(s))}</button></div>
      <h4>Stiftungen</h4>${foundations}
    </div></section>`;
}

function electionHtml(s: GameState): string {
  const p = s.player;
  const office = p.candidacy ?? nextOffice(s);
  if (!office) return `<section class="panel"><h2>Wahlen</h2><p>Höher hinaus geht es nicht.</p></section>`;
  const day = nextElectionDay(s, office);
  const missing = officeRequirements(s, office);
  const when = office === "hansetag" ? "Der Hansetag tritt zu Johanni (24. Juni) in geraden Jahren zusammen." : "Der Rat ergänzt sich zu Petri Stuhlfeier (22. Februar).";
  const status = p.candidacy
    ? `<p class="ok-line">Du kandidierst für den <b>${OFFICE_NAMES[office]}</b>. Die Wahl ist am <b>${formatDate(day)}</b>.</p>
       ${p.votesBought ? `<p class="small">Gekaufte Stimmen: ${mark(p.votesBought)}.</p>` : ""}
       <button data-action="withdraw">Kandidatur zurückziehen</button>`
    : `<p>Nächstes Ziel: <b>${OFFICE_NAMES[office]}</b>. ${when}</p>
       ${missing.length ? `<p class="small warn">Es fehlt: ${missing.join(", ")}</p>` : `<p class="small">Du erfüllst alle Bedingungen.</p>`}
       <button class="primary" data-action="candidacy" ${missing.length ? "disabled" : ""}>Kandidatur anmelden</button>`;
  return `<section class="panel"><h2>Wahlen</h2>${status}
    <p class="muted small">Gewählt wird, wer mehr Ansehen hat als der stärkste Gegenkandidat – ein wenig Glück gehört dazu. Gekaufte Stimmen helfen, sind aber gefährlich (siehe Hinterzimmer).</p></section>`;
}
