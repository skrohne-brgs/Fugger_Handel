// Die Seekarte als SVG: statische Grundkarte + dynamische Ebene (Städte, Schiffe, Routen).
import { geoConicConformal } from "d3-geo";
import { CITIES, CITY_BY_ID, type CityId } from "../engine/data";
import { HOME_CITY, isFrozen, type GameState, type Ship } from "../engine/game";
import { findRoute, pointAlong, type LonLat } from "../engine/routes";
import { isBlocked } from "../engine/events";
import { GRATICULE_PATH, LAND_PATH, MAP_HEIGHT, MAP_WIDTH, PROJECTION } from "./mapData";
import { escapeHtml } from "./util";

const projection = geoConicConformal()
  .parallels([PROJECTION.parallels[0], PROJECTION.parallels[1]])
  .rotate([PROJECTION.rotate[0], PROJECTION.rotate[1], PROJECTION.rotate[2]])
  .scale(PROJECTION.scale)
  .translate([PROJECTION.translate[0], PROJECTION.translate[1]]);

export function project(p: LonLat): [number, number] {
  const r = projection(p);
  return r ? [r[0], r[1]] : [0, 0];
}

function pathD(points: LonLat[]): string {
  return points.map((p, i) => `${i ? "L" : "M"}${project(p).map((v) => v.toFixed(1)).join(",")}`).join("");
}

/** Label-Versatz, damit Namen nicht auf Küsten oder Nachbarn liegen */
const LABEL_POS: Partial<Record<CityId, [number, number, "start" | "end" | "middle"]>> = {
  luebeck: [-7, -9, "end"],
  wismar: [0, 21, "middle"],
  rostock: [8, 19, "start"],
  stralsund: [10, -6, "start"],
  hamburg: [-10, 5, "end"],
  bremen: [-10, 4, "end"],
  bruegge: [0, 22, "middle"],
  london: [0, -14, "middle"],
  bergen: [10, 4, "start"],
  skanoer: [10, 4, "start"],
  danzig: [0, 22, "middle"],
  visby: [-10, 4, "end"],
  stockholm: [10, 4, "start"],
  riga: [0, 22, "middle"],
  reval: [0, -14, "middle"],
  nowgorod: [0, 22, "middle"],
};

const SEA_LABELS: { text: string; lon: number; lat: number; size: number; rotate?: number }[] = [
  { text: "Mare Balticum", lon: 19.2, lat: 55.6, size: 26, rotate: 30 },
  { text: "Die Nordsee", lon: 3.2, lat: 55.2, size: 26, rotate: -10 },
  { text: "Skagerrak", lon: 9.0, lat: 58.0, size: 13, rotate: -15 },
  { text: "Bottnischer Meerbusen", lon: 20.0, lat: 61.1, size: 13, rotate: -60 },
  { text: "Finnischer Meerbusen", lon: 27.6, lat: 60.2, size: 11, rotate: 0 },
];

const LAND_LABELS: { text: string; lon: number; lat: number }[] = [
  { text: "Norwegen", lon: 9.0, lat: 61.0 },
  { text: "Schweden", lon: 14.6, lat: 59.6 },
  { text: "Dänemark", lon: 9.3, lat: 56.2 },
  { text: "Schonen", lon: 14.0, lat: 56.45 },
  { text: "Preußen", lon: 21.2, lat: 53.75 },
  { text: "Livland", lon: 25.6, lat: 57.6 },
  { text: "Rus", lon: 30.4, lat: 57.2 },
  { text: "Flandern", lon: 5.0, lat: 51.05 },
  { text: "England", lon: -0.9, lat: 52.6 },
  { text: "Pommern", lon: 15.6, lat: 53.6 },
  { text: "Sachsen", lon: 10.4, lat: 52.9 },
];

function compassRose(x: number, y: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const len = i % 2 === 0 ? r : r * 0.55;
    const a1 = a - Math.PI / 8;
    const a2 = a + Math.PI / 8;
    const w = r * 0.14;
    pts.push(
      `<path d="M${x},${y} L${x + Math.cos(a1) * w},${y + Math.sin(a1) * w} L${x + Math.cos(a) * len},${y + Math.sin(a) * len} Z" class="rose-dark"/>`,
      `<path d="M${x},${y} L${x + Math.cos(a2) * w},${y + Math.sin(a2) * w} L${x + Math.cos(a) * len},${y + Math.sin(a) * len} Z" class="rose-light"/>`,
    );
  }
  return `<g class="compass">
    <circle cx="${x}" cy="${y}" r="${r * 0.78}" class="rose-ring"/>
    <circle cx="${x}" cy="${y}" r="${r * 0.7}" class="rose-ring thin"/>
    ${pts.join("")}
    <text x="${x}" y="${y - r - 6}" class="rose-n">N</text>
  </g>`;
}

