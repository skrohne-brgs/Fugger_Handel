// Drehbuch: Welche Bilder, Kamerafahrten und Worte zu welchem Ereignis gehören.
import type { SceneId } from "../engine/scenes";
import type { PictureId } from "./pictures";
import type { Track } from "./music";
import type { Ambience } from "./sound";
import type { Camera } from "./stage";

type Vars = Record<string, string>;

export interface Shot {
  pic: PictureId;
  from: Camera;
  to: Camera;
  /** Erzähltext unter dem Bild */
  text: (v: Vars) => string;
}

export interface Scene {
  title: (v: Vars) => string;
  music: Track;
  ambience: Ambience;
  shots: Shot[];
}

const wide: Camera = [0.5, 0.5, 1.02];

export const SCENES: Record<SceneId, Scene> = {
  "k1-auftakt": {
    title: () => "Erstes Kapitel: Das Erbe",
    music: "ausfahrt", ambience: "regen",
    shots: [
      { pic: "hafen-luebeck", from: [0.6, 0.45, 1.4], to: [0.45, 0.5, 1.08], text: () => "Lübeck, im Frühjahr 1370. Der Krieg gegen den Dänenkönig ist gewonnen. Doch nicht jedes Haus hat ihn überstanden." },
      { pic: "trauer", from: [0.45, 0.55, 1.45], to: [0.55, 0.5, 1.12], text: (v) => `An einem Regentag wird der Kaufmann Bertram ${v.haus} begraben. Wenige sind gekommen. Einige von ihnen nur, weil er ihnen Geld schuldete.` },
      { pic: "nachlass", from: [0.45, 0.6, 1.7], to: wide, text: (v) => `In der Mengstraße brennt noch Licht. Eine fast leere Truhe, ein Buch, dem eine Seite fehlt: Das alles gehört nun ${v.name}.` },
    ],
  },
  "k1-seite": {
    title: () => "Vierzig Last Roggen",
    music: "hinterzimmer", ambience: "wind",
    shots: [
      { pic: "hafen-wendisch", from: [0.3, 0.45, 1.4], to: [0.55, 0.5, 1.1], text: () => "Stralsund. Hier haben die Städte ihren Frieden besiegelt. Und hier liegt, was Bertram niemandem sagen konnte." },
      { pic: "seite", from: [0.4, 0.55, 1.6], to: wide, text: () => "Eine halbe Seite, mitten durchgerissen. Es geht um Korn für den Feind, mitten im Krieg, auf seinem eigenen Schiff." },
    ],
  },
  "k1-gerettet": {
    title: () => "Schuldenfrei",
    music: "triumph", ambience: "saal",
    shots: [
      { pic: "zahltag", from: [0.4, 0.6, 1.6], to: [0.5, 0.5, 1.1], text: () => "Münze um Münze geht über das grüne Tuch. Hermen Stenvort zählt selbst nach. Es fehlt kein Pfennig." },
      { pic: "haus", from: [0.35, 0.55, 1.4], to: [0.5, 0.5, 1.08], text: (v) => `In der Mengstraße brennt an diesem Abend das große Feuer. Das Haus ${v.haus} gehört wieder sich selbst.` },
      { pic: "seite", from: [0.55, 0.5, 1.15], to: [0.42, 0.55, 1.6], text: (v) => v.seite ? "Nur die halbe Seite liegt noch auf dem Tisch. Irgendwo hat jemand die andere Hälfte. Und er weiß, dass man nach ihm sucht." : "Nur eines bleibt offen: Wer hat Bertram ruiniert? In Stralsund wartet ein versiegelter Umschlag auf den, der danach fragt." },
    ],
  },
  "k1-verloren": {
    title: () => "Die Schlüssel",
    music: "trauer", ambience: "wind",
    shots: [
      { pic: "zahltag", from: [0.6, 0.5, 1.4], to: [0.35, 0.5, 1.2], text: () => "Martini 1371. Die Waage schwankt, dann bleibt sie stehen. Es reicht nicht." },
      { pic: "bankrott", from: [0.5, 0.5, 1.4], to: wide, text: (v) => `Hermen Stenvort nimmt die Schlüssel vom Haken. Das Haus ${v.haus} hat keine Tür mehr in der Mengstraße.` },
    ],
  },
  erbe: {
    title: () => "Das Erbe des Oheims",
    music: "ausfahrt", ambience: "regen",
    shots: [
      { pic: "brief", from: [0.42, 0.62, 1.7], to: [0.5, 0.5, 1.05], text: () => "Lübeck, im Jahre des Herrn 1370. In einer Regennacht bringt ein Bote den Brief mit dem roten Siegel." },
      { pic: "hafen-luebeck", from: [0.25, 0.45, 1.5], to: [0.62, 0.5, 1.12], text: (v) => `Der Oheim ist tot. Ein Kontor in der Mengstraße, tausend Mark Silber und eine alte Kogge – das alles gehört nun ${v.name}.` },
      { pic: "ausfahrt", from: [0.55, 0.5, 1.25], to: wide, text: (v) => `Im Morgengrauen lichtet die „Sünte Marie“ den Anker. Von diesem Tag an wird man in den Häfen den Namen ${v.haus} hören.` },
    ],
  },
  stapellauf: {
    title: (v) => `„${v.schiff}“`,
    music: "triumph", ambience: "hafen",
    shots: [
      { pic: "werft", from: [0.3, 0.45, 1.45], to: [0.55, 0.5, 1.05], text: (v) => `Auf der Werft in ${v.stadt} duftet es nach Eiche und Teer. Die Zimmerleute haben den Rumpf mit grünem Laub geschmückt.` },
      { pic: "ausfahrt", from: [0.62, 0.42, 1.5], to: [0.55, 0.5, 1.05], text: (v) => `Der Priester spricht den Segen, dann trägt das Wasser sie: Die ${v.typ} „${v.schiff}“ segelt unter deinem Zeichen.` },
    ],
  },
  hochzeit: {
    title: (v) => `${v.name} & ${v.gatte}`,
    music: "tanz", ambience: "kirche",
    shots: [
      { pic: "hochzeit", from: [0.5, 0.25, 1.5], to: [0.5, 0.62, 1.25], text: () => "Die Glocken von St. Marien rufen, und halb Lübeck drängt sich in die Bänke." },
      { pic: "hochzeit", from: [0.48, 0.68, 1.8], to: wide, text: (v) => `Vor dem Altar geben sich ${v.name} und ${v.gatte} aus dem Haus ${v.familie} das Jawort.` },
      { pic: "gelage", from: [0.3, 0.55, 1.35], to: [0.6, 0.5, 1.08], text: (v) => `Bis zum Morgen wird getafelt und gesungen. Möge das Haus ${v.haus} wachsen und gedeihen!` },
    ],
  },
  geburt: {
    title: (v) => `${v.art} ist geboren`,
    music: "wiegenlied", ambience: "feuer",
    shots: [
      { pic: "wiege", from: [0.75, 0.5, 1.5], to: [0.45, 0.6, 1.3], text: () => "Lange brannte in dieser Nacht das Licht. Dann, gegen Morgen, ein erster Schrei." },
      { pic: "wiege", from: [0.4, 0.66, 1.6], to: wide, text: (v) => `Auf den Namen ${v.kind} wird das Kind getauft. Das Haus ${v.haus} hat eine Zukunft.` },
    ],
  },
  trauer: {
    title: (v) => v.name,
    music: "trauer", ambience: "kirche",
    shots: [
      { pic: "trauer", from: [0.6, 0.5, 1.5], to: [0.55, 0.5, 1.2], text: (v) => v.alter ? `${v.name} ist tot – nach ${v.alter} Jahren auf dieser Erde.` : `${v.name} ist tot. Im Haus ${v.haus} stehen die Webstühle und die Waagen still.` },
      { pic: "trauer", from: [0.3, 0.55, 1.35], to: wide, text: () => "Schweigend stehen die Freunde an der Bahre. Die Kerzen brennen herab, und draußen läuten die Glocken von St. Marien." },
    ],
  },
  erbfolge: {
    title: (v) => `Die ${v.generation}. Generation`,
    music: "ausfahrt", ambience: "feuer",
    shots: [
      { pic: "kontobuch", from: [0.4, 0.55, 1.6], to: [0.55, 0.5, 1.1], text: (v) => `Das Kontobuch liegt noch aufgeschlagen, wie die letzte Hand es verließ. Nun greift ${v.name} zur Feder.` },
      { pic: "ausfahrt", from: [0.5, 0.45, 1.3], to: wide, text: (v) => `Menschen vergehen. Das Haus ${v.haus} aber segelt weiter.` },
    ],
  },
  pest: {
    title: () => "Der Schwarze Tod",
    music: "trauer", ambience: "wind",
    shots: [
      { pic: "pest", from: [0.4, 0.65, 1.6], to: [0.5, 0.55, 1.25], text: (v) => `In ${v.stadt} brennen die Kräuterfeuer. Man sagt, der Rauch halte die Seuche fern.` },
      { pic: "pest", from: [0.62, 0.6, 1.7], to: wide, text: () => "Die Läden sind verschlossen, die Gassen leer. Nur der Mönch mit der Laterne geht noch von Tür zu Tür." },
    ],
  },
  brand: {
    title: (v) => `Feuer in ${v.stadt}`,
    music: "gefahr", ambience: "brand",
    shots: [
      { pic: "brand", from: [0.75, 0.35, 1.7], to: [0.65, 0.4, 1.3], text: () => "„Füer! Füer!“ – Die Sturmglocke reißt die Stadt aus dem Schlaf." },
      { pic: "brand", from: [0.3, 0.6, 1.4], to: wide, text: (v) => `Eimer um Eimer wandert durch die Kette, doch ein ganzes Viertel von ${v.stadt} sinkt in Asche.` },
    ],
  },
  sturmflut: {
    title: () => "Die Sturmflut",
    music: "gefahr", ambience: "sturm",
    shots: [
      { pic: "sturmflut", from: [0.25, 0.5, 1.5], to: [0.5, 0.5, 1.2], text: () => "Drei Tage drückt der Nordwest das Meer in die Mündung. In der Nacht steigt es über den Kai." },
      { pic: "sturmflut", from: [0.75, 0.45, 1.5], to: wide, text: (v) => `In ${v.stadt} treiben Fässer und Kisten durch die Gassen. Was das Wasser nicht holt, das verdirbt es.` },
    ],
  },
  sturm: {
    title: () => "Schweres Wetter",
    music: "gefahr", ambience: "sturm",
    shots: [
      { pic: "sturm", from: [0.55, 0.4, 1.5], to: [0.5, 0.5, 1.12], text: (v) => `Wie ein Holzspan tanzt die „${v.schiff}“ auf den Seen. Der Schiffer lässt über Bord werfen, was nicht festgezurrt ist.` },
      { pic: "sturm", from: [0.75, 0.55, 1.6], to: [0.62, 0.5, 1.2], text: (v) => `Dann reißt der Himmel auf. Beschädigt, aber über Wasser, erreicht sie ${v.nach}.` },
    ],
  },
  untergang: {
    title: (v) => `Das Ende der „${v.schiff}“`,
    music: "trauer", ambience: "sturm",
    shots: [
      { pic: "sturm", from: [0.5, 0.45, 1.2], to: [0.5, 0.45, 1.7], text: (v) => `Zwischen ${v.von} und ${v.nach} hat die See die „${v.schiff}“ geholt.` },
      { pic: "trauer", from: [0.4, 0.5, 1.4], to: [0.55, 0.5, 1.1], text: () => "Kein Mann kehrt heim. In der Kirche der Schiffer brennt für jeden eine Kerze." },
    ],
  },
  seeraeuber: {
    title: () => "Seeräuber!",
    music: "gefahr", ambience: "meer",
    shots: [
      { pic: "seeraeuber", from: [0.78, 0.5, 1.7], to: [0.65, 0.5, 1.3], text: (v) => `Die „${v.schiff}“ ist auf dem Weg nach ${v.nach}, als sich im Nebel ein Licht bewegt.` },
      { pic: "seeraeuber", from: [0.3, 0.4, 1.6], to: wide, text: () => "Schwarze Segel, Enterhaken, Geschrei. Als der Morgen kommt, ist der Laderaum geplündert." },
    ],
  },
  eis: {
    title: () => "Der Winter kommt",
    music: "winter", ambience: "wind",
    shots: [
      { pic: "eis", from: [0.2, 0.55, 1.5], to: [0.55, 0.5, 1.15], text: (v) => `Über Nacht hat der Frost die See gefangen: ${v.orte}. Bis zum Frühjahr kommt hier kein Schiff hinein und keines heraus.` },
      { pic: "eis", from: [0.72, 0.55, 1.45], to: wide, text: () => "Die Schiffer sitzen am Ofen und erzählen. Der kluge Kaufmann rechnet – und wartet auf das Tauwetter." },
    ],
  },
  "gericht-frei": {
    title: () => "Freigesprochen",
    music: "abendhafen", ambience: "saal",
    shots: [
      { pic: "gericht", from: [0.42, 0.75, 1.8], to: [0.5, 0.6, 1.3], text: (v) => `Im Rathaus wird verhandelt: „${v.klage}“. Auf dem Schemel vor den Schöffen sitzt ${v.name}.` },
      { pic: "gericht", from: [0.62, 0.4, 1.6], to: wide, text: () => "Die Herren stecken die Köpfe zusammen. Dann nickt der Älteste: Nichts ist bewiesen." },
    ],
  },
  "gericht-schuldig": {
    title: () => "Schuldig!",
    music: "gefahr", ambience: "saal",
    shots: [
      { pic: "gericht", from: [0.42, 0.75, 1.8], to: [0.5, 0.6, 1.3], text: (v) => `Im Rathaus wird verhandelt: „${v.klage}“. Auf dem Schemel vor den Schöffen sitzt ${v.name}.` },
      { pic: "gericht", from: wide, to: [0.6, 0.42, 1.8], text: (v) => `„Schuldig!“ Der Stab bricht. ${v.busse} Mark Buße – und am Abend weiß es die ganze Stadt.` },
    ],
  },
  wahl: {
    title: (v) => v.titel,
    music: "triumph", ambience: "saal",
    shots: [
      { pic: "rat", from: [0.25, 0.55, 1.5], to: [0.5, 0.5, 1.2], text: () => "Hinter verschlossenen Türen zählt der Rat die Stimmen. Lange dauert es, bis der Bote gerufen wird." },
      { pic: "rat", from: [0.85, 0.6, 1.8], to: wide, text: (v) => `Die Tür geht auf, die Herren erheben sich: ${v.name} ist gewählt!` },
    ],
  },
  "wahl-verloren": {
    title: () => "Verlorene Wahl",
    music: "winter", ambience: "saal",
    shots: [
      { pic: "rat", from: wide, to: [0.25, 0.55, 1.5], text: (v) => `${v.amt}: Die Stimmen sind gezählt – und gehen an ${v.gegner}. Die Tür zum Saal bleibt für dich geschlossen. Noch.` },
    ],
  },
  hansetag: {
    title: () => "Das Haupt der Hanse",
    music: "triumph", ambience: "saal",
    shots: [
      { pic: "hafen-luebeck", from: [0.7, 0.4, 1.4], to: [0.4, 0.45, 1.15], text: () => "Aus Köln und Danzig, aus Riga und Brügge sind sie gekommen. Nie lagen so viele Schiffe in der Trave." },
      { pic: "hansetag", from: [0.2, 0.55, 1.6], to: [0.75, 0.55, 1.5], text: (v) => `Als der Name ${v.haus} fällt, verstummt der Saal.` },
      { pic: "hansetag", from: wide, to: [0.5, 0.45, 1.9], text: (v) => `Ein Brief, eine alte Kogge, tausend Mark – damit hat es begonnen. Nun ist der Platz am Ende des Teppichs für ${v.name} bestimmt.` },
    ],
  },
  gelage: {
    title: (v) => `Ein Fest im Haus ${v.haus}`,
    music: "tanz", ambience: "feuer",
    shots: [
      { pic: "gelage", from: [0.2, 0.65, 1.6], to: [0.65, 0.5, 1.1], text: () => "Wildbret und Rheinwein, Kerzen aus Rigaer Wachs. Der Spielmann stimmt die Laute, und die ersten Gäste klopfen an die Tür." },
    ],
  },
  zirkel: {
    title: (v) => v.gesellschaft,
    music: "triumph", ambience: "saal",
    shots: [
      { pic: "rat", from: [0.85, 0.6, 1.7], to: [0.55, 0.5, 1.08], text: (v) => `Ein Eid, ein Trunk aus dem silbernen Becher: ${v.name} gehört nun zur ${v.gesellschaft}. Hier werden die Geschäfte gemacht, bevor sie auf den Markt kommen.` },
    ],
  },
  kaiser: {
    title: () => "Der Kaiser in Lübeck",
    music: "triumph", ambience: "menge",
    shots: [
      { pic: "kaiser", from: [0.5, 0.2, 1.5], to: [0.5, 0.6, 1.3], text: () => "Oktober 1375. Unter goldenem Baldachin reitet Kaiser Karl IV. durch das Burgtor ein." },
      { pic: "kaiser", from: [0.5, 0.6, 1.7], to: wide, text: (v) => v.rat ? `„Ihr Herren von Lübeck“, sagt der Kaiser – und reicht auch ${v.name} die Hand.` : "„Ihr Herren“ nennt er die Ratsleute – ein Wort, das sonst nur Fürsten gebührt. Du stehst in der Menge und merkst es dir." },
    ],
  },
  knochenhauer: {
    title: () => "Der Aufstand der Knochenhauer",
    music: "gefahr", ambience: "menge",
    shots: [
      { pic: "aufruhr", from: [0.3, 0.6, 1.5], to: wide, text: () => "Lübeck, September 1384. Die Handwerker haben genug von den Herren im Rat. Unter den Zunftfahnen sammeln sich Laternen auf dem Markt." },
      { pic: "gericht", from: [0.6, 0.4, 1.5], to: [0.5, 0.5, 1.1], text: () => "Doch die Verschwörung wird verraten. Das Urteil des Rates ist hart, und auf dem Markt wird es still." },
    ],
  },
  vitalienbrueder: {
    title: () => "Gottes Freunde, aller Welt Feind",
    music: "gefahr", ambience: "meer",
    shots: [
      { pic: "hafen-stockholm", from: [0.6, 0.45, 1.4], to: [0.45, 0.5, 1.1], text: () => "Königin Margarethe belagert Stockholm. Wer der Stadt Brot bringt, dem erlaubt Mecklenburg den Raub auf See." },
      { pic: "seeraeuber", from: [0.35, 0.45, 1.6], to: wide, text: () => "Man nennt sie Vitalienbrüder. Von nun an ist kein Kauffahrer auf der Ostsee mehr sicher." },
    ],
  },
  stoertebeker: {
    title: () => "Störtebekers Ende",
    music: "gefahr", ambience: "wind",
    shots: [
      { pic: "seeraeuber", from: [0.5, 0.5, 1.1], to: [0.35, 0.45, 1.6], text: () => "Jahrelang war sein Name der Schrecken der Meere: Klaus Störtebeker." },
      { pic: "hafen-elbe", from: [0.6, 0.45, 1.4], to: wide, text: () => "Oktober 1401. Auf dem Grasbrook vor Hamburg endet seine Fahrt. Die Kaufleute atmen auf – und erzählen sich doch noch lange von ihm." },
    ],
  },
  bankrott: {
    title: (v) => `Das Ende des Hauses ${v.haus}`,
    music: "trauer", ambience: "wind",
    shots: [
      { pic: "bankrott", from: [0.85, 0.6, 1.6], to: [0.5, 0.55, 1.2], text: () => "Am Morgen kommen die Büttel. Sie tragen hinaus, was sich tragen lässt, und siegeln die Tür." },
      { pic: "bankrott", from: [0.15, 0.4, 1.5], to: wide, text: () => "Die Truhe ist leer, die Kerze verlischt. In der Mengstraße spricht bald niemand mehr davon." },
    ],
  },
};

/** Lesezeit einer Einstellung in Sekunden */
export function shotSeconds(text: string): number {
  return Math.min(12, Math.max(6, 3 + text.length / 17));
}
