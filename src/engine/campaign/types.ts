// Bausteine der Kampagne. Ein Kapitel ist reiner Inhalt: Briefe, Ziele und Wendepunkte.
import type { CityId, GoodId } from "../data";
import type { SceneId } from "../scenes";
import type { GameState } from "../state";

export type PersonId =
  | "bertram" | "alheyd" | "tymme" | "stenvort" | "grevenrade" | "geseke" | "arnd"
  | "morkerke" | "ratsherr" | "klaus" | "paternoster" | "magister" | "kapitaen" | "taleke";

export interface CampaignDebt {
  id: string;
  /** offener Betrag */
  amount: number;
}

export interface LetterRecord {
  id: string;
  day: number;
  /** Wortlaut zum Zeitpunkt der Zustellung, damit alte Briefe alte Zahlen nennen */
  text: string[];
  /** getroffene Entscheidung */
  choice?: string;
  /** was daraufhin geschah */
  outcome?: string;
  /** gelesen und weggelegt */
  closed?: boolean;
}

export type CampaignStatus = "laufend" | "geschafft" | "gescheitert";

/** Teil des Spielstands – nur Daten, alle Texte stehen in den Kapiteln */
export interface Campaign {
  chapter: number;
  status: CampaignStatus;
  startDay: number;
  debts: CampaignDebt[];
  /** bisher an die Gläubiger gezahlt */
  paid: number;
  letters: LetterRecord[];
  /** Folgen von Entscheidungen, auch für spätere Kapitel */
  facts: string[];
  /** erfüllte Ziele */
  goals: string[];
  /** Wendepunkte, die schon eingetreten sind */
  beats: string[];
  /** Zähler des laufenden Kapitels, z. B. verkaufte Waren */
  tally?: Record<string, number>;
  /** abgelieferte Mengen je Auftrag */
  delivered?: Record<string, number>;
}

export interface Choice {
  id: string;
  label: string;
  /** Preis in Mark; ohne genug Silber ist die Wahl gesperrt */
  cost?: number;
  effect?: (s: GameState) => void;
  /** was danach geschieht */
  outcome: (s: GameState) => string;
}

export interface Letter {
  from: PersonId;
  title: string;
  /** Ort und Tag über dem Brief; ohne Angabe ist es ein Gespräch */
  place?: string;
  body: (s: GameState) => string[];
  sign?: (s: GameState) => string;
  choices?: (s: GameState) => Choice[];
}

/** Ware, die an einem bestimmten Ort übergeben werden muss */
export interface Delivery {
  good: GoodId;
  qty: number;
  city: CityId;
  /** Vergütung je Last */
  pay: number;
  to: string;
}

export interface Goal {
  id: string;
  title: string;
  main?: boolean;
  text: (s: GameState) => string;
  visible?: (s: GameState) => boolean;
  progress?: (s: GameState) => { value: number; target: number; unit?: string };
  /** bei Lieferaufträgen ergibt sich das Ende aus der Menge */
  done?: (s: GameState) => boolean;
  delivery?: Delivery;
  reward?: { text: string; give: (s: GameState) => void };
}

export interface Beat {
  id: string;
  when: (s: GameState) => boolean;
  run: (s: GameState) => void;
  /** tritt sofort nach einer Handlung ein, nicht erst zum Wochenwechsel */
  instant?: boolean;
}

export interface Chapter {
  number: number;
  title: string;
  /** was im Hauptmenü und vor dem Kapitel steht */
  years: string;
  start: number;
  deadline: number;
  /** „bis …“ auf dem Merkzettel */
  until: string;
  /** richtet Welt und Haus für das Kapitel ein; Kapitel 1 beginnt in start.ts */
  begin?: (s: GameState) => void;
  /** läuft nach jedem Wochenwechsel */
  weekly?: (s: GameState) => void;
  /** kurzer Merksatz für den Zettel auf der Karte */
  tracker?: (s: GameState) => string;
  /** Beschriftung und Hinweis, wenn das Hauptziel erreicht ist */
  finish?: { label: string; note: string };
  /** Kurzfassung einer Niederlage */
  failText: (s: GameState) => string;
  creditors: Record<string, { name: string; note: string }>;
  letters: Record<string, Letter>;
  goals: Goal[];
  beats: Beat[];
  opening: SceneId;
  onWin: (s: GameState) => void;
  onFail: (s: GameState) => void;
  /** Rückblick nach dem Kapitel: Was hat dein Handeln bewirkt? */
  review: (s: GameState) => string[];
}
