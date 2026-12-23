// Reiter „Hafen“: Flotte, Stadt, Markt, Kontor, Betriebe, Werft.
import { cityPicture, pictureUrl } from "./pictures";
import { formatDate, isWinterSeason } from "../engine/calendar";
import { CITY_BY_ID, GOODS, SHIP_TYPES, type CityId, type ShipTypeId } from "../engine/data";
import { activeEffects } from "../engine/events";
import { harborFee, salesTaxRate, shipValue } from "../engine/finance";
import {
  HOME_CITY, avgCost, cargoTotal, isFrozen, netSale, presentCities, repairCost, repairTarget,
  sailProblems, shipById, travelDays, type GameState, type Hold, type Ship, type Trader,
} from "../engine/game";
import { GUARD_HIRE, GUARD_WAGE, maxGuards } from "../engine/intrigue";
import { buyCost, maxAffordable, supplyLabel, unitBuyPrice, unitSellPrice } from "../engine/market";
import {
  KONTOR_EXPANSION, MAX_WORKERS, WORKER_WAGE, WORKSHOPS, hasPresence, kontorFree, kontorPrice,
} from "../engine/production";
import type { WorkshopType } from "../engine/state";
import { SHIP_GLYPH } from "./map";
import { escapeHtml, mark, num } from "./util";

export interface HarborUi {
  /** Das große Feld zeigt den Hafen statt der Karte */
  cityView?: boolean;
  selectedShipId?: number;
  selectedCity?: CityId;
  marketMode?: "ship" | "kontor";
}

const STATUS_LABEL = { hansestadt: "Hansestadt", kontor: "Kontor der Hanse", fremd: "Fremder Hafen" } as const;
const SIZE_LABEL = { 1: "kleine Stadt", 2: "Stadt", 3: "große Handelsstadt" } as const;

export function harborHtml(s: GameState, ui: HarborUi): string {
  return fleetHtml(s, ui) + cityHtml(s, ui);
}

// ---------------------------------------------------------------- Flotte

function shipStatus(s: GameState, ship: Ship): string {
  const loc = ship.location;
  if (loc.kind === "port") {
    const lay = ship.layupUntil && ship.layupUntil > s.day ? ` · auf der Werft bis ${formatDate(ship.layupUntil)}` : "";
    return `liegt in <b>${CITY_BY_ID[loc.city].name}</b>${lay}`;
  }
  const ice = loc.icebound ? " – im Eis festgesetzt" : "";
  const left = Math.max(0, loc.arriveDay - s.day);
  return `segelt nach <b>${CITY_BY_ID[loc.to].name}</b> · noch ${left} ${left === 1 ? "Tag" : "Tage"}${ice}`;
}

function fleetHtml(s: GameState, ui: HarborUi): string {
  const cards = s.ships.map((ship) => {
    const cap = SHIP_TYPES[ship.type].capacity;
    const load = cargoTotal(ship);
    const cargo = GOODS.filter((g) => (ship.cargo[g.id] ?? 0) > 0)
      .map((g) => `${ship.cargo[g.id]} ${g.name}`)
      .join(", ");
    const sel = ship.id === ui.selectedShipId ? "selected" : "";
    const condCls = ship.condition < 40 ? "bad" : ship.condition < 70 ? "mid" : "good";
    const guards = ship.guards ? ` · ⚔ ${ship.guards}` : "";
    return `
      <div class="ship-card ${sel}" data-action="select-ship" data-ship="${ship.id}" tabindex="0" role="button">
        <svg class="ship-icon" viewBox="-15 -25 30 36" aria-hidden="true">${SHIP_GLYPH}</svg>
        <div class="ship-info">
          <div class="ship-name">${escapeHtml(ship.name)} <span class="ship-type">${SHIP_TYPES[ship.type].name}${guards}</span>
            <button class="icon-btn" data-action="rename" data-ship="${ship.id}" title="Umbenennen" aria-label="Umbenennen">✎</button></div>
          <div class="ship-status">${shipStatus(s, ship)}</div>
          <div class="bars">
            <div class="bar" title="Laderaum: ${load} von ${cap} Last"><span style="width:${(load / cap) * 100}%"></span></div>
            <span class="bar-label">${load}/${cap} Last</span>
            <div class="bar cond ${condCls}" title="Zustand"><span style="width:${ship.condition}%"></span></div>
            <span class="bar-label">Zustand ${ship.condition}</span>
          </div>
          ${cargo ? `<div class="ship-cargo">${cargo}</div>` : `<div class="ship-cargo empty">leer</div>`}
        </div>
      </div>`;
  });
  const kontore = (Object.keys(s.kontore) as CityId[]).map((c) => {
    const k = s.kontore[c]!;
    const used = k.capacity - kontorFree(k);
    const shops = k.workshops.map((w) => WORKSHOPS[w.type].name).join(", ");
    return `<button class="kontor-chip ${ui.selectedCity === c ? "selected" : ""}" data-action="select-city" data-city="${c}" title="${shops || "keine Betriebe"}">
      <span class="kc-name">${CITY_BY_ID[c].name}</span><span class="kc-load">${used}/${k.capacity} Last${k.workshops.length ? ` · ${k.workshops.length} Betr.` : ""}</span></button>`;
  });
  return `<section class="panel fleet"><h2>Deine Flotte</h2>${cards.join("") || `<p class="muted">Du besitzt kein Schiff. Auf einer Werft kannst du eines kaufen.</p>`}
    <h3 class="sub">Kontore</h3><div class="kontor-list">${kontore.join("")}</div></section>`;
}

