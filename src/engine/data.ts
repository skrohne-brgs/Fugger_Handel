// Stammdaten der Spielwelt: Waren, Städte, Schiffstypen, Seewege.
// Alle Werte sind Spielwerte, angelehnt an den Hansehandel um 1370 – keine historische Statistik.

export type GoodId =
  | "getreide"
  | "hering"
  | "stockfisch"
  | "salz"
  | "bier"
  | "tuch"
  | "wolle"
  | "wein"
  | "pelze"
  | "wachs"
  | "holz"
  | "eisen";

export interface Good {
  id: GoodId;
  name: string;
  /** Grundpreis in Mark je Last */
  base: number;
  /** Referenzvorrat (Last) einer kleinen Stadt; größere Städte haben mehr */
  ref: number;
  /** Monate (1–12), in denen die Nachfrage überall steigt (z. B. Fastenzeit) */
  demandMonths?: number[];
  /** Monate, in denen Erzeuger besonders viel anbieten (z. B. Ernte) */
  harvestMonths?: number[];
  note: string;
}

export const GOODS: Good[] = [
  { id: "getreide", name: "Getreide", base: 16, ref: 50, harvestMonths: [8, 9, 10, 11], note: "Roggen und Weizen aus Preußen und Livland – das Brot des Nordens." },
  { id: "hering", name: "Hering", base: 28, ref: 40, demandMonths: [2, 3], note: "Der Schonenhering, gesalzen in Tonnen – Fastenspeise der Christenheit." },
  { id: "stockfisch", name: "Stockfisch", base: 34, ref: 30, demandMonths: [2, 3], note: "Luftgetrockneter Dorsch aus Norwegen, hart wie Holz und lange haltbar." },
  { id: "salz", name: "Salz", base: 20, ref: 45, note: "Lüneburger Salz, über die Stecknitz nach Lübeck gebracht. Ohne Salz kein Hering." },
  { id: "bier", name: "Bier", base: 24, ref: 35, note: "Hopfenbier aus Hamburg und Wismar – begehrt in Skandinavien." },
  { id: "tuch", name: "Tuch", base: 110, ref: 14, note: "Feines flandrisches und englisches Wolltuch." },
  { id: "wolle", name: "Wolle", base: 48, ref: 20, note: "Englische Wolle, der Rohstoff der flandrischen Weber." },
  { id: "wein", name: "Wein", base: 80, ref: 14, note: "Rheinwein und französischer Wein über Brügge." },
  { id: "pelze", name: "Pelze", base: 180, ref: 8, note: "Zobel, Hermelin und Grauwerk aus den Wäldern Russlands." },
  { id: "wachs", name: "Wachs", base: 130, ref: 8, note: "Bienenwachs für die Kerzen der Kirchen Europas." },
  { id: "holz", name: "Holz & Teer", base: 10, ref: 60, note: "Bauholz, Pech und Teer aus den Wäldern des Ostens." },
  { id: "eisen", name: "Eisen & Kupfer", base: 55, ref: 18, note: "Osemund-Eisen und Kupfer aus den Bergwerken Schwedens." },
];

export const GOOD_BY_ID: Record<GoodId, Good> = Object.fromEntries(GOODS.map((g) => [g.id, g])) as Record<GoodId, Good>;

export type CityId =
  | "luebeck"
  | "wismar"
  | "rostock"
  | "stralsund"
  | "danzig"
  | "riga"
  | "reval"
  | "nowgorod"
  | "visby"
  | "stockholm"
  | "skanoer"
  | "bergen"
  | "hamburg"
  | "bremen"
  | "bruegge"
  | "london";

/** Stärke 1–3 */
export type Strength = 1 | 2 | 3;

export interface City {
  id: CityId;
  name: string;
  lon: number;
  lat: number;
  /** 1 = Kleinstadt, 3 = große Handelsmetropole */
  size: 1 | 2 | 3;
  produces: Partial<Record<GoodId, Strength>>;
  consumes: Partial<Record<GoodId, Strength>>;
  /** Waren, die nur in bestimmten Monaten erzeugt werden */
  productionMonths?: Partial<Record<GoodId, number[]>>;
  /** Monate, in denen der Hafen zugefroren ist */
  iceMonths?: number[];
  shipyard?: boolean;
  /** Hansestadt, Kontor oder fremder Hafen */
  status: "hansestadt" | "kontor" | "fremd";
  description: string;
}

