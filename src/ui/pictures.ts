// Die Gemälde des Spiels – und was sich darin bewegt.
// Alle Koordinaten sind Anteile der Bildgröße (0..1, von links oben gemessen).
import type { CityId } from "../engine/data";

const FILES = import.meta.glob<string>("../assets/bilder/*.webp", { eager: true, query: "?url", import: "default" });

export type PictureId =
  | "hinterzimmer" | "haus" | "kontobuch" | "brief" | "wiege" | "gelage"
  | "hafen-luebeck" | "hafen-wendisch" | "hafen-danzig" | "hafen-elbe" | "hafen-west" | "hafen-london"
  | "hafen-nord" | "hafen-stockholm" | "hafen-ost" | "hafen-ostsee" | "hafen-schonen"
  | "ausfahrt" | "werft" | "sturm" | "sturmflut" | "seeraeuber" | "eis"
  | "hochzeit" | "trauer" | "pest" | "brand" | "gericht" | "rat" | "hansetag" | "kaiser" | "aufruhr" | "bankrott"
  | "nachlass" | "seite" | "zahltag" | "diele" | "winterabend"
  | "vitte" | "keller" | "verschwoerung" | "stockholm" | "kajuete" | "kerker" | "pult" | "greis" | "flotte";

export type Weather = "schnee" | "regen" | "funken" | "nebel" | "staub";

export interface Picture {
  /** Wasserflächen: links, oben, rechts, unten */
  water?: [number, number, number, number][];
  /** Stärke der Wellen (1 = ruhiger Hafen) */
  waves?: number;
  /** Flammen: Mitte x/y, Radius x/y */
  fire?: [number, number, number, number][];
  /** flackernde Lichter: Mitte x/y, Radius, Stärke */
  light?: [number, number, number, number][];
  weather?: Weather[];
  /** Schaukeln des ganzen Bildes (Seegang) */
  sway?: number;
  lightning?: boolean;
}