export const SHIP_GLYPH = `
  <path d="M-12,1 L12,1 L9,8 L-8,8 Z" class="hull"/>
  <path d="M-12,1 L-13,-4 L-7,-4 L-7,1 Z" class="hull"/>
  <path d="M12,1 L13,-2 L9,-2 L9,1 Z" class="hull"/>
  <line x1="0" y1="1" x2="0" y2="-19" class="mast"/>
  <path d="M-7,-16 Q0,-12 7,-16 L7,-5 Q0,-2 -7,-5 Z" class="sail"/>
  <path d="M-7,-12.4 Q0,-8.6 7,-12.4 L7,-9 Q0,-5.4 -7,-9 Z" class="sail-stripe"/>
  <path d="M0,-19 L7,-21 L0,-23 Z" class="pennant"/>
`;

/** Beschriftung von Meeren und Ländern – wächst beim Zoomen nur gedämpft mit */
function labelsSvg(k: number): string {
  const sea = SEA_LABELS.map((l) => {
    const [x, y] = project([l.lon, l.lat]);
    return `<text class="sea-label" font-size="${l.size}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)}) rotate(${l.rotate ?? 0})">${l.text}</text>`;
  }).join("");
  const land = LAND_LABELS.map((l) => {
    const [x, y] = project([l.lon, l.lat]);
    return `<text class="land-label" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})">${l.text}</text>`;
  }).join("");
  return `<g class="labels">${sea}${land}</g>`;
}

export function compassSvg(): string {
  return `<svg class="compass-svg" viewBox="-70 -78 140 140" aria-hidden="true">${compassRose(0, 0, 52)}</svg>`;
}

export function baseMapSvg(): string {
  return `
  <svg id="map" viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <rect x="-20" y="-20" width="${MAP_WIDTH + 40}" height="${MAP_HEIGHT + 40}" class="sea"/>
    <path d="${GRATICULE_PATH}" class="graticule"/>
    <path d="${LAND_PATH}" class="coast-shade"/>
    <path d="${LAND_PATH}" class="land"/>
    <g id="map-dynamic"></g>
  </svg>`;
}

export interface MapUiState {
  selectedShipId?: number;
  selectedCity?: CityId;
  /** aktuelle Vergrößerung der Karte (1 = ganze Karte) */
  zoom?: number;
}

function shipPosition(state: GameState, ship: Ship): { xy: [number, number]; route?: LonLat[] } {
  const loc = ship.location;
  if (loc.kind === "port") return { xy: project([CITY_BY_ID[loc.city].lon, CITY_BY_ID[loc.city].lat]) };
  const route = findRoute(loc.from, loc.to);
  const t = (state.day - loc.departDay) / Math.max(1, loc.arriveDay - loc.departDay);
  return { xy: project(pointAlong(route.path, Math.min(0.97, t))), route: route.path };
}