export const CITIES: City[] = [
  {
    id: "luebeck", name: "Lübeck", lon: 10.69, lat: 53.87, size: 3, status: "hansestadt", shipyard: true,
    produces: { salz: 3, bier: 1 },
    consumes: { pelze: 1, wachs: 1, hering: 1, getreide: 1, tuch: 1, wein: 1 },
    description: "Die Königin der Hanse. Hier tagt der Hansetag, hier steht das Kontor deiner Familie. Über die Stecknitz kommt das Lüneburger Salz.",
  },
  {
    id: "wismar", name: "Wismar", lon: 11.47, lat: 53.89, size: 1, status: "hansestadt",
    produces: { bier: 3 }, consumes: { getreide: 2, holz: 1 },
    description: "Kleine, fleißige Stadt der Brauer. Wismarer Bier wird bis nach Schweden verschifft.",
  },
  {
    id: "rostock", name: "Rostock", lon: 12.1, lat: 54.09, size: 2, status: "hansestadt",
    produces: { bier: 2, getreide: 1 }, consumes: { salz: 1, tuch: 1, eisen: 1 },
    description: "Wendische Hansestadt an der Warnow, reich durch Bier und Korn aus Mecklenburg.",
  },
  {
    id: "stralsund", name: "Stralsund", lon: 13.09, lat: 54.31, size: 2, status: "hansestadt", shipyard: true,
    produces: { getreide: 2, hering: 1 }, consumes: { salz: 1, tuch: 1, eisen: 1, wein: 1 },
    description: "Am Strelasund gelegen. Hier verhandeln die Städte mit den Gesandten des Dänenkönigs über den Frieden.",
  },
  {
    id: "danzig", name: "Danzig", lon: 18.65, lat: 54.35, size: 3, status: "hansestadt", shipyard: true, iceMonths: [1, 2],
    produces: { getreide: 3, holz: 3 }, consumes: { salz: 2, tuch: 2, hering: 1, wein: 1 },
    description: "Das Tor zu Preußen und Polen. Auf der Weichsel kommen Korn und Holz in gewaltigen Mengen.",
  },
  {
    id: "riga", name: "Riga", lon: 24.11, lat: 56.95, size: 2, status: "hansestadt", iceMonths: [12, 1, 2, 3],
    produces: { wachs: 2, holz: 2, getreide: 1 }, consumes: { salz: 3, hering: 2, tuch: 1 },
    description: "Livländische Hansestadt an der Düna. Wachs und Holz aus dem Hinterland, Salz und Hering sind stets gefragt.",
  },
  {
    id: "reval", name: "Reval", lon: 24.75, lat: 59.44, size: 2, status: "hansestadt", iceMonths: [12, 1, 2, 3],
    produces: { pelze: 1, wachs: 1, getreide: 1 }, consumes: { salz: 3, hering: 2, tuch: 2, wein: 1 },
    description: "Letzte Station vor der Fahrt nach Nowgorod. Die Kaufleute warten hier auf das Brechen des Eises.",
  },
  {
    id: "nowgorod", name: "Nowgorod", lon: 31.27, lat: 58.52, size: 2, status: "kontor", iceMonths: [11, 12, 1, 2, 3, 4],
    produces: { pelze: 3, wachs: 3 }, consumes: { tuch: 3, salz: 2, hering: 1, wein: 1 },
    description: "Der Peterhof, Kontor der Hanse im fernen Russland. Über Newa und Wolchow mühsam zu erreichen – doch Pelze und Wachs bringen ein Vermögen.",
  },
  {
    id: "visby", name: "Visby", lon: 18.29, lat: 57.64, size: 1, status: "hansestadt",
    produces: { wolle: 1 }, consumes: { getreide: 1, bier: 1, salz: 1 },
    description: "Die alte Stadt der Gotlandfahrer. Seit der Däne sie 1361 brandschatzte, ist ihr Glanz verblasst.",
  },
  {
    id: "stockholm", name: "Stockholm", lon: 18.07, lat: 59.33, size: 2, status: "fremd", iceMonths: [12, 1, 2, 3],
    produces: { eisen: 3, holz: 1 }, consumes: { getreide: 2, salz: 2, bier: 2, tuch: 1 },
    description: "Schwedische Stadt mit vielen deutschen Kaufleuten. Eisen und Kupfer aus Bergslagen.",
  },
  {
    id: "skanoer", name: "Skanör", lon: 12.84, lat: 55.42, size: 1, status: "fremd",
    produces: { hering: 3 }, productionMonths: { hering: [8, 9, 10] }, consumes: { salz: 3, bier: 1, getreide: 1 },
    description: "Auf der Schonischen Messe von August bis Oktober werden Heringe in unvorstellbaren Mengen gefangen und gesalzen.",
  },
  {
    id: "bergen", name: "Bergen", lon: 5.32, lat: 60.39, size: 2, status: "kontor",
    produces: { stockfisch: 3 }, consumes: { getreide: 3, bier: 2, tuch: 1, salz: 1, wein: 1 },
    description: "Die Deutsche Brücke, Kontor der Hanse in Norwegen. Stockfisch gegen Korn – so lautet das Geschäft.",
  },
  {
    id: "hamburg", name: "Hamburg", lon: 9.99, lat: 53.55, size: 3, status: "hansestadt", shipyard: true,
    produces: { bier: 3 }, consumes: { eisen: 1, getreide: 1, hering: 1, wachs: 1, holz: 1 },
    description: "Lübecks Schwester an der Elbe, das Tor zur Nordsee. Hunderte Brauhäuser.",
  },
  {
    id: "bremen", name: "Bremen", lon: 8.8, lat: 53.08, size: 2, status: "hansestadt",
    produces: { bier: 2, wein: 1 }, consumes: { hering: 1, getreide: 1, holz: 1, salz: 1 },
    description: "Stolze Stadt an der Weser, mit Wein vom Rhein und eigenem Bier.",
  },
  {
    id: "bruegge", name: "Brügge", lon: 3.22, lat: 51.21, size: 3, status: "kontor",
    produces: { tuch: 3, wein: 2 }, consumes: { pelze: 3, wachs: 2, wolle: 3, getreide: 1, eisen: 1, hering: 1 },
    description: "Der Markt der Welt. Hier treffen Hansekaufleute auf Italiener, Spanier und Engländer. Flandrisches Tuch ist das Feinste.",
  },
  {
    id: "london", name: "London", lon: -0.09, lat: 51.51, size: 3, status: "kontor",
    produces: { wolle: 3, tuch: 1 }, consumes: { pelze: 1, wachs: 1, holz: 2, eisen: 1, stockfisch: 1, getreide: 1 },
    description: "Der Stalhof an der Themse, Kontor der Hanse in England. Englische Wolle ist in Flandern begehrt.",
  },
];

