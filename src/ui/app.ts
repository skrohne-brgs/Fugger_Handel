// Oberfläche: zeichnet den Spielzustand und leitet Klicks an die Spiellogik weiter.
import { formatDate, isWinterSeason, seasonName } from "../engine/calendar";
import { CITY_BY_ID, GOODS, SHIP_TYPES, type CityId, type GoodId, type ShipTypeId } from "../engine/data";
import {
  HOME_CITY, avgCost, buy, buyShip, cargoTotal, endWeek, freeSpace, isFrozen, netWorth, newGame,
  nextMilestone, presentCities, renameShip, repair, repairCost, sell, setSail, shipById,
  suggestShipName, travelDays, weeklyWages, type GameState, type JournalEntry, type Result, type Ship,
} from "../engine/game";
import { buyCost, maxAffordable, sellRevenue, supplyLabel, unitBuyPrice, unitSellPrice } from "../engine/market";
import { baseMapSvg, compassSvg, dynamicLayerSvg, MapView, SHIP_GLYPH } from "./map";
import { HELP_HTML, testamentHtml } from "./story";
import { escapeHtml, mark, num } from "./util";

export interface Persistence {
  load(): GameState | undefined;
  save(state: GameState): void;
  clear(): void;
}

interface UiState {
  selectedShipId?: number;
  selectedCity?: CityId;
  /** Tag, bis zu dem die Chronik als gelesen gilt */
  seenDay: number;
  modal?: "intro" | "help" | "buyship" | "rename" | "newgame" | "gameover";
  buyShipType?: ShipTypeId;
  toast?: { text: string; ok: boolean; id: number };
}

const STATUS_LABEL = { hansestadt: "Hansestadt", kontor: "Kontor der Hanse", fremd: "Fremder Hafen" } as const;
const SIZE_LABEL = { 1: "kleine Stadt", 2: "Stadt", 3: "große Handelsstadt" } as const;

export class App {
  private state?: GameState;
  private ui: UiState = { seenDay: 0 };
  private root: HTMLElement;
  private persistence: Persistence;
  private toastTimer?: number;
  private mapView: MapView;

  constructor(root: HTMLElement, persistence: Persistence) {
    this.root = root;
    this.persistence = persistence;
    this.root.innerHTML = this.shellHtml();
    this.root.addEventListener("click", (e) => this.onClick(e));
    this.root.addEventListener("keydown", (e) => this.onKeyOnElement(e));
    document.addEventListener("keydown", (e) => this.onKey(e));
    this.mapView = new MapView(this.root.querySelector<SVGSVGElement>("#map")!, () => this.renderMap());

    const saved = persistence.load();
    if (saved) {
      this.state = saved;
      this.ui.seenDay = saved.day - 7;
      this.selectDefaults();
    } else {
      this.ui.modal = "intro";
    }
    this.render();
  }

  // ------------------------------------------------------------ Grundgerüst

  private shellHtml(): string {
    return `
      <div class="app">
        <header class="topbar" id="topbar"></header>
        <main class="layout">
          <section class="map-pane">${baseMapSvg()}
            <div class="map-overlay" aria-hidden="true"></div>
            <div class="cartouche"><div class="cartouche-title">Kogge &amp; Kontor</div><div class="cartouche-sub">Karte der Ost- und Nordsee</div></div>
            <div class="compass-wrap">${compassSvg()}</div>
            <div class="map-controls">
              <button data-action="zoom-in" title="Vergrößern (Mausrad)" aria-label="Vergrößern">+</button>
              <button data-action="zoom-out" title="Verkleinern" aria-label="Verkleinern">−</button>
              <button data-action="zoom-reset" title="Ganze Karte" aria-label="Ganze Karte">⤢</button>
            </div>
            <div id="toast" class="toast" role="status" aria-live="polite"></div></section>
          <aside class="side" id="side"></aside>
          <section class="chron-pane" id="chronicle"></section>
        </main>
        <div id="modal"></div>
      </div>`;
  }

  private selectDefaults(): void {
    const s = this.state;
    if (!s) return;
    const ship = s.ships.find((x) => x.id === this.ui.selectedShipId) ?? s.ships[0];
    this.ui.selectedShipId = ship?.id;
    if (!this.ui.selectedCity) {
      this.ui.selectedCity = ship && ship.location.kind === "port" ? ship.location.city : HOME_CITY;
    }
  }