export const PICTURES: Record<PictureId, Picture> = {
  hinterzimmer: { light: [[0.344, 0.45, 0.42, 0.3]], fire: [[0.342, 0.445, 0.012, 0.035]], weather: ["staub"] },
  haus: { fire: [[0.125, 0.6, 0.06, 0.09]], light: [[0.13, 0.62, 0.4, 0.3], [0.305, 0.2, 0.14, 0.2], [0.975, 0.42, 0.12, 0.2]], weather: ["staub"] },
  kontobuch: { fire: [[0.853, 0.33, 0.012, 0.045]], light: [[0.853, 0.36, 0.4, 0.28]], weather: ["staub"] },
  brief: { fire: [[0.135, 0.13, 0.016, 0.07]], light: [[0.135, 0.17, 0.5, 0.28]], weather: ["staub"] },
  wiege: { fire: [[0.8, 0.56, 0.08, 0.12]], light: [[0.8, 0.6, 0.45, 0.3], [0.02, 0.42, 0.12, 0.2], [0.53, 0.35, 0.1, 0.2]], weather: ["staub"] },
  gelage: { light: [[0.49, 0.1, 0.35, 0.22], [0.26, 0.42, 0.16, 0.22], [0.52, 0.4, 0.2, 0.22], [0.7, 0.4, 0.2, 0.22]], weather: ["staub"] },
  "hafen-luebeck": { water: [[0.66, 0.5, 1.1, 1.1]], weather: ["nebel"] },
  "hafen-wendisch": { water: [[0.34, 0.46, 1.1, 0.92]], waves: 0.6, weather: ["nebel"] },
  "hafen-danzig": { water: [[-0.1, 0.74, 1.1, 1.1]], waves: 0.7 },
  "hafen-elbe": { water: [[0.6, 0.55, 1.1, 1.1]], waves: 0.7 },
  "hafen-west": { water: [[-0.1, 0.6, 0.56, 1.1]], light: [[0.9, 0.36, 0.14, 0.25]], weather: ["nebel"] },
  "hafen-london": { water: [[-0.1, 0.5, 0.74, 0.95]], waves: 0.7, weather: ["nebel"] },
  "hafen-nord": { water: [[0.62, 0.55, 1.1, 1.1]], weather: ["nebel"] },
  "hafen-stockholm": { water: [[0.08, 0.62, 0.97, 1.1]], waves: 0.7 },
  "hafen-ost": { water: [[0.42, 0.72, 0.85, 1.1]], waves: 0.6, weather: ["schnee"] },
  "hafen-ostsee": { water: [[-0.1, 0.64, 1.1, 1.1]], waves: 1.2 },
  "hafen-schonen": { water: [[0.1, 0.38, 0.5, 0.5]], waves: 0.6, weather: ["nebel"] },
  ausfahrt: { water: [[-0.1, 0.68, 1.1, 1.1]], waves: 1.2, sway: 0.35, weather: ["nebel"] },
  werft: { water: [[0.64, 0.6, 1.1, 0.78]], waves: 0.6, weather: ["staub"] },
  sturm: { water: [[-0.1, 0.5, 1.1, 1.1]], waves: 2.6, sway: 1, weather: ["regen"], lightning: true },
  sturmflut: { water: [[-0.1, 0.45, 0.7, 1.1]], waves: 2.2, sway: 0.25, light: [[0.875, 0.37, 0.12, 0.35]], weather: ["regen"], lightning: true },
  seeraeuber: { water: [[-0.1, 0.72, 1.1, 1.1]], waves: 1.4, sway: 0.5, light: [[0.57, 0.54, 0.12, 0.45]], weather: ["nebel"] },
  eis: { weather: ["schnee"] },
  hochzeit: { light: [[0.5, 0.55, 0.3, 0.16]], weather: ["staub"] },
  trauer: { light: [[0.49, 0.58, 0.14, 0.35], [0.74, 0.58, 0.16, 0.35]], weather: ["nebel", "staub"] },
  pest: { fire: [[0.395, 0.7, 0.03, 0.05]], light: [[0.395, 0.72, 0.14, 0.4]], weather: ["nebel"] },
  brand: { fire: [[0.58, 0.32, 0.17, 0.2], [0.77, 0.3, 0.12, 0.2], [0.93, 0.32, 0.1, 0.18]], light: [[0.72, 0.35, 0.6, 0.35]], water: [[0.3, 0.64, 1.1, 1.1]], weather: ["funken"] },
  gericht: { weather: ["staub"] },
  rat: { light: [[0.26, 0.28, 0.12, 0.25], [0.62, 0.14, 0.16, 0.25], [0.73, 0.37, 0.12, 0.25], [0.95, 0.37, 0.12, 0.25]], weather: ["staub"] },
  hansetag: { weather: ["staub"] },
  kaiser: { weather: ["staub"] },
  aufruhr: { light: [[0.365, 0.88, 0.12, 0.4], [0.56, 0.88, 0.12, 0.4], [0.76, 0.87, 0.16, 0.4], [0.08, 0.68, 0.2, 0.3]], weather: ["nebel"] },
  bankrott: { weather: ["staub"] },
  nachlass: { fire: [[0.091, 0.34, 0.01, 0.045]], light: [[0.091, 0.38, 0.42, 0.3]], weather: ["staub"] },
  seite: { fire: [[0.766, 0.05, 0.014, 0.07]], light: [[0.766, 0.12, 0.6, 0.3]], weather: ["staub"] },
  zahltag: { light: [[0.345, 0.48, 0.16, 0.22], [0.49, 0.48, 0.16, 0.22]], weather: ["staub"] },
  diele: { fire: [[0.085, 0.61, 0.05, 0.09]], light: [[0.09, 0.62, 0.42, 0.3]], water: [[0.79, 0.52, 0.89, 0.63]], waves: 0.5, weather: ["staub"] },
  winterabend: { fire: [[0.323, 0.465, 0.009, 0.035]], light: [[0.323, 0.5, 0.3, 0.26]], weather: ["staub"] },
  vitte: { fire: [[0.068, 0.085, 0.014, 0.035], [0.232, 0.17, 0.01, 0.03], [0.345, 0.23, 0.007, 0.02]], light: [[0.07, 0.1, 0.2, 0.3], [0.24, 0.2, 0.18, 0.25]], water: [[0.55, 0.32, 1.1, 0.46]], waves: 0.6, weather: ["nebel", "funken"] },
  keller: { fire: [[0.55, 0.585, 0.007, 0.045]], light: [[0.55, 0.62, 0.42, 0.3]], weather: ["staub"] },
  verschwoerung: { fire: [[0.495, 0.57, 0.007, 0.03]], light: [[0.495, 0.6, 0.42, 0.34]], weather: ["staub"] },
  stockholm: { water: [[-0.1, 0.5, 1.1, 1.1]], waves: 0.5, light: [[0.25, 0.38, 0.1, 0.35]], weather: ["schnee"] },
  pult: { weather: ["staub"] },
  kajuete: { fire: [[0.471, 0.235, 0.01, 0.03]], light: [[0.471, 0.26, 0.5, 0.32]], sway: 0.35, weather: ["staub"] },
  greis: { fire: [[0.485, 0.57, 0.06, 0.1]], light: [[0.485, 0.62, 0.5, 0.35]], weather: ["staub"] },
  flotte: { water: [[-0.1, 0.68, 1.1, 1.1]], waves: 1 },
  kerker: { light: [[0.945, 0.31, 0.14, 0.3], [0.94, 0.85, 0.12, 0.2]], weather: ["staub"] },
};

export function pictureUrl(id: PictureId): string {
  return FILES[`../assets/bilder/${id}.webp`] ?? FILES["../assets/bilder/hafen-luebeck.webp"];
}

const CITY_PICTURES: Record<CityId, PictureId> = {
  luebeck: "hafen-luebeck",
  wismar: "hafen-wendisch",
  rostock: "hafen-wendisch",
  stralsund: "hafen-wendisch",
  danzig: "hafen-danzig",
  riga: "hafen-ostsee",
  reval: "hafen-ostsee",
  visby: "hafen-ostsee",
  nowgorod: "hafen-ost",
  stockholm: "hafen-stockholm",
  skanoer: "hafen-schonen",
  bergen: "hafen-nord",
  hamburg: "hafen-elbe",
  bremen: "hafen-elbe",
  bruegge: "hafen-west",
  london: "hafen-london",
};

/** Hafenbild einer Stadt; bei Eis das Winterbild (Nowgorod ist ohnehin verschneit gemalt) */
export function cityPicture(city: CityId, frozen = false): PictureId {
  return frozen && city !== "nowgorod" ? "eis" : CITY_PICTURES[city];
}