// ---------------------------------------------------------------- Stadt

function cityHtml(s: GameState, ui: HarborUi): string {
  const cityId = ui.selectedCity ?? HOME_CITY;
  const c = CITY_BY_ID[cityId];
  const selected = ui.selectedShipId !== undefined ? shipById(s, ui.selectedShipId) : undefined;
  const shipHere = selected && selected.location.kind === "port" && selected.location.city === cityId ? selected : undefined;
  const otherShipsHere = s.ships.filter((x) => x.location.kind === "port" && x.location.city === cityId && x !== shipHere);
  const kontor = s.kontore[cityId];
  const present = presentCities(s).has(cityId);
  const frozen = isFrozen(cityId, s.day);
  const effects = activeEffects(s).filter((e) => e.cities.includes(cityId));

  let body = "";
  if (effects.length) {
    body += `<div class="events-here">${effects.map((e) => `<div class="event-chip ${e.blocked ? "blocked" : ""}"><b>${escapeHtml(e.title)}</b> · bis etwa ${formatDate(e.until)}</div>`).join("")}</div>`;
  }
  if (otherShipsHere.length) {
    body += `<div class="hint">${otherShipsHere
      .map((x) => `<button class="link" data-action="select-ship" data-ship="${x.id}">„${escapeHtml(x.name)}“ wählen</button>`)
      .join(" · ")}</div>`;
  }

  // Wer handelt? Schiff, Kontor oder beide (dann umschaltbar)
  const mode = shipHere && kontor ? (ui.marketMode ?? "ship") : shipHere ? "ship" : kontor ? "kontor" : undefined;
  if (mode) {
    body += marketHtml(s, cityId, mode === "ship" ? { kind: "ship", id: shipHere!.id } : { kind: "kontor", city: cityId }, shipHere, !!kontor);
    if (shipHere && kontor) body += transferHtml(s, shipHere, cityId);
  } else {
    body += knownPricesHtml(s, cityId, present);
  }
  if (!shipHere) body += sailHtml(s, selected, cityId);
  else body += portHint(s, shipHere);

  body += kontorHtml(s, cityId);
  if (shipHere || otherShipsHere.length || c.shipyard) body += shipyardHtml(s, cityId, present);

  const homeNote = cityId === HOME_CITY ? `<span class="badge home">Stammhaus</span>` : kontor ? `<span class="badge home">Dein Kontor</span>` : "";
  const tax = Math.round(salesTaxRate(s, cityId) * 100);
  return `
    <section class="panel city-panel">
      <div class="city-head">
        <button class="city-banner" data-action="view-city" title="${ui.cityView ? "Zurück zur Karte" : "Den Hafen ansehen"}" style="background-image: url('${pictureUrl(cityPicture(cityId, frozen))}')"><h2>${c.name}</h2><span>${ui.cityView ? "Zur Karte" : "Hafen ansehen"}</span></button>
        <div class="city-tags"><span class="badge ${c.status}">${STATUS_LABEL[c.status]}</span><span class="badge">${SIZE_LABEL[c.size]}</span>${homeNote}${c.shipyard ? `<span class="badge">Werft</span>` : ""}${frozen ? `<span class="badge ice">zugefroren</span>` : ""}<span class="badge" title="Akzise auf Verkäufe">Akzise ${tax} %</span></div>
      </div>
      <p class="city-desc">${c.description}</p>
      ${body}
    </section>`;
}