export function dynamicLayerSvg(state: GameState, ui: MapUiState): string {
  const parts: string[] = [];
  const selected = state.ships.find((s) => s.id === ui.selectedShipId);
  // Beim Hineinzoomen wachsen Symbole und Schrift nur gedämpft mit
  const k = 1 / Math.pow(ui.zoom ?? 1, 0.8);
  const sw = (1 / (ui.zoom ?? 1)).toFixed(3);
  parts.push(labelsSvg(k));

  // geplante Route
  if (selected && selected.location.kind === "port" && ui.selectedCity && ui.selectedCity !== selected.location.city) {
    const r = findRoute(selected.location.city, ui.selectedCity);
    parts.push(`<path d="${pathD(r.path)}" class="route plan" style="stroke-width:${2.4 * Number(sw)}px"/>`);
  }
  // Routen der Schiffe auf See
  for (const s of state.ships) {
    if (s.location.kind !== "sea") continue;
    const r = findRoute(s.location.from, s.location.to);
    parts.push(`<path d="${pathD(r.path)}" class="route ${s.id === ui.selectedShipId ? "active" : ""}" style="stroke-width:${1.6 * Number(sw)}px"/>`);
  }

  // Schiffe der Rivalen – nur auf See, kleiner und in den Farben ihres Hauses
  for (const r of state.rivals) {
    for (const s of r.ships) {
      if (s.location.kind !== "sea") continue;
      const [x, y] = shipPosition(state, s).xy;
      parts.push(`
      <g class="ship rival sea" style="--house:${r.color}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(k * 0.72).toFixed(3)})">
        <title>${escapeHtml(s.name)} – Haus ${escapeHtml(r.family)}</title>
        <ellipse rx="15" ry="5" cy="8" class="wake"/>
        ${SHIP_GLYPH}
      </g>`);
    }
  }

  // Städte
  for (const c of CITIES) {
    const [x, y] = project([c.lon, c.lat]);
    const [dx, dy, anchor] = LABEL_POS[c.id] ?? [8, 4, "start"];
    const frozen = isFrozen(c.id, state.day);
    const cls = [
      "city",
      c.status,
      c.id === ui.selectedCity ? "selected" : "",
      c.id === HOME_CITY ? "home" : "",
      frozen ? "frozen" : "",
    ].join(" ");
    const marker =
      c.status === "kontor"
        ? `<rect x="-6" y="-6" width="12" height="12" class="marker"/>`
        : c.status === "fremd"
          ? `<circle r="5.5" class="marker"/>`
          : `<circle r="7" class="marker"/><path d="M-7,0 A7,7 0 0 1 7,0 Z" class="marker-top"/>`;
    parts.push(`
      <g class="${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})" data-action="select-city" data-city="${c.id}" tabindex="0" role="button" aria-label="${c.name}">
        <circle r="18" class="hit"/>
        ${frozen ? `<circle r="12" class="ice"/>` : ""}
        ${c.id === ui.selectedCity ? `<circle r="13" class="sel-ring"/>` : ""}
        ${marker}
        ${state.kontore[c.id] ? `<g class="kontor-flag" transform="translate(-9 -9)"><line x1="0" y1="0" x2="0" y2="-12"/><path d="M0,-12 L8,-9.5 L0,-7 Z"/><title>Dein Kontor</title></g>` : ""}
        ${isBlocked(state, c.id) ? `<g class="blocked-mark"><line x1="-9" y1="-9" x2="9" y2="9"/><line x1="9" y1="-9" x2="-9" y2="9"/></g>` : ""}
        ${state.effects.some((e) => e.kind === "pest" && e.cities.includes(c.id) && e.until > state.day) ? `<text x="0" y="-12" text-anchor="middle" class="plague-mark">✝</text>` : ""}
        <text x="${dx}" y="${dy}" text-anchor="${anchor}" class="city-label">${c.name}</text>
      </g>`);
  }

  // Schiffe (mehrere im selben Hafen leicht versetzt)
  const portCount = new Map<string, number>();
  for (const s of state.ships) {
    const pos = shipPosition(state, s);
    let [x, y] = pos.xy;
    if (s.location.kind === "port") {
      const n = portCount.get(s.location.city) ?? 0;
      portCount.set(s.location.city, n + 1);
      x += (14 + n * 16) * k;
      y -= 12 * k;
    }
    const sel = s.id === ui.selectedShipId ? "selected" : "";
    parts.push(`
      <g class="ship ${sel} ${s.location.kind}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})" data-action="select-ship" data-ship="${s.id}">
        <title>${escapeHtml(s.name)}</title>
        <ellipse rx="15" ry="5" cy="8" class="wake"/>
        ${SHIP_GLYPH}
      </g>`);
  }
  return parts.join("");
}

// ---------------------------------------------------------------- Zoomen & Verschieben

const MAX_ZOOM = 4.5;

export class MapView {
  zoom = 1;
  private cx = MAP_WIDTH / 2;
  private cy = MAP_HEIGHT / 2;
  private drag?: { x: number; y: number; cx: number; cy: number; moved: boolean; id: number };
  /** Finger auf der Karte; zwei davon zoomen */
  private fingers = new Map<number, [number, number]>();
  private suppressClick = false;