  private render(): void {
    const top = this.root.querySelector("#topbar")!;
    const side = this.root.querySelector("#side")!;
    const chron = this.root.querySelector("#chronicle")!;
    if (this.state) {
      top.innerHTML = this.topbarHtml(this.state);
      side.innerHTML = this.fleetHtml(this.state) + this.cityHtml(this.state);
      chron.innerHTML = this.chronicleHtml(this.state);
      this.renderMap();
    } else {
      top.innerHTML = `<div class="brand">Kogge &amp; Kontor</div>`;
    }
    this.root.querySelector("#modal")!.innerHTML = this.modalHtml();
    const focus = this.root.querySelector<HTMLElement>("#modal [autofocus]");
    focus?.focus();
  }

  private renderMap(): void {
    const dyn = this.root.querySelector("#map-dynamic")!;
    dyn.innerHTML = this.state ? dynamicLayerSvg(this.state, { ...this.ui, zoom: this.mapView?.zoom ?? 1 }) : "";
  }

  // ------------------------------------------------------------ Kopfzeile

  private topbarHtml(s: GameState): string {
    const worth = netWorth(s);
    const goal = nextMilestone(s);
    const winter = isWinterSeason(s.day) ? `<span class="badge winter" title="Zwischen Martini und Petri Stuhlfeier sind Seereisen gefährlich und langsamer.">Winterzeit</span>` : "";
    return `
      <div class="brand">Kogge &amp; Kontor</div>
      <div class="house">Haus ${escapeHtml(s.player.familyName)}</div>
      <div class="date"><span class="date-main">${formatDate(s.day)}</span><span class="season">${seasonName(s.day)} ${winter}</span></div>
      <div class="stat money ${s.player.money < 0 ? "neg" : ""}"><span class="label">Silber</span><span class="value">${mark(s.player.money)}</span></div>
      <div class="stat"><span class="label">Vermögen</span><span class="value">${mark(worth)}</span></div>
      <div class="stat wages"><span class="label">Heuer / Woche</span><span class="value">${mark(weeklyWages(s))}</span></div>
      ${goal ? `<div class="stat goal" title="Wenn dein Vermögen diese Schwelle erreicht, wird man in Lübeck auf dich aufmerksam."><span class="label">Nächstes Ansehen</span><span class="value">${mark(goal)}</span></div>` : ""}
      <div class="spacer"></div>
      <button class="ghost" data-action="help" title="Wie man Handel treibt">Hilfe</button>
      <button class="ghost" data-action="newgame-ask">Neues Spiel</button>
      <button class="primary end-week" data-action="end-week" title="Leertaste" ${s.gameOver ? "disabled" : ""}>Woche beenden</button>`;
  }

  // ------------------------------------------------------------ Flotte

  private shipStatus(s: GameState, ship: Ship): string {
    const loc = ship.location;
    if (loc.kind === "port") return `liegt in <b>${CITY_BY_ID[loc.city].name}</b>`;
    const ice = loc.icebound ? " – im Eis festgesetzt" : "";
    const left = Math.max(0, loc.arriveDay - s.day);
    return `segelt nach <b>${CITY_BY_ID[loc.to].name}</b> · noch ${left} ${left === 1 ? "Tag" : "Tage"}${ice}`;
  }