function marketHtml(s: GameState, city: CityId, trader: Trader, ship: Ship | undefined, hasKontor: boolean): string {
  const hold: Hold = trader.kind === "ship" ? ship! : s.kontore[city]!;
  const space = trader.kind === "ship" ? SHIP_TYPES[ship!.type].capacity - cargoTotal(ship!) : kontorFree(s.kontore[city]!);
  const tAttr = trader.kind === "ship" ? `data-trader="ship" data-ship="${trader.id}"` : `data-trader="kontor" data-city="${city}"`;
  const rows = GOODS.map((g) => {
    const stock = s.markets[city][g.id];
    const bp = stock >= 1 ? unitBuyPrice(city, g.id, stock) : undefined;
    const sp = unitSellPrice(city, g.id, stock);
    const have = hold.cargo[g.id] ?? 0;
    const avg = avgCost(hold, g.id);
    const maxBuy = maxAffordable(city, g.id, stock, Math.max(0, s.player.money), space);
    const buyBtn = (q: number, label: string) => {
      const n = Math.min(q, maxBuy);
      const cost = n > 0 ? buyCost(city, g.id, stock, n) : 0;
      return `<button class="trade buy" data-action="buy" ${tAttr} data-good="${g.id}" data-qty="${n}" ${n > 0 ? "" : "disabled"} title="${n > 0 ? `${n} Last für ${num(cost)} Mark kaufen` : "nicht möglich"}">${label}</button>`;
    };
    const sellBtn = (q: number, label: string) => {
      const n = Math.min(q, have);
      const rev = n > 0 ? netSale(s, city, g.id, stock, n) : 0;
      const profit = n > 0 && avg !== undefined ? rev - avg * n : 0;
      const pt = n > 0 && avg !== undefined ? ` (${profit >= 0 ? "+" : "−"}${num(Math.abs(profit))} gegenüber Einkauf)` : "";
      return `<button class="trade sell" data-action="sell" ${tAttr} data-good="${g.id}" data-qty="${n}" ${n > 0 ? "" : "disabled"} title="${n > 0 ? `${n} Last für ${num(rev)} Mark verkaufen, nach Akzise${pt}` : "nichts vorrätig"}">${label}</button>`;
    };
    const gain = have > 0 && avg !== undefined ? sp - avg : undefined;
    const gainCls = gain === undefined ? "" : gain > 0 ? "up" : gain < 0 ? "down" : "";
    return `
      <tr>
        <th scope="row" title="${escapeHtml(g.note)}">${g.name}<small>${supplyLabel(city, g.id, stock)} · ${num(stock)} Last</small></th>
        <td class="num">${bp ?? "–"}</td>
        <td class="num ${gainCls}">${sp}</td>
        <td class="num">${have ? `${have}<small>Ø ${avg}</small>` : ""}</td>
        <td class="acts">
          <div class="btn-group">${buyBtn(1, "+1")}${buyBtn(5, "+5")}${buyBtn(maxBuy, "max")}</div>
          <div class="btn-group">${sellBtn(1, "−1")}${sellBtn(5, "−5")}${sellBtn(have, "alle")}</div>
        </td>
      </tr>`;
  }).join("");
  const who = trader.kind === "ship" ? `mit der „${escapeHtml(ship!.name)}“` : "für den Speicher";
  const toggle = ship && hasKontor
    ? `<div class="seg" role="group" aria-label="Wer handelt?">
        <button class="${trader.kind === "ship" ? "on" : ""}" data-action="market-mode" data-mode="ship">Schiff</button>
        <button class="${trader.kind === "kontor" ? "on" : ""}" data-action="market-mode" data-mode="kontor">Speicher</button></div>`
    : "";
  return `
    <div class="market">
      <div class="market-head">
        <h3>Markt – ${who}</h3>
        ${toggle}
        <span class="muted">frei: ${space} Last</span>
      </div>
      <table class="market-table">
        <thead><tr><th>Ware</th><th class="num" title="Preis je Last beim Kauf">Kauf</th><th class="num" title="Preis je Last beim Verkauf (vor Akzise)">Verkauf</th><th class="num">${trader.kind === "ship" ? "An Bord" : "Im Lager"}</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="muted small">Preise in Mark je Last. Jede gehandelte Last verschiebt den Preis. <span class="for-mouse">Fahre über eine Schaltfläche für den Gesamtbetrag.</span><span class="for-touch">Halte eine Schaltfläche gedrückt, um den Gesamtbetrag zu sehen.</span></p>
    </div>`;
}

