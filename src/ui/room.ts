// Räume: Statt der Karte zeigt das große Feld das Gemälde des Ortes, an dem du dich aufhältst.
import { CITY_BY_ID, type CityId } from "../engine/data";
import { isFrozen } from "../engine/game";
import type { GameState } from "../engine/state";
import { cityPicture, type PictureId } from "./pictures";
import type { Track } from "./music";
import type { Ambience } from "./sound";

export interface Room {
  picture: PictureId;
  title: string;
  line: string;
  ambience: Ambience;
  /** eigenes Stück des Raums; ohne Angabe läuft die Musik der Karte weiter */
  music?: Track;
}

/** wechselt wöchentlich, bleibt aber innerhalb der Woche gleich */
function weekly(s: GameState, lines: string[]): string {
  return lines[Math.floor(s.day / 7) % lines.length];
}

export function houseRoom(s: GameState): Room {
  const p = s.player;
  const infant = p.children.find((c) => s.day - c.birthDay < 2 * 365);
  const lines = infant
    ? [`${infant.name} schläft in der Wiege, das Feuer knistert leise.`, `Am Kamin steht die Wiege. ${infant.name} greift nach dem kleinen Holzschiff.`]
    : p.candidacy
      ? ["Boten kommen und gehen. Noch ist die Wahl nicht entschieden.", "Du gehst am Kamin auf und ab und zählst im Kopf die Stimmen."]
      : p.spouse
        ? [`${p.spouse.name} hat Brot und Äpfel auftragen lassen. Einen Abend lang ruhen die Geschäfte.`, `Am langen Tisch erzählt ${p.spouse.name}, was man in der Stadt so redet.`, "Das Feuer brennt, die Zinnkrüge glänzen. Es ist gut, ein Haus zu haben."]
        : ["Der Tisch ist für viele gemacht. Noch sitzt du allein daran.", "Die alte Wiege des Oheims steht leer neben dem Kamin.", "Vom Wandteppich blickt das Wappen des Hauses auf dich herab."];
  return { picture: infant ? "wiege" : "haus", title: `Haus ${p.familyName} in der Mengstraße`, line: weekly(s, lines), ambience: "feuer", music: infant ? "wiegenlied" : "haus" };
}

export function questRoom(s: GameState): Room {
  const lines = s.campaign?.facts.includes("seite-weg")
    ? ["Der gezackte Rand im Buch ist geblieben. Die halbe Seite liegt nun in Danzig.", "Vierzig Last Roggen. Du kennst die Zeile inzwischen auswendig."]
    : s.campaign?.facts.includes("seite-gefunden")
    ? ["Du legst die halbe Seite an den gezackten Rand im Buch. Sie passt. Der Rest fehlt.", "Vierzig Last Roggen. Du liest die Zeile noch einmal."]
    : ["Das Buch liegt aufgeschlagen beim Herbst 1368. Wo die Seite war, ist nur noch ein Rand.", "Bertrams Mantel hängt noch über dem Stuhl. Niemand hat ihn weggeräumt."];
  return { picture: "nachlass", title: "Bertrams Schreibtisch", line: weekly(s, lines), ambience: "regen", music: "kontobuch" };
}

export function ledgerRoom(s: GameState): Room {
  const lines = s.player.money < 0
    ? ["Die Truhe ist leer. Die roten Zahlen im Buch wollen nicht weniger werden."]
    : s.loans.length
      ? ["Unter dem Siegelwachs liegt der Schuldschein. Er mahnt dich jeden Abend.", "Die Waage schwankt – so wie dein Schuldbuch."]
      : ["Soll links, Haben rechts – so hat es der Oheim gehalten.", "Die Feder kratzt, die Münzen klirren leise in der Waagschale.", "Eine Kerze lang hast du Zeit, dann wird das Buch geschlossen."];
  return { picture: "kontobuch", title: "Die Schreibkammer", line: weekly(s, lines), ambience: "feuer", music: "kontobuch" };
}

export function backRoom(s: GameState): Room {
  const lines = s.trials.length
    ? ["„Man redet über dich“, sagt der Wirt und wischt den Tisch, der schon sauber ist.", "Einer der Schöffen, heißt es, trinke gern Rheinwein. Und zahle ungern."]
    : ["Eine Kerze, zwei Krüge und ein versiegelter Brief. Hier fragt niemand nach deinem Namen.", "Der Stuhl gegenüber ist noch warm. Man hat dich erwartet.", "Durch das kleine Fenster siehst du die Masten im Mondlicht. Hier drinnen sieht dich keiner.", "„Setz dich“, murmelt eine Stimme. „Und sprich leise.“"];
  return { picture: "hinterzimmer", title: "Im Hinterzimmer der Schenke", line: weekly(s, lines), ambience: "saal", music: "hinterzimmer" };
}

export function cityRoom(s: GameState, city: CityId): Room {
  const c = CITY_BY_ID[city];
  const frozen = isFrozen(city, s.day);
  return {
    picture: cityPicture(city, frozen),
    title: c.name,
    line: frozen ? "Das Eis hält den Hafen fest. Kein Segel weit und breit." : c.description,
    ambience: frozen ? "wind" : "hafen",
  };
}