  private fleetHtml(s: GameState): string {
    const cards = s.ships.map((ship) => {
      const cap = SHIP_TYPES[ship.type].capacity;
      const load = cargoTotal(ship);
      const cargo = GOODS.filter((g) => (ship.cargo[g.id] ?? 0) > 0)
        .map((g) => `${ship.cargo[g.id]} ${g.name}`)
        .join(", ");
      const sel = ship.id === this.ui.selectedShipId ? "selected" : "";
      const condCls = ship.condition < 40 ? "bad" : ship.condition < 70 ? "mid" : "good";
      return `
        <div class="ship-card ${sel}" data-action="select-ship" data-ship="${ship.id}" tabindex="0" role="button">
          <svg class="ship-icon" viewBox="-15 -25 30 36" aria-hidden="true">${SHIP_GLYPH}</svg>
          <div class="ship-info">
            <div class="ship-name">${escapeHtml(ship.name)} <span class="ship-type">${SHIP_TYPES[ship.type].name}</span>
              <button class="icon-btn" data-action="rename" data-ship="${ship.id}" title="Umbenennen" aria-label="Umbenennen">✎</button></div>
            <div class="ship-status">${this.shipStatus(s, ship)}</div>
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
    return `<section class="panel fleet"><h2>Deine Flotte</h2>${cards.join("") || `<p class="muted">Du besitzt kein Schiff.</p>`}</section>`;
  }

  // ------------------------------------------------------------ Stadt

  private cityHtml(s: GameState): string {
    const cityId = this.ui.selectedCity ?? HOME_CITY;
    const c = CITY_BY_ID[cityId];
    const selected = this.ui.selectedShipId !== undefined ? shipById(s, this.ui.selectedShipId) : undefined;
    const shipHere = selected && selected.location.kind === "port" && selected.location.city === cityId ? selected : undefined;
    const otherShipsHere = s.ships.filter((x) => x.location.kind === "port" && x.location.city === cityId && x !== shipHere);
    const present = presentCities(s).has(cityId);
    const frozen = isFrozen(cityId, s.day);

    let body = "";
    if (shipHere) {
      body += this.marketHtml(s, shipHere, cityId);
    } else {
      if (otherShipsHere.length) {
        body += `<div class="hint">${otherShipsHere
          .map((x) => `<button class="link" data-action="select-ship" data-ship="${x.id}">„${escapeHtml(x.name)}“ wählen und hier handeln</button>`)
          .join(" ")}</div>`;
      }
      body += this.sailHtml(s, selected, cityId);
      body += this.knownPricesHtml(s, cityId, present);
    }
    if (c.shipyard) body += this.shipyardHtml(s, cityId, present);

    const homeNote = cityId === HOME_CITY ? `<span class="badge home">Dein Kontor</span>` : "";
    return `
      <section class="panel city-panel">
        <div class="city-head">
          <h2>${c.name}</h2>
          <div class="city-tags"><span class="badge ${c.status}">${STATUS_LABEL[c.status]}</span><span class="badge">${SIZE_LABEL[c.size]}</span>${homeNote}${c.shipyard ? `<span class="badge">Werft</span>` : ""}${frozen ? `<span class="badge ice">zugefroren</span>` : ""}</div>
        </div>
        <p class="city-desc">${c.description}</p>
        ${body}
      </section>`;
  }

  private marketHtml(s: GameState, ship: Ship, city: CityId): string {
    const space = freeSpace(ship);
    const rows = GOODS.map((g) => {
      const stock = s.markets[city][g.id];
      const bp = stock >= 1 ? unitBuyPrice(city, g.id, stock) : undefined;
      const sp = unitSellPrice(city, g.id, stock);
      const have = ship.cargo[g.id] ?? 0;
      const avg = avgCost(ship, g.id);
      const maxBuy = maxAffordable(city, g.id, stock, Math.max(0, s.player.money), space);
      const buyBtn = (q: number, label: string) => {
        const n = Math.min(q, maxBuy);
        const cost = n > 0 ? buyCost(city, g.id, stock, n) : 0;
        return `<button class="trade buy" data-action="buy" data-good="${g.id}" data-qty="${n}" ${n > 0 ? "" : "disabled"} title="${n > 0 ? `${n} Last für ${num(cost)} Mark kaufen` : "nicht möglich"}">${label}</button>`;
      };
      const sellBtn = (q: number, label: string) => {
        const n = Math.min(q, have);
        const rev = n > 0 ? sellRevenue(city, g.id, stock, n) : 0;
        const profit = n > 0 && avg !== undefined ? rev - avg * n : 0;
        const pt = n > 0 && avg !== undefined ? ` (${profit >= 0 ? "+" : "−"}${num(Math.abs(profit))} gegenüber Einkauf)` : "";
        return `<button class="trade sell" data-action="sell" data-good="${g.id}" data-qty="${n}" ${n > 0 ? "" : "disabled"} title="${n > 0 ? `${n} Last für ${num(rev)} Mark verkaufen${pt}` : "nichts an Bord"}">${label}</button>`;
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
    return `
      <div class="market">
        <div class="market-head">
          <h3>Markt – mit der „${escapeHtml(ship.name)}“</h3>
          <span class="muted">frei: ${space} Last</span>
        </div>
        <table class="market-table">
          <thead><tr><th>Ware</th><th class="num" title="Preis je Last beim Kauf">Kauf</th><th class="num" title="Preis je Last beim Verkauf">Verkauf</th><th class="num">An Bord</th><th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p class="muted small">Preise in Mark je Last. Jede gehandelte Last verschiebt den Preis. Fahre über eine Schaltfläche für den Gesamtbetrag.</p>
      </div>
      ${this.sailHintForPort(s, ship)}`;
  }

  private sailHintForPort(s: GameState, ship: Ship): string {
    if (ship.location.kind !== "port") return "";
    const frozen = isFrozen(ship.location.city, s.day);
    return `<p class="hint">${frozen ? "Der Hafen ist zugefroren – die Schiffe kommen nicht hinaus." : "Um Segel zu setzen, wähle auf der Karte ein Ziel."}</p>`;
  }

  private sailHtml(s: GameState, ship: Ship | undefined, to: CityId): string {
    if (!ship || ship.location.kind !== "port") return "";
    const from = ship.location.city;
    const days = travelDays(ship, to, s.day);
    const problems: string[] = [];
    if (isFrozen(from, s.day)) problems.push(`Der Hafen von ${CITY_BY_ID[from].name} ist zugefroren.`);
    if (isFrozen(to, s.day)) problems.push(`Der Hafen von ${CITY_BY_ID[to].name} ist zugefroren.`);
    if (ship.condition < 15) problems.push("Das Schiff ist zu leck.");
    const warn = isWinterSeason(s.day) ? `<p class="warn">Winterzeit: Stürme sind häufig, die Fahrt dauert länger.</p>` : "";
    return `
      <div class="sail-box">
        <h3>Segel setzen</h3>
        <p>Die „${escapeHtml(ship.name)}“ von ${CITY_BY_ID[from].name} nach ${CITY_BY_ID[to].name}: etwa <b>${days} Tage</b>, Ankunft um den ${formatDate(s.day + days)}.</p>
        ${warn}
        ${problems.map((p) => `<p class="warn">${p}</p>`).join("")}
        <button class="primary" data-action="sail" data-city="${to}" ${problems.length ? "disabled" : ""}>Nach ${CITY_BY_ID[to].name} auslaufen</button>
      </div>`;
  }

  private knownPricesHtml(s: GameState, city: CityId, present: boolean): string {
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

  private shipyardHtml(s: GameState, city: CityId, present: boolean): string {
    const here = s.ships.filter((x) => x.location.kind === "port" && x.location.city === city);
    const offers = (Object.keys(SHIP_TYPES) as ShipTypeId[]).map((t) => {
      const st = SHIP_TYPES[t];
      const can = present && s.player.money >= st.price;
      return `
        <div class="offer">
          <div><b>${st.name}</b> – ${mark(st.price)}<br/><small>${st.capacity} Last · ${st.speed} sm/Tag · Heuer ${st.wages}/Woche</small><br/><small class="muted">${st.description}</small></div>
          <button data-action="buyship-ask" data-type="${t}" ${can ? "" : "disabled"} title="${present ? "" : "Du brauchst jemanden vor Ort – ein Schiff im Hafen oder dein Kontor."}">Kaufen</button>
        </div>`;
    }).join("");
    const repairs = here
      .filter((x) => x.condition < 100)
      .map((x) => {
        const cost = repairCost(x);
        return `<div class="offer"><div>„${escapeHtml(x.name)}“ ausbessern (Zustand ${x.condition})</div><button data-action="repair" data-ship="${x.id}" ${s.player.money >= cost ? "" : "disabled"}>${mark(cost)}</button></div>`;
      })
      .join("");
    return `<div class="shipyard"><h3>Werft</h3>${repairs}${offers}</div>`;
  }

  // ------------------------------------------------------------ Chronik

  private chronicleHtml(s: GameState): string {
    const entries = [...s.journal].reverse().slice(0, 80);
    const items = entries.map((e: JournalEntry) => {
      const fresh = e.day > this.ui.seenDay ? "fresh" : "";
      return `<li class="entry ${e.kind} ${fresh}"><span class="when">${formatDate(e.day).replace(" Anno ", " ")}</span><span class="what">${escapeHtml(e.text)}</span></li>`;
    });
    return `<h2>Chronik</h2><ol class="entries">${items.join("")}</ol>`;
  }

  // ------------------------------------------------------------ Dialoge

  private modalHtml(): string {
    const m = this.ui.modal;
    if (!m) return "";
    const s = this.state;
    let inner = "";
    if (m === "intro") {
      inner = `
        <div class="letter">
          <h1>Kogge &amp; Kontor</h1>
          <p class="subtitle">Ein Kaufmannsleben zur Zeit der Hanse</p>
          <div class="letter-body" id="letter-body">${testamentHtml("Holste")}</div>
          <form class="intro-form" data-form="intro">
            <label>Vorname <input name="first" value="Jakob" maxlength="24" autofocus required /></label>
            <label>Familienname <input name="family" value="Holste" maxlength="24" required /></label>
            <button class="primary" type="submit">Das Erbe antreten</button>
          </form>
        </div>`;
    } else if (m === "help") {
      inner = `<div class="dialog">${HELP_HTML}<div class="actions"><button class="primary" data-action="close" autofocus>Verstanden</button></div></div>`;
    } else if (m === "newgame") {
      inner = `<div class="dialog"><h3>Neues Spiel beginnen?</h3><p>Der jetzige Spielstand geht dabei verloren.</p>
        <div class="actions"><button data-action="close" autofocus>Abbrechen</button><button class="primary danger" data-action="newgame">Neu beginnen</button></div></div>`;
    } else if (m === "buyship" && s && this.ui.buyShipType) {
      const t = SHIP_TYPES[this.ui.buyShipType];
      inner = `<div class="dialog"><h3>Eine ${t.name} erwerben</h3>
        <form data-form="buyship"><label>Name des Schiffes <input name="name" value="${escapeHtml(suggestShipName(s))}" maxlength="40" autofocus required /></label>
        <p class="muted">Preis: ${mark(t.price)} · ${t.capacity} Last Laderaum</p>
        <div class="actions"><button type="button" data-action="close">Abbrechen</button><button class="primary" type="submit">Kaufen und taufen</button></div></form></div>`;
    } else if (m === "rename" && s && this.ui.selectedShipId !== undefined) {
      const ship = shipById(s, this.ui.selectedShipId);
      inner = `<div class="dialog"><h3>Schiff umbenennen</h3>
        <form data-form="rename"><label>Neuer Name <input name="name" value="${escapeHtml(ship?.name ?? "")}" maxlength="40" autofocus required /></label>
        <div class="actions"><button type="button" data-action="close">Abbrechen</button><button class="primary" type="submit">Umbenennen</button></div></form></div>`;
    } else if (m === "gameover" && s) {
      inner = `<div class="dialog"><h3>Das Ende des Hauses ${escapeHtml(s.player.familyName)}</h3><p>${escapeHtml(s.gameOver ?? "")}</p>
        <p class="muted">${formatDate(s.day)} · ${s.stats.voyages} Seereisen</p>
        <div class="actions"><button class="primary" data-action="newgame">Neues Spiel</button></div></div>`;
    }
    return `<div class="backdrop">${inner}</div>`;
  }

  // ------------------------------------------------------------ Eingaben

  private toast(r: Result): void {
    const el = this.root.querySelector<HTMLElement>("#toast")!;
    el.textContent = r.message;
    el.className = `toast show ${r.ok ? "ok" : "err"}`;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (el.className = "toast"), 3200);
  }

  private commit(r?: Result): void {
    if (this.state) this.persistence.save(this.state);
    if (this.state?.gameOver && this.ui.modal !== "gameover") this.ui.modal = "gameover";
    this.render();
    if (r) this.toast(r);
  }

  private onKeyOnElement(e: KeyboardEvent): void {
    const t = e.target as HTMLElement;
    if ((e.key === "Enter" || e.key === " ") && t.getAttribute("role") === "button" && t.dataset.action) {
      e.preventDefault();
      e.stopPropagation();
      t.click();
    }
  }

  private onKey(e: KeyboardEvent): void {
    const t = e.target as HTMLElement;
    if (this.ui.modal) {
      if (e.key === "Escape" && this.ui.modal !== "intro" && this.ui.modal !== "gameover") {
        this.ui.modal = undefined;
        this.render();
      }
      return;
    }
    if (t.closest("input, textarea, button, [role=button]")) return;
    if (e.key === " " && this.state) {
      e.preventDefault();
      this.doEndWeek();
    }
  }

  private doEndWeek(): void {
    const s = this.state;
    if (!s) return;
    this.ui.seenDay = s.day;
    const r = endWeek(s);
    // angekommenes, gewähltes Schiff: Stadt mitwählen
    const ship = this.ui.selectedShipId !== undefined ? shipById(s, this.ui.selectedShipId) : undefined;
    if (!ship) this.ui.selectedShipId = s.ships[0]?.id;
    this.commit(r.ok ? { ok: true, message: `Eine Woche ist vergangen – ${r.message}.` } : r);
  }

  private onClick(e: MouseEvent): void {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!el) return;
    const s = this.state;
    const a = el.dataset.action;
    if (a !== "rename") e.stopPropagation();

    switch (a) {
      case "help":
        this.ui.modal = "help";
        return this.render();
      case "close":
        this.ui.modal = undefined;
        return this.render();
      case "zoom-in":
        return this.mapView.zoomBy(1.5);
      case "zoom-out":
        return this.mapView.zoomBy(1 / 1.5);
      case "zoom-reset":
        return this.mapView.reset();
      case "newgame-ask":
        this.ui.modal = "newgame";
        return this.render();
      case "newgame":
        this.persistence.clear();
        this.state = undefined;
        this.ui = { seenDay: 0, modal: "intro" };
        return this.render();
    }
    if (!s) return;

    switch (a) {
      case "end-week":
        return this.doEndWeek();
      case "select-city": {
        this.ui.selectedCity = el.dataset.city as CityId;
        return this.render();
      }
      case "select-ship": {
        const id = Number(el.dataset.ship);
        const ship = shipById(s, id);
        this.ui.selectedShipId = id;
        if (ship) this.ui.selectedCity = ship.location.kind === "port" ? ship.location.city : ship.location.to;
        return this.render();
      }
      case "rename": {
        e.stopPropagation();
        this.ui.selectedShipId = Number(el.dataset.ship);
        this.ui.modal = "rename";
        return this.render();
      }
      case "buy":
      case "sell": {
        if (this.ui.selectedShipId === undefined) return;
        const good = el.dataset.good as GoodId;
        const qty = Number(el.dataset.qty);
        const r = a === "buy" ? buy(s, this.ui.selectedShipId, good, qty) : sell(s, this.ui.selectedShipId, good, qty);
        return this.commit(r);
      }
      case "sail": {
        if (this.ui.selectedShipId === undefined) return;
        const r = setSail(s, this.ui.selectedShipId, el.dataset.city as CityId);
        return this.commit(r);
      }
      case "repair":
        return this.commit(repair(s, Number(el.dataset.ship)));
      case "buyship-ask":
        this.ui.buyShipType = el.dataset.type as ShipTypeId;
        this.ui.modal = "buyship";
        return this.render();
    }
  }

  /** Formulare der Dialoge */
  handleSubmit(form: HTMLFormElement): void {
    const data = new FormData(form);
    const kind = form.dataset.form;
    if (kind === "intro") {
      const first = String(data.get("first") ?? "").trim() || "Jakob";
      const family = String(data.get("family") ?? "").trim() || "Holste";
      this.state = newGame(first, family);
      this.ui = { seenDay: this.state.day - 1 };
      this.selectDefaults();
      return this.commit();
    }
    const s = this.state;
    if (!s) return;
    if (kind === "buyship" && this.ui.buyShipType && this.ui.selectedCity) {
      const r = buyShip(s, this.ui.selectedCity, this.ui.buyShipType, String(data.get("name") ?? ""));
      this.ui.modal = undefined;
      if (r.ok) this.ui.selectedShipId = s.ships[s.ships.length - 1].id;
      return this.commit(r);
    }
    if (kind === "rename" && this.ui.selectedShipId !== undefined) {
      const r = renameShip(s, this.ui.selectedShipId, String(data.get("name") ?? ""));
      this.ui.modal = undefined;
      return this.commit(r);
    }
  }

  bindForms(): void {
    this.root.addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleSubmit(e.target as HTMLFormElement);
    });
    // Brieftext zeigt live den eingegebenen Familiennamen
    this.root.addEventListener("input", (e) => {
      const t = e.target as HTMLInputElement;
      if (t.name === "family" && t.closest("[data-form=intro]")) {
        const body = this.root.querySelector("#letter-body");
        if (body) body.innerHTML = testamentHtml(t.value);
      }
    });
  }
}