function transferHtml(s: GameState, ship: Ship, city: CityId): string {
  const k = s.kontore[city]!;
  const goods = GOODS.filter((g) => (ship.cargo[g.id] ?? 0) > 0 || (k.cargo[g.id] ?? 0) > 0);
  if (!goods.length) return `<div class="box"><h3>Umladen</h3><p class="muted">Weder im Schiff noch im Speicher liegt Ware.</p></div>`;
  const rows = goods.map((g) => {
    const onShip = ship.cargo[g.id] ?? 0;
    const inK = k.cargo[g.id] ?? 0;
    return `<tr><th scope="row">${g.name}</th>
      <td class="num">${onShip}</td>
      <td class="acts"><div class="btn-group">
        <button class="trade" data-action="transfer" data-dir="in" data-ship="${ship.id}" data-good="${g.id}" data-qty="${onShip}" ${onShip ? "" : "disabled"} title="alles einlagern">→ Speicher</button>
        <button class="trade" data-action="transfer" data-dir="out" data-ship="${ship.id}" data-good="${g.id}" data-qty="${inK}" ${inK ? "" : "disabled"} title="alles an Bord nehmen">Schiff ←</button>
      </div></td>
      <td class="num">${inK}</td></tr>`;
  }).join("");
  return `<div class="box"><h3>Umladen zwischen „${escapeHtml(ship.name)}“ und Speicher</h3>
    <table class="market-table compact"><thead><tr><th>Ware</th><th class="num">Schiff</th><th></th><th class="num">Speicher</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function portHint(s: GameState, ship: Ship): string {
  if (ship.location.kind !== "port") return "";
  const frozen = isFrozen(ship.location.city, s.day);
  return `<p class="hint">${frozen ? "Der Hafen ist zugefroren – die Schiffe kommen nicht hinaus." : "Um Segel zu setzen, wähle auf der Karte ein Ziel."}</p>`;
}

function sailHtml(s: GameState, ship: Ship | undefined, to: CityId): string {
  if (!ship || ship.location.kind !== "port") return "";
  const from = ship.location.city;
  const days = travelDays(ship, to, s.day);
  const problems = sailProblems(s, ship, to);
  const warn = isWinterSeason(s.day) ? `<p class="warn">Winterzeit: Stürme sind häufig, die Fahrt dauert länger.</p>` : "";
  return `
    <div class="box sail-box">
      <h3>Segel setzen</h3>
      <p>Die „${escapeHtml(ship.name)}“ von ${CITY_BY_ID[from].name} nach ${CITY_BY_ID[to].name}: etwa <b>${days} Tage</b>, Ankunft um den ${formatDate(s.day + days)}. Hafengeld dort: ${harborFee(ship)} Mark.</p>
      ${warn}
      ${problems.map((p) => `<p class="warn">${escapeHtml(p)}</p>`).join("")}
      <button class="primary" data-action="sail" data-city="${to}" ${problems.length ? "disabled" : ""}>Nach ${CITY_BY_ID[to].name} auslaufen</button>
    </div>`;
}

function knownPricesHtml(s: GameState, city: CityId, present: boolean): string {
  const info = s.knowledge[city];
  if (!info) return `<p class="muted">Über den Markt von ${CITY_BY_ID[city].name} weißt du nichts. Schicke ein Schiff hin – oder achte auf Gerüchte.</p>`;
  const age = s.day - info.day;
  const when = present || age === 0 ? "aktuell" : `Stand ${formatDate(info.day)} (vor ${age} Tagen)`;
  const rows = GOODS.map(
    (g) => `<tr><th scope="row">${g.name}<small>${info.supply[g.id]}</small></th><td class="num">${info.buy[g.id] || "–"}</td><td class="num">${info.sell[g.id]}</td></tr>`,
  ).join("");
  return `
    <div class="market known">
      <div class="market-head"><h3>Bekannte Preise</h3><span class="muted">${when}</span></div>
      <table class="market-table compact">
        <thead><tr><th>Ware</th><th class="num">Kauf</th><th class="num">Verkauf</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

// ---------------------------------------------------------------- Kontor & Betriebe

function kontorHtml(s: GameState, city: CityId): string {
  const k = s.kontore[city];
  const present = hasPresence(s, city);
  if (!k) {
    const price = kontorPrice(city);
    return `<div class="box kontor-box"><h3>Kontor</h3>
      <p>Ein eigenes Kontor in ${CITY_BY_ID[city].name}: ein Speicher für ${60} Last, ein Faktor, der die Preise im Blick behält, und Platz für Betriebe.</p>
      <div class="offer"><div>Haus und Speicher erwerben<br/><small class="muted">${present ? "" : "Du brauchst ein Schiff im Hafen, um den Kauf abzuschließen."}</small></div>
      <button data-action="buy-kontor" data-city="${city}" ${present && s.player.money >= price ? "" : "disabled"}>${mark(price)}</button></div></div>`;
  }
  const used = k.capacity - kontorFree(k);
  const stock = GOODS.filter((g) => (k.cargo[g.id] ?? 0) > 0).map((g) => `${k.cargo[g.id]} ${g.name}`).join(", ");
  const shops = k.workshops.map((w) => {
    const spec = WORKSHOPS[w.type];
    const input = spec.input ? `${spec.input.qty} ${goodName(spec.input.good)} → ` : "";
    const seasonal = spec.months ? ` · nur ${spec.months.map(monthShort).join(", ")}` : "";
    const perWeek = w.workers * spec.ratePerWorker;
    const closed = w.closedUntil && w.closedUntil > s.day ? `<span class="warn"> · geschlossen bis ${formatDate(w.closedUntil)}</span>` : "";
    return `<div class="workshop">
      <div class="ws-head"><b>${spec.name}</b> <small class="muted">${input}${spec.output.qty} ${goodName(spec.output.good)}${seasonal}</small>${closed}</div>
      <div class="ws-row">
        <span>Arbeiter</span>
        <div class="btn-group">
          <button class="trade" data-action="workers" data-city="${city}" data-workshop="${w.id}" data-n="${w.workers - 1}" ${w.workers > 0 ? "" : "disabled"} aria-label="Einen Arbeiter weniger">−</button>
          <span class="count">${w.workers}</span>
          <button class="trade" data-action="workers" data-city="${city}" data-workshop="${w.id}" data-n="${w.workers + 1}" ${w.workers < MAX_WORKERS ? "" : "disabled"} aria-label="Einen Arbeiter mehr">+</button>
        </div>
        <small class="muted">≈ ${(perWeek * spec.output.qty).toFixed(1)} Last/Woche${spec.input ? `, braucht ${(perWeek * spec.input.qty).toFixed(1)} ${goodName(spec.input.good)}` : ""} · Lohn ${w.workers * WORKER_WAGE} Mark</small>
        ${w.idle && w.workers > 0 ? `<small class="warn">steht still</small>` : ""}
        <button class="link small" data-action="sell-workshop" data-city="${city}" data-workshop="${w.id}">verkaufen</button>
      </div></div>`;
  }).join("");
  const buildable = (Object.keys(WORKSHOPS) as WorkshopType[]).filter((t) => WORKSHOPS[t].cities.includes(city));
  const build = k.workshops.length < 3 ? buildable.map((t) => {
    const spec = WORKSHOPS[t];
    return `<div class="offer"><div><b>${spec.name}</b><br/><small class="muted">${spec.description}</small></div>
      <button data-action="build-workshop" data-city="${city}" data-type="${t}" ${s.player.money >= spec.price ? "" : "disabled"}>${mark(spec.price)}</button></div>`;
  }).join("") : `<p class="muted small">Mehr als drei Betriebe kann ein Faktor nicht beaufsichtigen.</p>`;
  return `<div class="box kontor-box">
    <h3>${city === HOME_CITY ? "Stammhaus und Speicher" : "Dein Kontor"}</h3>
    <div class="bars single"><div class="bar" title="Speicher"><span style="width:${(used / k.capacity) * 100}%"></span></div><span class="bar-label">${used}/${k.capacity} Last</span></div>
    <p class="small">${stock || `<span class="muted">Der Speicher ist leer.</span>`}</p>
    <div class="offer"><div>Speicher um ${KONTOR_EXPANSION.capacity} Last erweitern</div>
      <button data-action="expand-kontor" data-city="${city}" ${s.player.money >= KONTOR_EXPANSION.price ? "" : "disabled"}>${mark(KONTOR_EXPANSION.price)}</button></div>
    ${shops ? `<h4>Betriebe</h4>${shops}` : ""}
    ${buildable.length ? `<h4>Betrieb erwerben</h4>${build}` : `<p class="muted small">In ${CITY_BY_ID[city].name} gibt es keine Betriebe zu erwerben.</p>`}
  </div>`;
}

function goodName(id: string): string {
  return GOODS.find((g) => g.id === id)?.name ?? id;
}

function monthShort(m: number): string {
  return ["", "Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"][m];
}

// ---------------------------------------------------------------- Werft

function shipyardHtml(s: GameState, city: CityId, present: boolean): string {
  const c = CITY_BY_ID[city];
  const here = s.ships.filter((x) => x.location.kind === "port" && x.location.city === city);
  const offers = c.shipyard
    ? (Object.keys(SHIP_TYPES) as ShipTypeId[]).map((t) => {
        const st = SHIP_TYPES[t];
        const can = present && s.player.money >= st.price;
        return `
          <div class="offer">
            <div><b>${st.name}</b> – ${mark(st.price)}<br/><small>${st.capacity} Last · ${st.speed} sm/Tag · Heuer ${st.wages}/Woche</small><br/><small class="muted">${st.description}</small></div>
            <button data-action="buyship-ask" data-type="${t}" ${can ? "" : "disabled"} title="${present ? "" : "Du brauchst jemanden vor Ort – ein Schiff im Hafen oder ein Kontor."}">Kaufen</button>
          </div>`;
      }).join("")
    : "";
  const ships = here.map((x) => {
    const target = repairTarget(x);
    const cost = repairCost(x);
    const repair = x.condition < target
      ? `<button data-action="repair" data-ship="${x.id}" ${s.player.money >= cost ? "" : "disabled"} title="${c.shipyard ? "gründlich ausbessern" : `ohne Werft nur notdürftig, bis Zustand ${target}`}">${c.shipyard ? "Ausbessern" : "Flicken"} ${mark(cost)}</button>`
      : "";
    const mg = maxGuards(x);
    return `<div class="offer ship-offer">
      <div><b>„${escapeHtml(x.name)}“</b> <small class="muted">Zustand ${x.condition} · Wert ${mark(shipValue(x))}</small>
        <div class="ws-row"><span title="Bewaffnete schrecken Seeräuber ab. Handgeld ${GUARD_HIRE}, Sold ${GUARD_WAGE} Mark je Woche.">Bewaffnete</span>
          <div class="btn-group">
            <button class="trade" data-action="guards" data-ship="${x.id}" data-n="${x.guards - 1}" ${x.guards > 0 ? "" : "disabled"} aria-label="Einen Bewaffneten weniger">−</button>
            <span class="count">${x.guards}</span>
            <button class="trade" data-action="guards" data-ship="${x.id}" data-n="${x.guards + 1}" ${x.guards < mg ? "" : "disabled"} aria-label="Einen Bewaffneten mehr">+</button>
          </div><small class="muted">max. ${mg}</small></div></div>
      <div class="stack">${repair}<button class="link small" data-action="sellship-ask" data-ship="${x.id}">verkaufen</button></div>
    </div>`;
  }).join("");
  return `<div class="box shipyard"><h3>${c.shipyard ? "Werft" : "Hafen"}</h3>${ships}${offers}</div>`;
}
