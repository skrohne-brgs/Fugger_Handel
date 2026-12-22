// Hauptmenü und Beginn eines neuen Spiels.
import { formatDate } from "../engine/calendar";
import { hasNextChapter } from "../engine/campaign/start";
import type { GameState } from "../engine/state";
import { chapterLabel } from "./quests";
import { testamentHtml } from "./story";
import { escapeHtml } from "./util";

export type Mode = "kampagne" | "frei";

function describe(s: GameState): string {
  const where = s.campaign
    ? s.campaign.status === "geschafft" ? `${chapterLabel(s)}, abgeschlossen. ${hasNextChapter(s) ? "Das nächste Kapitel wartet." : "Die Kampagne ist zu Ende."}` : chapterLabel(s)
    : `${s.player.firstName}, ${s.player.generation}. Generation`;
  return `Haus ${escapeHtml(s.player.familyName)}, ${formatDate(s.day)}<br />${escapeHtml(where)}`;
}

export function menuHtml(saves: Record<Mode, GameState | undefined>): string {
  const card = (mode: Mode, title: string, text: string) => {
    const save = saves[mode];
    return `<section class="menu-card"><h2>${title}</h2><p>${text}</p>
      ${save ? `<p class="menu-save">${describe(save)}</p>` : ""}
      <div class="menu-buttons">${save ? `<button class="primary" data-action="continue" data-mode="${mode}">Fortsetzen</button>` : ""}
      <button class="${save ? "" : "primary"}" data-action="${save ? "newgame-ask" : "newgame"}" data-mode="${mode}">${save ? "Neu beginnen" : "Beginnen"}</button></div></section>`;
  };
  return `<div class="letter menu"><h1>Kogge &amp; Kontor</h1><p class="subtitle">Ein Kaufmannsleben zur Zeit der Hanse</p>
    <div class="menu-cards">
      ${card("kampagne", "Kampagne", "Wer hat den Oheim ruiniert? Eine Geschichte in sechs Kapiteln von 1370 bis 1402, mit Aufträgen, Fristen und Entscheidungen, die nachwirken.")}
      ${card("frei", "Freies Spiel", "Ein Kontor, eine Kogge und alle Zeit der Welt. Steig auf, wie du willst, bis an die Spitze des Hansetags.")}
    </div>
    <div class="actions"><button data-action="sound">Ton</button><button data-action="help">Hilfe</button></div></div>`;
}

export function introHtml(mode: Mode): string {
  const body = mode === "frei"
    ? `<div class="letter-body" id="letter-body">${testamentHtml("Holste", "m")}</div>`
    : `<div class="letter-body"><p>Dein Oheim Bertram ist tot. Er hinterlässt dir ein Kontor in Lübeck, eine alte Kogge und mehr Schulden, als er dir je gesagt hat. In seinem Kontobuch fehlt eine Seite.</p>
       <p>Bis Martini 1371 hast du Zeit, das Haus zu retten. Wen du dabei bezahlst, vertröstest oder vor die Tür setzt, daran wird man sich erinnern.</p></div>`;
  return `<div class="letter"><h1>${mode === "frei" ? "Kogge &amp; Kontor" : "Das Erbe"}</h1>
    <p class="subtitle">${mode === "frei" ? "Freies Spiel" : "Erstes Kapitel der Kampagne"}</p>
    ${body}
    <form class="intro-form" data-form="intro" data-mode="${mode}">
      <label>Vorname <input name="first" value="Jakob" maxlength="24" autofocus required /></label>
      <label>Familienname <input name="family" value="Holste" maxlength="24" required /></label>
      <fieldset class="gender"><legend>Erbe oder Erbin</legend>
        <label><input type="radio" name="gender" value="m" checked /> Kaufmann</label>
        <label><input type="radio" name="gender" value="f" /> Kauffrau</label>
      </fieldset>
      <button type="button" data-action="menu">Zurück</button>
      <button class="primary" type="submit">Das Erbe antreten</button>
    </form></div>`;
}
