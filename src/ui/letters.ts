// Briefe und Gespräche der Kampagne: Porträt, Wortlaut und Antworten.
import { formatDate } from "../engine/calendar";
import { letterChoices, letterDef } from "../engine/campaign/campaign";
import { PERSONS } from "../engine/campaign/personen";
import type { LetterRecord, PersonId } from "../engine/campaign/types";
import type { GameState } from "../engine/state";
import type { PictureId } from "./pictures";
import { escapeHtml, mark } from "./util";

const FACES = import.meta.glob<string>("../assets/personen/*.webp", { eager: true, query: "?url", import: "default" });

export function portraitUrl(id: PersonId): string {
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
};

export function letterPicture(id: string): PictureId {
  return SCENERY[id] ?? "brief";
}

export function letterHtml(s: GameState, record: LetterRecord, reread = false): string {
  const def = letterDef(s, record.id);
  if (!def) return "";
  const who = PERSONS[def.from];
  const written = def.place !== undefined;
  const choices = letterChoices(s, record.id);
  const waiting = choices.length > 0 && !record.choice;
  const paragraphs = record.text.map((t) => `<p>${escapeHtml(t)}</p>`).join("");
  const answers = waiting
    ? `<div class="choices">${choices.map((c) => {
      const poor = (c.cost ?? 0) > s.player.money;
      return `<button data-action="answer" data-letter="${record.id}" data-choice="${c.id}" ${poor ? "disabled" : ""}><span>${escapeHtml(c.label)}</span>${c.cost ? `<small>${poor ? "zu wenig Silber: " : ""}${mark(c.cost)}</small>` : ""}</button>`;
    }).join("")}</div>`
    : `${record.outcome ? `<div class="outcome">${choices.find((c) => c.id === record.choice) ? `<b>${escapeHtml(choices.find((c) => c.id === record.choice)!.label)}</b>` : ""}<p>${escapeHtml(record.outcome)}</p></div>` : ""}
      <div class="actions"><button class="primary" data-action="${reread ? "close" : "letter-close"}" data-letter="${record.id}" autofocus>${reread ? "Zurücklegen" : "Weiter"}</button></div>`;
  return `<div class="message ${written ? "written" : "spoken"}">
    <figure><img src="${portraitUrl(def.from)}" alt="" /><figcaption><b>${who.name}</b><small>${who.role}</small></figcaption></figure>
    <div class="message-text">
      <h2>${escapeHtml(def.title)}</h2>
      <p class="letter-place">${escapeHtml(def.place ?? formatDate(record.day))}</p>
      ${paragraphs}
      ${def.sign ? `<p class="letter-sign">${escapeHtml(def.sign(s))}</p>` : ""}
      ${answers}
    </div>
  </div>`;
}
