// Bausteine der Kampagne. Ein Kapitel ist reiner Inhalt: Briefe, Ziele und Wendepunkte.
import type { GameState } from "../state";

export type PersonId = "bertram" | "alheyd" | "tymme" | "stenvort" | "grevenrade" | "geseke" | "arnd";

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

export interface Goal {
  id: string;
  title: string;
  main?: boolean;
  text: (s: GameState) => string;
  visible?: (s: GameState) => boolean;
  progress?: (s: GameState) => { value: number; target: number; unit?: string };
  done: (s: GameState) => boolean;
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
  deadline: number;
  creditors: Record<string, { name: string; note: string }>;
  letters: Record<string, Letter>;
  goals: Goal[];
  beats: Beat[];
  onWin: (s: GameState) => void;
  onFail: (s: GameState) => void;
  /** Rückblick nach dem Kapitel: Was hat dein Handeln bewirkt? */
  review: (s: GameState) => string[];
}
