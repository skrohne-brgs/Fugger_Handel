// Oberfläche: zeichnet den Spielzustand und leitet Klicks an die Spiellogik weiter.
import { formatDate, isWinterSeason, monthOf, seasonName } from "../engine/calendar";
import { SHIP_TYPES, type CityId, type GoodId, type ShipTypeId } from "../engine/data";
import {
  advanceCampaign, answerLetter, closeLetter, deliverGoods, finishChapter, openLetter, payDebt,
} from "../engine/campaign/campaign";
import { newCampaign, nextChapter, toFreeGame } from "../engine/campaign/start";
import { propose, sendGift } from "../engine/family";
import { loanOffers, repayLoan, takeLoan } from "../engine/finance";
import {
  HOME_CITY, buy, buyShip, endWeek, netWorth, newGame, renameShip, repair, sell, sellShip, setSail,
  shipById, suggestShipName, type Gender, type GameState, type JournalEntry, type Result, type Trader,
} from "../engine/game";
import { bribeJudge, buyVotes, runScheme, setGuards, type Scheme } from "../engine/intrigue";
import {
  buildWorkshop, buyKontor, expandKontor, sellWorkshop, setWorkers, transfer,
} from "../engine/production";
import type { WorkshopType } from "../engine/state";
import {
  donate, endow, holdFeast, joinSociety, rankTitle, registerCandidacy, withdrawCandidacy,
} from "../engine/society";
import { takeScenes } from "../engine/scenes";
import { backroomHtml } from "./backroom";
import { letterHtml, letterPicture } from "./letters";
import { introHtml, menuHtml, type Mode } from "./menu";
import { chapterEndHtml, chapterEndMusic, chapterEndPicture, questsHtml, readyToDeliver, trackerHtml } from "./quests";
import { Cinema, filmsOn, setFilms } from "./cinema";
import { harborHtml, type HarborUi } from "./harbor";
import { houseHtml } from "./house";
import { ledgerHtml, weeklyCosts } from "./ledger";
import { baseMapSvg, compassSvg, dynamicLayerSvg, MapView } from "./map";
import { pictureUrl, type PictureId } from "./pictures";
import { isTouch, touchHints } from "./touch";
import { backRoom, cityRoom, houseRoom, ledgerRoom, questRoom, type Room } from "./room";
import { mapScore, setMusic, type Track } from "./music";
import { SCENES } from "./scenes";
import { changeVolume, play, setAmbience, toggleMute } from "./sound";
import { Stage } from "./stage";
import { isMuted, musicVolume, noiseVolume } from "./volume";
import { HELP_HTML, testamentHtml, victoryHtml } from "./story";
import { escapeHtml, mark } from "./util";

/** Drei Fächer: freies Spiel, laufende Kampagne und der Stand am Kapitelbeginn */
export type Slot = Mode | "kapitel";

export interface Persistence {
  load(slot: Slot): GameState | undefined;
  save(slot: Slot, state: GameState): void;
}

type Tab = "auftraege" | "hafen" | "haus" | "konto" | "hinterzimmer";

interface UiState extends HarborUi {
  tab: Tab;
  /** Tag, bis zu dem die Chronik als gelesen gilt */
  seenDay: number;
  modal?: "menu" | "intro" | "help" | "buyship" | "rename" | "newgame" | "gameover" | "victory" | "sellship" | "album" | "sound"
    | "letter" | "reread" | "chapter" | "retry" | "tofree";
  /** welches Spiel begonnen werden soll */
  mode?: Mode;
  letterId?: string;
  buyShipType?: ShipTypeId;
  pendingShipId?: number;
}

const TABS: { id: Tab; label: string }[] = [
  { id: "hafen", label: "Hafen" },
  { id: "haus", label: "Haus & Rat" },
  { id: "konto", label: "Kontobuch" },
  { id: "hinterzimmer", label: "Hinterzimmer" },
];

/** In der Kampagne kommt das Auftragsbuch hinzu */
function tabsOf(s: GameState): { id: Tab; label: string }[] {
  return s.campaign ? [{ id: "auftraege", label: "Aufträge" }, ...TABS] : TABS;
}

/** Bildstreifen am Kopf eines Dialogs */
function pictureStrip(id: PictureId): string {
  return `<div class="dialog-pic" style="background-image: url('${pictureUrl(id)}')"></div>`;
}

export class App {
  private state?: GameState;
  private ui: UiState = { seenDay: 0, tab: "hafen" };
  private root: HTMLElement;
  private persistence: Persistence;
  private toastTimer?: number;
  private mapView: MapView;
  private sideScroll = new Map<Tab, number>();
  private cinema: Cinema;
  private stage: Stage;

