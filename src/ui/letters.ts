// Briefe und Gespräche der Kampagne: Porträt, Wortlaut und Antworten.
import { formatDate } from "../engine/calendar";
import { letterChoices, letterDef } from "../engine/campaign/campaign";
import { personAt } from "../engine/campaign/personen";
import type { LetterRecord } from "../engine/campaign/types";
import type { GameState } from "../engine/state";
import type { PictureId } from "./pictures";
import { escapeHtml, mark } from "./util";

const FACES = import.meta.glob<string>("../assets/personen/*.webp", { eager: true, query: "?url", import: "default" });

/** Porträt nach Dateiname; gealterte Fassungen enden auf „-alt“ */
export function portraitUrl(id: string): string {
  return FACES[`../assets/personen/${id}.webp`] ?? "";
}

/** Welches Gemälde hinter dem Brief zu sehen ist */
const SCENERY: Record<string, PictureId> = {
  testament: "nachlass",
  glaeubiger: "nachlass",
  heuer: "kontobuch",
  besuch: "zahltag",
  freund: "brief",
  seilerin: "kontobuch",
  faden: "nachlass",
  stadtschreiber: "seite",
  tymme: "hafen-luebeck",
  diele: "diele",
  neujahr: "winterabend",
  schnee: "winterabend",
  gericht: "nachlass",
  kai: "hinterzimmer",
  loecher: "werft",
  erspartes: "kontobuch",
  mahnung: "kontobuch",
  quittung: "nachlass",
  // Kapitel 2
  "k2-strand": "kontobuch",
  "k2-wette": "zahltag",
  "k2-messe": "vitte",
  "k2-brand": "brand",
  "k2-winter": "winterabend",
  "k2-tonnen": "zahltag",
  "k2-geruecht": "kontobuch",
  "k2-letzte": "kontobuch",
  "k2-abend": "gelage",
  // Kapitel 3
  "k3-auftrag": "keller",
  "k3-tafel": "rat",
  "k3-magister": "winterabend",
  "k3-stenvort": "keller",
  "k3-klaus": "kontobuch",
  "k3-pelze": "kontobuch",
  "k3-fenster": "hafen-luebeck",
  "k3-wunsch": "kontobuch",
  // Kapitel 4
  "k4-pult": "pult",
  "k4-schrangen": "hafen-luebeck",
  "k4-ellerbrok": "rat",
  "k4-hinrik": "hinterzimmer",
  "k4-liste": "rat",
  "k4-plan": "verschwoerung",
  "k4-bote": "winterabend",
  "k4-hintertuer": "aufruhr",
  "k4-verhoer": "rat",
  "k4-abschied": "pult",
  // Kapitel 5
  "k5-buch": "pult",
  "k5-friede": "rat",
  "k5-angebot": "seeraeuber",
  "k5-tymme": "hafen-luebeck",
  "k5-verdacht": "zahltag",
  "k5-kajuete": "kajuete",
  "k5-kerker": "kerker",
  "k5-name": "seite",
  // Kapitel 6
  "k6-liste": "pult",
  "k6-hamburg": "hafen-elbe",
  "k6-stenvort": "winterabend",
  "k6-iven": "kerker",
  "k6-erbe": "winterabend",
  "k6-einladung": "greis",
  "k6-diele": "greis",
  "k6-vorabend": "pult",
};

export function letterPicture(id: string): PictureId {
  return SCENERY[id] ?? "brief";
}

export function letterHtml(s: GameState, record: LetterRecord, reread = false): string {
  const def = letterDef(s, record.id);
  if (!def) return "";
  const who = personAt(def.from, record.day);
  const written = def.place !== undefined;
  const choices = letterChoices(s, record.id);
  const waiting = choices.length > 0 && !record.choice;
  const paragraphs = record.text.map((t) => `<p>${escapeHtml(t)}</p>`).join("");
  const answers = waiting
    ? `<div class="choices">${choices.map((c) => {
      const poor = (c.cost ?? 0) > Math.max(0, s.player.money);
      return `<button data-action="answer" data-letter="${record.id}" data-choice="${c.id}" ${poor ? "disabled" : ""}><span>${escapeHtml(c.label)}</span>${c.cost ? `<small>${poor ? "zu wenig Silber: " : ""}${mark(c.cost)}</small>` : ""}</button>`;
    }).join("")}</div>`
    : `${record.outcome ? `<div class="outcome">${choices.find((c) => c.id === record.choice) ? `<b>${escapeHtml(choices.find((c) => c.id === record.choice)!.label)}</b>` : ""}<p>${escapeHtml(record.outcome)}</p></div>` : ""}
      <div class="actions"><button class="primary" data-action="${reread ? "close" : "letter-close"}" data-letter="${record.id}" autofocus>${reread ? "Zurücklegen" : "Weiter"}</button></div>`;
  return `<div class="message ${written ? "written" : "spoken"}">
    <figure><img src="${portraitUrl(who.portrait)}" alt="" /><figcaption><b>${who.name}</b><small>${who.role}</small></figcaption></figure>
    <div class="message-text">
      <h2>${escapeHtml(def.title)}</h2>
      <p class="letter-place">${escapeHtml(def.place ?? formatDate(record.day))}</p>
      ${paragraphs}
      ${def.sign ? `<p class="letter-sign">${escapeHtml(def.sign(s))}</p>` : ""}
      ${answers}
    </div>
  </div>`;
}