export const CITY_BY_ID: Record<CityId, City> = Object.fromEntries(CITIES.map((c) => [c.id, c])) as Record<CityId, City>;

export type ShipTypeId = "kogge" | "schnigge";

export interface ShipType {
  id: ShipTypeId;
  name: string;
  capacity: number;
  /** Seemeilen pro Tag */
  speed: number;
  price: number;
  /** Heuer und Verpflegung je Woche */
  wages: number;
  description: string;
}

export const SHIP_TYPES: Record<ShipTypeId, ShipType> = {
  kogge: {
    id: "kogge", name: "Kogge", capacity: 40, speed: 70, price: 1600, wages: 25,
    description: "Bauchiges Frachtschiff mit einem Mast und Kastell. Viel Laderaum, aber behäbig.",
  },
  schnigge: {
    id: "schnigge", name: "Schnigge", capacity: 18, speed: 95, price: 850, wages: 12,
    description: "Schlankes, schnelles Schiff. Wenig Laderaum, aber flink zwischen den Häfen.",
  },
};

/** Wegpunkte für die Seewege (damit Schiffe nicht über Land fahren). */
export const WAYPOINTS: Record<string, [number, number]> = {
  luebecker_bucht: [10.95, 54.15],
  fehmarnbelt: [11.2, 54.55],
  darsser: [12.4, 54.55],
  arkona: [13.6, 54.8],
  grosser_belt: [10.95, 55.55],
  oeresund: [12.75, 55.65],
  oeresund_n: [12.5, 56.1],
  kattegat: [11.5, 56.9],
  skagen: [10.6, 58.05],
  lindesnes: [7.0, 57.75],
  westnorwegen: [4.6, 59.4],
  bergen_see: [4.9, 60.3],
  nordsee: [4.5, 56.8],
  hanstholm: [8.3, 57.4],
  jutland_w: [7.6, 56.2],
  helgoland: [7.9, 54.2],
  elbe: [8.6, 53.95],
  weser: [8.3, 53.7],
  texel: [4.6, 53.2],
  hoofden: [2.4, 51.6],
  themse: [1.4, 51.5],
  bornholm: [14.9, 55.0],
  hela: [18.8, 54.7],
  oland_s: [16.5, 56.0],
  gotland_s: [18.2, 56.6],
  gotland_w: [17.7, 57.3],
  gotland_n: [19.0, 58.0],
  kurland_w: [20.6, 57.5],
  irbe: [22.2, 57.85],
  rigagolf: [23.3, 57.6],
  landsort: [18.3, 58.6],
  stockholm_sk: [18.9, 59.15],
  dagoe: [21.6, 59.1],
  finn: [23.3, 59.65],
  finn_o: [26.5, 59.85],
  kotlin: [29.6, 60.0],
  newa: [31.0, 59.95],
  wolchow: [32.1, 60.05],
};