  constructor(root: HTMLElement, persistence: Persistence) {
    this.root = root;
    this.persistence = persistence;
    this.root.innerHTML = this.shellHtml();
    this.root.addEventListener("click", (e) => this.onClick(e));
    this.root.addEventListener("keydown", (e) => this.onKeyOnElement(e));
    document.addEventListener("keydown", (e) => this.onKey(e));
    this.cinema = new Cinema(this.root.querySelector<HTMLElement>("#cinema")!);
    this.stage = new Stage(this.root.querySelector<HTMLElement>("#room-stage")!, { fps: 30, maxWidth: 1600 });
    touchHints(this.root);
    this.mapView = new MapView(this.root.querySelector<SVGSVGElement>("#map")!, () => this.renderMap());

    this.ui.modal = "menu";
    this.render();
  }

  /** Einen Spielstand aufnehmen, neu oder gespeichert */
  private enter(state: GameState, seenDay: number): void {
    this.state = state;
    this.ui = { seenDay, tab: "hafen" };
    this.selectDefaults();
    this.commit();
  }

  private openMenu(): void {
    this.state = undefined;
    this.ui = { seenDay: 0, tab: "hafen", modal: "menu" };
    this.render();
  }

  /** Das laufende Kapitel von seinem Anfang an, mit neuem Wetter */
  private retryChapter(): void {
    const start = this.persistence.load("kapitel");
    if (!start) return this.toast({ ok: false, message: "Der Anfang des Kapitels ist nicht mehr gespeichert." });
    start.rng = Date.now() >>> 0;
    this.enter(start, start.day - 1);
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
              <button data-action="zoom-in" data-hint="aus" title="Vergrößern (Mausrad)" aria-label="Vergrößern">+</button>
              <button data-action="zoom-out" title="Verkleinern" aria-label="Verkleinern">−</button>
              <button data-action="zoom-reset" title="Ganze Karte" aria-label="Ganze Karte">⤢</button>
            </div>
            <div id="room" class="room" hidden>
              <div id="room-stage" class="room-stage"></div>
              <button class="ghost room-back" data-action="leave-room">Zur Karte</button>
              <div class="room-caption"><h2></h2><p></p></div>
            </div>
            <div id="tracker"></div>
            <div id="toast" class="toast" role="status" aria-live="polite"></div></section>
          <aside class="side">
            <nav class="tabs" id="tabs" role="tablist"></nav>
            <div class="side-body" id="side"></div>
          </aside>
          <section class="chron-pane" id="chronicle"></section>
        </main>
        <div id="modal"></div>
        <div id="cinema"></div>
        <div class="turn"><p>Halte dein iPad bitte quer.</p><small>Karte und Kontor brauchen die ganze Breite.</small></div>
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
    const side = this.root.querySelector<HTMLElement>("#side")!;
    const tabs = this.root.querySelector("#tabs")!;
    const chron = this.root.querySelector("#chronicle")!;
    if (this.state) {
      const s = this.state;
      top.innerHTML = this.topbarHtml(s);
      tabs.innerHTML = this.tabsHtml(s);
      tabs.classList.toggle("five", tabsOf(s).length > 4);
      const scroll = side.scrollTop;
      side.innerHTML = this.tabBodyHtml(s);
      side.scrollTop = scroll;
      chron.innerHTML = this.chronicleHtml(s);
      this.renderMap();
    } else {
      top.innerHTML = `<div class="brand">Kogge &amp; Kontor</div>`;
      tabs.innerHTML = "";
      side.innerHTML = "";
      chron.innerHTML = "";
    }
    this.root.querySelector("#tracker")!.innerHTML = this.state && !this.room() ? trackerHtml(this.state) : "";
    this.renderRoom();
    // Mit dem Finger klappte sonst ungefragt die Tastatur auf
    const modal = this.modalHtml();
    this.root.querySelector("#modal")!.innerHTML = isTouch() ? modal.replace(/(<input[^>]*) autofocus/g, "$1") : modal;
    const focus = this.root.querySelector<HTMLElement>("#modal [autofocus]");
    focus?.focus();
  }

  /** Welcher Raum ist im großen Feld zu sehen? undefined = Karte */
  private room(): Room | undefined {
    const s = this.state;
    if (!s) return undefined;
    switch (this.ui.tab) {
      case "auftraege": return questRoom(s);
      case "haus": return houseRoom(s);
      case "konto": return ledgerRoom(s);
      case "hinterzimmer": return backRoom(s);
      default: return this.ui.cityView && this.ui.selectedCity ? cityRoom(s, this.ui.selectedCity) : undefined;
    }
  }