  constructor(
    private svg: SVGSVGElement,
    private onChange: () => void,
  ) {
    svg.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });
    svg.addEventListener("pointerdown", (e) => this.onDown(e));
    svg.addEventListener("pointermove", (e) => this.onMove(e));
    svg.addEventListener("pointerup", (e) => this.onUp(e));
    svg.addEventListener("pointercancel", (e) => this.onUp(e));
    // Nach dem Ziehen keinen Klick auf Städte auslösen
    svg.addEventListener(
      "click",
      (e) => {
        if (this.suppressClick) {
          e.stopPropagation();
          e.preventDefault();
          this.suppressClick = false;
          return;
        }
        this.snap(e);
      },
      true,
    );
    this.apply();
  }

  private unitsPerPixel(): number {
    const ctm = this.svg.getScreenCTM();
    return ctm && ctm.a ? 1 / ctm.a : 1;
  }

  private toSvg(clientX: number, clientY: number): [number, number] {
    const ctm = this.svg.getScreenCTM();
    if (!ctm) return [this.cx, this.cy];
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return [p.x, p.y];
  }

  private apply(): void {
    const w = MAP_WIDTH / this.zoom;
    const h = MAP_HEIGHT / this.zoom;
    this.cx = Math.min(MAP_WIDTH - w / 2, Math.max(w / 2, this.cx));
    this.cy = Math.min(MAP_HEIGHT - h / 2, Math.max(h / 2, this.cy));
    this.svg.setAttribute("viewBox", `${(this.cx - w / 2).toFixed(1)} ${(this.cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    this.svg.classList.toggle("zoomed", this.zoom > 1.01);
  }

  zoomBy(factor: number, at?: [number, number]): void {
    const old = this.zoom;
    const z = Math.min(MAX_ZOOM, Math.max(1, old * factor));
    if (z === old) return;
    const [px, py] = at ?? [this.cx, this.cy];
    // Punkt unter dem Mauszeiger bleibt stehen
    this.cx = px + (this.cx - px) * (old / z);
    this.cy = py + (this.cy - py) * (old / z);
    this.zoom = z;
    this.apply();
    this.onChange();
  }

  reset(): void {
    this.zoom = 1;
    this.cx = MAP_WIDTH / 2;
    this.cy = MAP_HEIGHT / 2;
    this.apply();
    this.onChange();
  }

  /** Karte auf einen Ort ausrichten (z. B. Heimathafen) */
  focus(lonLat: LonLat, zoom: number): void {
    const [x, y] = project(lonLat);
    this.zoom = zoom;
    this.cx = x;
    this.cy = y;
    this.apply();
    this.onChange();
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    const speed = e.ctrlKey ? 0.012 : e.deltaMode === 1 ? 0.05 : 0.0022;
    this.zoomBy(Math.exp(-e.deltaY * speed), this.toSvg(e.clientX, e.clientY));
  }

  /** Ein Finger ist breiter als Wismar: Gemeint ist, was dem Tipp am nächsten liegt, Stadt oder eigenes Schiff */
  private snap(e: MouseEvent): void {
    if ((e as PointerEvent).pointerType !== "touch" || !e.isTrusted) return;
    let best: Element | undefined;
    let dist = 34;
    for (const el of this.svg.querySelectorAll<SVGGElement>(".city, .ship:not(.rival)")) {
      const m = el.getScreenCTM();
      const lift = el.classList.contains("ship") ? 6 : 0;   // das Schiffchen steht über seinem Nullpunkt
      const d = m ? Math.hypot(m.e - e.clientX, m.f - lift * m.d - e.clientY) : Infinity;
      if (d < dist) [best, dist] = [el, d];
    }
    if (!best || (e.target as Element).closest(".city, .ship") === best) return;
    e.stopPropagation();
    best.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  }

  /** Abstand und Mitte der beiden Finger */
  private pinch(): { d: number; x: number; y: number } {
    const [a, b] = [...this.fingers.values()];
    return { d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
  }

  private onDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    if (e.pointerType === "touch") {
      if (e.isPrimary) this.fingers.clear();
      this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.fingers.size === 2) {
        // Beim Zoomen wird die Karte neu gezeichnet; so bleiben die Finger trotzdem bei ihr
        for (const id of this.fingers.keys()) this.svg.setPointerCapture(id);
        this.drag = undefined;
        this.suppressClick = true;
      }
      if (this.fingers.size > 1) return;
    }
    // Nach dem Ziehen mit dem Finger folgt kein Klick, der die Sperre aufhöbe
    this.suppressClick = false;
    this.drag = { x: e.clientX, y: e.clientY, cx: this.cx, cy: this.cy, moved: false, id: e.pointerId };
  }

  private onMove(e: PointerEvent): void {
    if (this.fingers.has(e.pointerId)) {
      const before = this.fingers.size === 2 ? this.pinch() : undefined;
      this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (before) {
        const now = this.pinch();
        const u = this.unitsPerPixel();
        this.cx -= (now.x - before.x) * u;
        this.cy -= (now.y - before.y) * u;
        this.apply();
        this.zoomBy(now.d / before.d, this.toSvg(now.x, now.y));
        return;
      }
    }
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      this.svg.setPointerCapture(e.pointerId);
      this.svg.classList.add("dragging");
    }
    const u = this.unitsPerPixel();
    this.cx = d.cx - dx * u;
    this.cy = d.cy - dy * u;
    this.apply();
  }

  private onUp(e: PointerEvent): void {
    if (this.fingers.delete(e.pointerId) && this.fingers.size === 1) {
      // Der verbliebene Finger verschiebt weiter
      const [[id, [x, y]]] = this.fingers;
      this.drag = { x, y, cx: this.cx, cy: this.cy, moved: true, id };
      return;
    }
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    if (d.moved) {
      this.suppressClick = true;
      this.svg.classList.remove("dragging");
      if (this.svg.hasPointerCapture(e.pointerId)) this.svg.releasePointerCapture(e.pointerId);
    }
    this.drag = undefined;
  }
}