/** Seewege: [von, nach, Zuschlagsfaktor (Flussfahrt ist langsamer)] */
export const LANES: [string, string, number?][] = [
  ["luebeck", "luebecker_bucht"],
  ["wismar", "luebecker_bucht"],
  ["wismar", "fehmarnbelt"],
  ["luebecker_bucht", "fehmarnbelt"],
  ["fehmarnbelt", "darsser"],
  ["fehmarnbelt", "grosser_belt"],
  ["rostock", "darsser"],
  ["stralsund", "darsser"],
  ["stralsund", "arkona"],
  ["darsser", "arkona"],
  ["darsser", "skanoer"],
  ["arkona", "skanoer"],
  ["arkona", "bornholm"],
  ["skanoer", "bornholm"],
  ["skanoer", "oeresund"],
  ["oeresund", "oeresund_n"],
  ["oeresund_n", "kattegat"],
  ["grosser_belt", "kattegat"],
  ["kattegat", "skagen"],
  ["skagen", "lindesnes"],
  ["skagen", "hanstholm"],
  ["lindesnes", "westnorwegen"],
  ["lindesnes", "nordsee"],
  ["westnorwegen", "bergen_see"],
  ["bergen_see", "bergen"],
  ["nordsee", "westnorwegen"],
  ["nordsee", "jutland_w"],
  ["nordsee", "texel"],
  ["hanstholm", "jutland_w"],
  ["jutland_w", "helgoland"],
  ["helgoland", "elbe"],
  ["elbe", "hamburg", 1.4],
  ["helgoland", "weser"],
  ["weser", "bremen", 1.4],
  ["helgoland", "texel"],
  ["texel", "hoofden"],
  ["hoofden", "bruegge"],
  ["hoofden", "themse"],
  ["themse", "london", 1.3],
  ["bornholm", "hela"],
  ["bornholm", "oland_s"],
  ["hela", "danzig"],
  ["hela", "gotland_s"],
  ["oland_s", "gotland_w"],
  ["oland_s", "gotland_s"],
  ["gotland_s", "gotland_w"],
  ["gotland_s", "kurland_w"],
  ["gotland_w", "visby"],
  ["visby", "gotland_n"],
  ["gotland_w", "landsort"],
  ["gotland_n", "landsort"],
  ["gotland_n", "kurland_w"],
  ["gotland_n", "dagoe"],
  ["landsort", "stockholm_sk"],
  ["stockholm_sk", "stockholm"],
  ["stockholm_sk", "dagoe"],
  ["kurland_w", "irbe"],
  ["kurland_w", "dagoe"],
  ["irbe", "rigagolf"],
  ["rigagolf", "riga"],
  ["dagoe", "finn"],
  ["finn", "reval"],
  ["reval", "finn_o"],
  ["finn", "finn_o"],
  ["finn_o", "kotlin"],
  ["kotlin", "newa", 2.5],
  ["newa", "wolchow", 2],
  ["wolchow", "nowgorod", 2.5],
];