  private renderRoom(): void {
    const el = this.root.querySelector<HTMLElement>("#room")!;
    const room = this.room();
    el.hidden = !room;
    if (room) {
      el.querySelector("h2")!.textContent = room.title;
      el.querySelector("p")!.textContent = room.line;
      if (this.stage.picture !== room.picture) {
        this.stage.el.classList.remove("shown");
        // Beim Betreten kommt die Kamera ein Stück näher
        this.stage.show(room.picture, [0.5, 0.5, 1.02], [0.5, 0.52, 1.09], 14)
          .then(() => this.stage.el.classList.add("shown"))
          .catch(() => undefined);
      } else this.stage.start();
    } else this.stage.stop();
    if (this.cinema.playing) return;
    setAmbience(!this.state ? "stille" : room?.ambience ?? "meer");
    setMusic(this.score(room));
  }

  /** Welche Musik passt zu Ort, Jahreszeit und Lage? */
  private score(room?: Room): Track[] {
    const s = this.state;
    if (!s) return ["ausfahrt"];
    if (this.ui.modal === "victory") return ["triumph"];
    if (this.ui.modal === "gameover") return ["trauer"];
    if (this.ui.modal === "chapter") return [chapterEndMusic(s)];
    return room?.music ? [room.music] : mapScore(monthOf(s.day));
  }

  private renderMap(): void {
    const dyn = this.root.querySelector("#map-dynamic")!;
    dyn.innerHTML = this.state ? dynamicLayerSvg(this.state, { ...this.ui, zoom: this.mapView?.zoom ?? 1 }) : "";
  }

  // ------------------------------------------------------------ Kopfzeile & Reiter

  private topbarHtml(s: GameState): string {
    const worth = netWorth(s);
    const costs = weeklyCosts(s).reduce((a, c) => a + c.amount, 0);
    const winter = isWinterSeason(s.day) ? `<span class="badge winter" title="Zwischen Martini und Petri Stuhlfeier sind Seereisen gefährlich und langsamer.">Winterzeit</span>` : "";
    return `
      <div class="brand">Kogge &amp; Kontor</div>
      <div class="house"><span>Haus ${escapeHtml(s.player.familyName)}</span><small>${escapeHtml(s.player.firstName)}, ${rankTitle(s)}</small></div>
      <div class="date"><span class="date-main">${formatDate(s.day)}</span><span class="season">${seasonName(s.day)} ${winter}</span></div>
      <div class="stat money ${s.player.money < 0 ? "neg" : ""}"><span class="label">Silber</span><span class="value">${mark(s.player.money)}</span></div>
      <div class="stat"><span class="label">Vermögen</span><span class="value">${mark(worth)}</span></div>
      <div class="stat rep"><span class="label">Ansehen</span><span class="value">${Math.round(s.player.reputation)}</span></div>
      <div class="stat wages" title="Heuer, Sold, Löhne und Zinsen"><span class="label">Kosten / Woche</span><span class="value">${mark(costs)}</span></div>
      <div class="spacer"></div>
      <button class="ghost icon" data-action="sound" title="Musik und Geräusche (M: Ton an/aus)" aria-label="Musik und Geräusche einstellen">${isMuted() ? "🔇" : "🔔"}</button>
      <button class="ghost" data-action="help" title="Wie man Handel treibt">Hilfe</button>
      <button class="ghost" data-action="menu" title="Der Spielstand wird laufend gesichert">Hauptmenü</button>
      <button class="primary end-week" data-action="end-week" data-hint="aus" title="Leertaste" ${s.gameOver ? "disabled" : ""}>Woche beenden</button>`;
  }

  /** kleine Hinweise an den Reitern: Wo wartet etwas? */
  private tabAlert(s: GameState, tab: Tab): string {
    if (tab === "auftraege" && readyToDeliver(s)) return `<span class="dot soft" title="Ware liegt zum Abliefern bereit">•</span>`;
    if (tab === "hinterzimmer" && s.trials.length) return `<span class="dot" title="Gerichtsverfahren">!</span>`;
    if (tab === "konto" && s.loans.some((l) => l.dueDay - s.day < 28)) return `<span class="dot" title="Kredit bald fällig">!</span>`;
    if (tab === "haus" && s.player.candidacy) return `<span class="dot soft" title="Kandidatur läuft">•</span>`;
    return "";
  }

  private tabsHtml(s: GameState): string {
    return tabsOf(s).map((t) => `<button role="tab" aria-selected="${this.ui.tab === t.id}" class="tab ${this.ui.tab === t.id ? "on" : ""}" data-action="tab" data-tab="${t.id}">${t.label}${this.tabAlert(s, t.id)}</button>`).join("");
  }

  private tabBodyHtml(s: GameState): string {
    switch (this.ui.tab) {
      case "auftraege": return questsHtml(s);
      case "haus": return houseHtml(s);
      case "konto": return ledgerHtml(s);
      case "hinterzimmer": return backroomHtml(s);
      default: return harborHtml(s, this.ui);
    }
  }

  // ------------------------------------------------------------ Chronik

  private chronicleHtml(s: GameState): string {
    const entries = [...s.journal].reverse().slice(0, 100);
    const items = entries.map((e: JournalEntry) => {
      const fresh = e.day > this.ui.seenDay ? "fresh" : "";
      return `<li class="entry ${e.kind} ${fresh}"><span class="when">${formatDate(e.day).replace(" Anno ", " ")}</span><span class="what">${escapeHtml(e.text)}</span></li>`;
    });
    const memories = s.album?.length ? `<button class="link" data-action="album">Erinnerungen (${s.album.length})</button>` : "";
    return `<div class="chron-head"><h2>Chronik</h2>${memories}</div><ol class="entries">${items.join("")}</ol>`;
  }

  // ------------------------------------------------------------ Dialoge

  private modalHtml(): string {
    const m = this.ui.modal;
    if (!m) return "";
    const s = this.state;
    let inner = "";
    if (m === "menu") {
      inner = menuHtml({ kampagne: this.persistence.load("kampagne"), frei: this.persistence.load("frei") });
    } else if (m === "intro") {
      inner = introHtml(this.ui.mode ?? "frei");
    } else if (m === "letter" && s) {
      const record = openLetter(s);
      inner = record ? letterHtml(s, record) : "";
    } else if (m === "reread" && s) {
      const record = s.campaign?.letters.find((l) => l.id === this.ui.letterId);
      inner = record ? letterHtml(s, record, true) : "";
    } else if (m === "chapter" && s) {
      inner = chapterEndHtml(s);
    } else if (m === "retry") {
      inner = `<div class="dialog"><h3>Kapitel wiederholen?</h3><p>Der jetzige Stand der Kampagne wird dabei durch den Anfang des Kapitels ersetzt.</p>
        <div class="actions"><button data-action="menu" autofocus>Zum Hauptmenü</button><button class="primary danger" data-action="retry">Von vorn beginnen</button></div></div>`;
    } else if (m === "tofree") {
      inner = `<div class="dialog"><h3>Freies Spiel überschreiben?</h3><p>Es gibt bereits ein freies Spiel. Es geht verloren, wenn du diesen Stand übernimmst. Die Kampagne bleibt in jedem Fall erhalten.</p>
        <div class="actions"><button data-action="menu" autofocus>Abbrechen</button><button class="primary danger" data-action="to-free-now">Überschreiben</button></div></div>`;
    } else if (m === "help") {
      inner = `<div class="dialog wide">${HELP_HTML}${this.filmSwitchHtml()}<div class="actions"><button class="primary" data-action="close" autofocus>Verstanden</button></div></div>`;
    } else if (m === "sound") {
      const slider = (id: string, label: string, v: number) =>
        `<label class="slider"><span>${label}</span><input type="range" min="0" max="100" step="5" value="${Math.round(v * 100)}" data-volume="${id}" ${isMuted() ? "disabled" : ""} /><output>${Math.round(v * 100)} %</output></label>`;
      inner = `<div class="dialog"><h3>Musik und Geräusche</h3>
        ${slider("musik", "Musik", musicVolume())}${slider("geraeusche", "Geräusche", noiseVolume())}
        <div class="actions"><button data-action="mute">${isMuted() ? "Ton einschalten" : "Ton ausschalten"}</button><button class="primary" data-action="close" autofocus>Schließen</button></div></div>`;
    } else if (m === "album" && s) {
      const cards = (s.album ?? []).map((c, i) => ({ c, i, scene: SCENES[c.id] })).filter((x) => x.scene).reverse()
        .map(({ c, i, scene }) => `<button class="memory" data-action="replay" data-index="${i}"><img src="${pictureUrl(scene.shots[scene.shots.length - 1].pic)}" alt="" loading="lazy" decoding="async" /><b>${escapeHtml(scene.title(c.vars))}</b><small>${formatDate(c.day)}</small></button>`);
      inner = `<div class="dialog album"><h3>Erinnerungen des Hauses ${escapeHtml(s.player.familyName)}</h3><div class="memories">${cards.join("")}</div>
        ${this.filmSwitchHtml()}<div class="actions"><button class="primary" data-action="close" autofocus>Schließen</button></div></div>`;
    } else if (m === "newgame") {
      inner = `<div class="dialog"><h3>${this.ui.mode === "kampagne" ? "Kampagne neu beginnen?" : "Neues Spiel beginnen?"}</h3><p>Der gespeicherte Stand ${this.ui.mode === "kampagne" ? "der Kampagne" : "des freien Spiels"} geht verloren, sobald du das Erbe antrittst.</p>
        <div class="actions"><button data-action="menu" autofocus>Abbrechen</button><button class="primary danger" data-action="newgame" data-mode="${this.ui.mode ?? "frei"}">Neu beginnen</button></div></div>`;
    } else if (m === "buyship" && s && this.ui.buyShipType) {
      const t = SHIP_TYPES[this.ui.buyShipType];
      inner = `<div class="dialog">${pictureStrip("werft")}<h3>Eine ${t.name} erwerben</h3>
        <form data-form="buyship"><label>Name des Schiffes <input name="name" value="${escapeHtml(suggestShipName(s))}" maxlength="40" autofocus required /></label>
        <p class="muted">Preis: ${mark(t.price)} · ${t.capacity} Last Laderaum</p>
        <div class="actions"><button type="button" data-action="close">Abbrechen</button><button class="primary" type="submit">Kaufen und taufen</button></div></form></div>`;
    } else if (m === "rename" && s && this.ui.pendingShipId !== undefined) {
      const ship = shipById(s, this.ui.pendingShipId);
      inner = `<div class="dialog"><h3>Schiff umbenennen</h3>
        <form data-form="rename"><label>Neuer Name <input name="name" value="${escapeHtml(ship?.name ?? "")}" maxlength="40" autofocus required /></label>
        <div class="actions"><button type="button" data-action="close">Abbrechen</button><button class="primary" type="submit">Umbenennen</button></div></form></div>`;
    } else if (m === "sellship" && s && this.ui.pendingShipId !== undefined) {
      const ship = shipById(s, this.ui.pendingShipId);
      inner = `<div class="dialog"><h3>„${escapeHtml(ship?.name ?? "")}“ verkaufen?</h3>
        <p>Ein Schiff gibt man nicht leichtfertig her. Die Mannschaft wird ausbezahlt, der Käufer zahlt den Schätzwert.</p>
        <div class="actions"><button data-action="close" autofocus>Behalten</button><button class="primary danger" data-action="sellship">Verkaufen</button></div></div>`;
    } else if (m === "gameover" && s) {
      inner = `<div class="dialog"><h3>Das Ende des Hauses ${escapeHtml(s.player.familyName)}</h3><p>${escapeHtml(s.gameOver ?? "")}</p>
        <p class="muted">${formatDate(s.day)} · ${s.stats.voyages} Seereisen · ${s.player.generation}. Generation</p>
        <div class="actions"><button data-action="menu">Hauptmenü</button><button class="primary" data-action="newgame" data-mode="frei">Neues Spiel</button></div></div>`;
    } else if (m === "victory" && s) {
      inner = `<div class="letter victory">${victoryHtml(s)}
        <div class="actions"><button data-action="menu">Hauptmenü</button><button class="primary" data-action="close" autofocus>Weiterspielen</button></div></div>`;
    }
    const scenery: Partial<Record<NonNullable<UiState["modal"]>, PictureId>> = { menu: "ausfahrt", intro: this.ui.mode === "kampagne" ? "nachlass" : "brief", gameover: "bankrott", victory: "hansetag" };
    let pic = scenery[m];
    if (m === "letter" && s) pic = letterPicture(openLetter(s)?.id ?? "");
    if (m === "reread") pic = letterPicture(this.ui.letterId ?? "");
    if (m === "chapter" && s) pic = chapterEndPicture(s);
    // Hilfsdialoge des Hauptmenüs behalten dessen Bild
    if (!s && !pic) pic = "ausfahrt";
    return `<div class="backdrop ${pic ? "scenic" : ""}">${pic ? `<div class="backdrop-pic" style="background-image: url('${pictureUrl(pic)}')"></div>` : ""}${inner}</div>`;
  }

  private filmSwitchHtml(): string {
    return `<p class="film-switch"><span>Filmsequenzen bei großen Ereignissen: <b>${filmsOn() ? "an" : "aus"}</b></span> <button class="small-btn" data-action="films">${filmsOn() ? "Ausschalten" : "Einschalten"}</button></p>`;
  }

  // ------------------------------------------------------------ Eingaben

  private toast(r: Result): void {
    const el = this.root.querySelector<HTMLElement>("#toast")!;
    el.textContent = r.message;
    el.className = `toast show ${r.ok ? "ok" : "err"}`;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (el.className = "toast"), 3600);
  }

  private commit(r?: Result, cue?: "coin" | "bell"): void {
    const s = this.state;
    if (r) play(!r.ok ? "error" : cue ?? "page");
    if (s) advanceCampaign(s, false);
    const scenes = s ? takeScenes(s) : [];
    if (s) {
      if (this.ui.selectedShipId !== undefined && !shipById(s, this.ui.selectedShipId)) this.ui.selectedShipId = s.ships[0]?.id;
      this.save(s);
    }
    this.render();
    this.cinema.play(filmsOn() ? scenes : [], () => {
      this.finale();
      if (r) this.toast(r);
    });
  }

  /** Nach den Filmen: Sieg oder Ende des Hauses verkünden, den Raum wieder beleben */
  private finale(): void {
    const s = this.state;
    if (s?.campaign && (s.gameOver || s.campaign.status !== "laufend")) this.ui.modal = "chapter";
    else if (s?.gameOver) this.ui.modal = "gameover";
    else if (s && openLetter(s) && !this.ui.modal) this.ui.modal = "letter";
    else if (s?.victory && !s.flags.includes("sieg-gefeiert")) {
      s.flags.push("sieg-gefeiert");
      this.ui.modal = "victory";
      this.save(s);
    }
    this.render();
  }

  private save(s: GameState): void {
    this.persistence.save(s.campaign ? "kampagne" : "frei", s);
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
    if (this.cinema.playing) return this.cinema.key(e);
    if (e.key === "Escape" && !this.ui.modal && this.room()) return this.leaveRoom();
    if (this.ui.modal) {
      if (e.key !== "Escape") return;
      if (this.ui.modal === "intro") return this.openMenu();
      if (["menu", "gameover", "chapter", "retry", "tofree"].includes(this.ui.modal)) return;
      if (this.ui.modal === "letter") {
        const record = this.state && openLetter(this.state);
        if (record) this.putAway(record.id);
        return;
      }
      return this.closeModal();
    }
    if (t.closest("input, textarea, button, [role=button], summary")) return;
    if (e.key === " " && this.state && !this.state.gameOver) {
      e.preventDefault();
      this.doEndWeek();
    }
    if (e.key.toLowerCase() === "m" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      toggleMute();
      this.render();
    }
    const n = Number(e.key);
    const tabs = this.state ? tabsOf(this.state) : [];
    if (n >= 1 && n <= tabs.length) {
      this.ui.tab = tabs[n - 1].id;
      this.render();
    }
  }

  /** Dialog schließen; aus dem Hauptmenü heraus führt er dorthin zurück */
  private closeModal(): void {
    this.ui.modal = this.state ? undefined : "menu";
    this.render();
  }

  /** Einen gelesenen Brief weglegen; der nächste folgt sofort */
  private putAway(id: string): void {
    const s = this.state;
    if (!s || !closeLetter(s, id).ok) return;
    this.ui.modal = undefined;
    this.commit();
  }

  /** zurück zur Karte */
  private leaveRoom(): void {
    this.ui.cityView = false;
    this.ui.tab = "hafen";
    this.render();
  }

  private doEndWeek(): void {
    const s = this.state;
    if (!s) return;
    this.ui.seenDay = s.day;
    const r = endWeek(s);
    this.commit(r.ok ? { ok: true, message: `Eine Woche ist vergangen – ${r.message}.` } : r, "bell");
  }

  private onClick(e: MouseEvent): void {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!el) return;
    const s = this.state;
    const a = el.dataset.action!;
    const d = el.dataset;
    e.stopPropagation();

    switch (a) {
      case "sound":
        this.ui.modal = "sound";
        return this.render();
      case "mute":
        toggleMute();
        if (!isMuted()) play("bell");
        return this.render();
      case "help":
        this.ui.modal = "help";
        return this.render();
      case "films":
        setFilms(!filmsOn());
        return this.render();
      case "close":
        return this.closeModal();
      case "menu":
        return this.openMenu();
      case "continue": {
        const saved = this.persistence.load(d.mode as Mode);
        return saved ? this.enter(saved, saved.day - 7) : undefined;
      }
      case "retry":
        return this.retryChapter();
      case "zoom-in":
        return this.mapView.zoomBy(1.5);
      case "zoom-out":
        return this.mapView.zoomBy(1 / 1.5);
      case "zoom-reset":
        return this.mapView.reset();
      case "newgame-ask":
        this.ui.mode = d.mode as Mode;
        this.ui.modal = "newgame";
        return this.render();
      case "newgame":
        this.state = undefined;
        this.ui = { seenDay: 0, modal: "intro", tab: "hafen", mode: d.mode as Mode };
        return this.render();
    }
    if (!s) return;

    const n = (k: string) => Number(d[k]);
    switch (a) {
      case "leave-room":
        return this.leaveRoom();
      case "view-city":
        this.ui.cityView = !this.ui.cityView;
        return this.render();
      case "album":
        this.ui.modal = "album";
        return this.render();
      case "replay": {
        const c = s.album?.[n("index")];
        if (c) this.cinema.play([c], () => this.render());
        return;
      }
      case "end-week":
        return this.doEndWeek();
      // Kampagne
      case "answer": {
        const r = answerLetter(s, d.letter!, d.choice!);
        play(r.ok ? "page" : "error");
        this.save(s);
        this.render();
        return r.ok ? undefined : this.toast(r);
      }
      case "letter-close":
        play("page");
        return this.putAway(d.letter!);
      case "reread":
        this.ui.letterId = d.letter;
        this.ui.modal = "reread";
        return this.render();
      case "pay-debt":
        return this.commit(payDebt(s, d.debt!, n("amount")), "coin");
      case "deliver":
        return this.commit(deliverGoods(s, d.goal!), "coin");
      case "next-chapter": {
        const next = nextChapter(s);
        if (!next) return this.toast({ ok: false, message: "Hier endet die Geschichte." });
        this.persistence.save("kapitel", next);
        return this.enter(next, next.day - 1);
      }
      case "finish-chapter":
        return this.commit(finishChapter(s), "bell");
      case "retry-ask":
        this.ui.modal = "retry";
        return this.render();
      case "to-free":
        if (this.persistence.load("frei")) {
          this.ui.modal = "tofree";
          return this.render();
        }
        return this.continueFree();
      case "to-free-now":
        return this.continueFree();
      case "tab":
        this.sideScroll.set(this.ui.tab, this.root.querySelector<HTMLElement>("#side")!.scrollTop);
        this.ui.tab = d.tab as Tab;
        this.render();
        this.root.querySelector<HTMLElement>("#side")!.scrollTop = this.sideScroll.get(this.ui.tab) ?? 0;
        return;
      case "select-city":
        this.ui.selectedCity = d.city as CityId;
        this.ui.tab = "hafen";
        return this.render();
      case "select-ship": {
        const ship = shipById(s, n("ship"));
        this.ui.selectedShipId = n("ship");
        this.ui.tab = "hafen";
        if (ship) this.ui.selectedCity = ship.location.kind === "port" ? ship.location.city : ship.location.to;
        return this.render();
      }
      case "rename":
        this.ui.pendingShipId = n("ship");
        this.ui.modal = "rename";
        return this.render();
      case "market-mode":
        this.ui.marketMode = d.mode as "ship" | "kontor";
        return this.render();
      case "buy":
      case "sell": {
        const trader: Trader = d.trader === "kontor" ? { kind: "kontor", city: d.city as CityId } : { kind: "ship", id: n("ship") };
        const good = d.good as GoodId;
        return this.commit(a === "buy" ? buy(s, trader, good, n("qty")) : sell(s, trader, good, n("qty")), "coin");
      }
      case "transfer":
        return this.commit(transfer(s, n("ship"), d.good as GoodId, n("qty"), d.dir === "in"));
      case "sail":
        if (this.ui.selectedShipId === undefined) return;
        return this.commit(setSail(s, this.ui.selectedShipId, d.city as CityId));
      case "repair":
        return this.commit(repair(s, n("ship")));
      case "guards":
        return this.commit(setGuards(s, n("ship"), n("n")));
      case "buyship-ask":
        this.ui.buyShipType = d.type as ShipTypeId;
        this.ui.modal = "buyship";
        return this.render();
      case "sellship-ask":
        this.ui.pendingShipId = n("ship");
        this.ui.modal = "sellship";
        return this.render();
      case "sellship": {
        this.ui.modal = undefined;
        return this.commit(this.ui.pendingShipId !== undefined ? sellShip(s, this.ui.pendingShipId) : undefined);
      }
      case "buy-kontor":
        return this.commit(buyKontor(s, d.city as CityId));
      case "expand-kontor":
        return this.commit(expandKontor(s, d.city as CityId));
      case "build-workshop":
        return this.commit(buildWorkshop(s, d.city as CityId, d.type as WorkshopType));
      case "workers":
        return this.commit(setWorkers(s, d.city as CityId, n("workshop"), n("n")));
      case "sell-workshop":
        return this.commit(sellWorkshop(s, d.city as CityId, n("workshop")));
      // Haus & Rat
      case "gift":
        return this.commit(sendGift(s, n("suitor"), n("amount")));
      case "propose":
        return this.commit(propose(s, n("suitor")));
      case "join":
        return this.commit(joinSociety(s, n("level")));
      case "donate":
        return this.commit(donate(s, n("amount")));
      case "feast":
        return this.commit(holdFeast(s));
      case "endow":
        return this.commit(endow(s, d.id!));
      case "candidacy":
        return this.commit(registerCandidacy(s));
      case "withdraw":
        return this.commit(withdrawCandidacy(s));
      // Kontobuch
      case "take-loan": {
        const offer = loanOffers(s)[n("index")];
        return this.commit(offer ? takeLoan(s, offer) : { ok: false, message: "Das Angebot gilt nicht mehr." });
      }
      case "repay":
        return this.commit(repayLoan(s, n("loan")));
      // Hinterzimmer
      case "bribe":
        return this.commit(bribeJudge(s, n("trial"), n("amount")));
      case "buy-votes":
        return this.commit(buyVotes(s, n("amount")));
      case "scheme":
        return this.commit(runScheme(s, d.scheme as Scheme["id"], n("rival")));
    }
  }

  private continueFree(): void {
    const copy = this.state && toFreeGame(this.state);
    if (copy) this.enter(copy, copy.day - 7);
  }

  /** Formulare der Dialoge */
  handleSubmit(form: HTMLFormElement): void {
    const data = new FormData(form);
    const kind = form.dataset.form;
    if (kind === "intro") {
      const first = String(data.get("first") ?? "").trim() || "Jakob";
      const family = String(data.get("family") ?? "").trim() || "Holste";
      const gender = (String(data.get("gender") ?? "m") === "f" ? "f" : "m") as Gender;
      const campaign = form.dataset.mode === "kampagne";
      const state = campaign ? newCampaign(first, family, Date.now(), gender) : newGame(first, family, Date.now(), gender);
      if (campaign) this.persistence.save("kapitel", state);
      return this.enter(state, state.day - 1);
    }
    const s = this.state;
    if (!s) return;
    if (kind === "buyship" && this.ui.buyShipType && this.ui.selectedCity) {
      const r = buyShip(s, this.ui.selectedCity, this.ui.buyShipType, String(data.get("name") ?? ""));
      this.ui.modal = undefined;
      if (r.ok) this.ui.selectedShipId = s.ships[s.ships.length - 1].id;
      return this.commit(r);
    }
    if (kind === "rename" && this.ui.pendingShipId !== undefined) {
      const r = renameShip(s, this.ui.pendingShipId, String(data.get("name") ?? ""));
      this.ui.modal = undefined;
      return this.commit(r);
    }
  }

  bindForms(): void {
    this.root.addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleSubmit(e.target as HTMLFormElement);
    });
    // Brieftext zeigt live den eingegebenen Familiennamen und die Anrede
    const refresh = () => {
      const form = this.root.querySelector<HTMLFormElement>("[data-form=intro]");
      const body = this.root.querySelector("#letter-body");
      if (!form || !body) return;
      const data = new FormData(form);
      body.innerHTML = testamentHtml(String(data.get("family") ?? ""), String(data.get("gender") ?? "m") === "f" ? "f" : "m");
    };
    this.root.addEventListener("input", (e) => {
      const t = e.target as HTMLElement;
      if (t.closest("[data-form=intro]")) refresh();
      if (t instanceof HTMLInputElement && t.dataset.volume) {
        changeVolume(t.dataset.volume as "musik" | "geraeusche", Number(t.value) / 100);
        t.nextElementSibling!.textContent = `${t.value} %`;
      }
    });
    this.root.addEventListener("change", (e) => {
      if ((e.target as HTMLElement).dataset.volume === "geraeusche") play("bell");
      if ((e.target as HTMLElement).closest("[data-form=intro]")) refresh();
    });
  }
}
