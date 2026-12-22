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
  "k2-auftakt": {
    title: () => "Zweites Kapitel: Silber des Meeres",
    music: "kauffahrt", ambience: "meer",
    shots: [
      { pic: "hafen-luebeck", from: [0.3, 0.5, 1.4], to: [0.6, 0.5, 1.1], text: (v) => `Frühjahr 1372. Das Haus ${v.haus} schuldet niemandem mehr etwas. Zum ersten Mal seit Jahren sieht man in der Mengstraße nach vorn.` },
      { pic: "hafen-schonen", from: [0.7, 0.45, 1.5], to: [0.4, 0.5, 1.12], text: () => "Jenseits der See liegt ein leerer Strand. Im August kommt dort das Meer aus Silber an, und wer ihn pachtet, dem gehört der Winter." },
    ],
  },
  "k2-messe": {
    title: () => "Die Messe auf Schonen",
    music: "kauffahrt", ambience: "hafen",
    shots: [
      { pic: "vitte", from: [0.25, 0.6, 1.6], to: [0.5, 0.5, 1.1], text: () => "Skanör, zur Heringszeit. Aus Sand und Brettern wächst in drei Wochen eine Stadt, größer als Lübeck." },
      { pic: "vitte", from: [0.8, 0.35, 1.7], to: [0.65, 0.45, 1.3], text: () => "Man sagt, die Schwärme seien so dicht, dass ein Ruder darin stehen bleibt. Um die Tonnen wird bei Fackellicht gestritten." },
    ],
  },
  "k2-gewonnen": {
    title: () => "Zwanzig Jahre Strand",
    music: "triumph", ambience: "saal",
    shots: [
      { pic: "vitte", from: [0.7, 0.6, 1.5], to: [0.5, 0.5, 1.08], text: (v) => `Der beste Platz auf Schonen trägt nun das Zeichen des Hauses ${v.haus}.` },
      { pic: "gelage", from: [0.5, 0.5, 1.4], to: [0.5, 0.5, 1.06], text: (v) => v.freund ? "Wobbeke Morkerke trinkt auf deinen Sieg und zahlt keinen einzigen Becher selbst." : "Man feiert dich im Ratskeller. Ein Stuhl bleibt leer, und alle wissen, wer darauf sitzen sollte." },
      { pic: "sturm", from: [0.5, 0.45, 1.5], to: [0.45, 0.5, 1.15], text: () => "Doch nachts denkst du an ein Schiff im Hafen des Feindes. Und an einen Jungen mit hellem Haar, der lacht." },
    ],
  },
  "k2-verloren": {
    title: () => "Leere Netze",
    music: "trauer", ambience: "wind",
    shots: [
      { pic: "hafen-schonen", from: [0.4, 0.5, 1.4], to: wide, text: () => "Martini 1373. Auf dem Strand von Skanör wird das letzte Zelt abgeschlagen. Das Zeichen am besten Platz ist nicht deines." },
    ],
  },
  "k3-auftakt": {
    title: () => "Drittes Kapitel: Der Kaiser kommt",
    music: "ausfahrt", ambience: "saal",
    shots: [
      { pic: "rat", from: [0.3, 0.45, 1.5], to: [0.55, 0.5, 1.1], text: () => "Frühjahr 1375. Im Rathaus zu Lübeck liest man einen Brief dreimal, weil ihn beim ersten Mal keiner glaubt." },
      { pic: "keller", from: [0.35, 0.55, 1.5], to: [0.55, 0.5, 1.08], text: () => "Der Kaiser kommt. Und in den Kellern der Stadt liegt nicht genug Wein für einen Bischof." },
    ],
  },
  "k3-einzug": {
    title: () => "Der Einzug",
    music: "triumph", ambience: "saal",
    shots: [
      { pic: "kaiser", from: [0.3, 0.5, 1.5], to: [0.55, 0.5, 1.12], text: () => "Am 20. Oktober 1375 reitet Karl der Vierte durch das Burgtor. Die Glocken aller Kirchen läuten zugleich, und die Kinder halten sich die Ohren zu." },
      { pic: "kaiser", from: [0.6, 0.4, 1.7], to: [0.5, 0.45, 1.3], text: (v) => v.alheyd === "fenster" ? "An einem Eckfenster der Breiten Straße sitzt eine alte Frau auf einem Kissen und winkt mit einem Tintenlappen." : v.alheyd === "strasse" ? "In der ersten Reihe steht eine alte Frau in guten Schuhen. Sie hält deinen Arm fest und sagt kein Wort." : "In der Mengstraße rechnet eine alte Frau bei geschlossenem Fenster aus, was der Tag gekostet hat." },
      { pic: "gelage", from: [0.5, 0.45, 1.5], to: [0.5, 0.5, 1.06], text: (v) => v.tafel ? `Beim Festmahl nennt er die Ratsherren „Herren“. Und dann fragt er, wer eigentlich diesen Wein besorgt habe. Alle Köpfe drehen sich zu ${v.name}.` : "Beim Festmahl nennt er die Ratsherren „Herren“. Du hörst es durch die Tür, zwischen den Köchen und den leeren Fässern." },
    ],
  },
  "k3-verloren": {
    title: () => "Eine halb leere Tafel",
    music: "trauer", ambience: "saal",
    shots: [
      { pic: "keller", from: [0.6, 0.5, 1.4], to: [0.45, 0.5, 1.12], text: () => "Im Keller des Rathauses stehen Regale ohne Fässer. Oben hört man schon die Pferde." },
      { pic: "kaiser", from: [0.5, 0.45, 1.4], to: wide, text: () => "Der Kaiser ist höflich. Er fragt nicht, warum das Bier in Weinkelchen gereicht wird. Der Rat wird fragen." },
    ],
  },
  "k4-auftakt": {
    title: () => "Viertes Kapitel: Blut auf dem Markt",
    music: "hinterzimmer", ambience: "wind",
    shots: [
      { pic: "hafen-luebeck", from: [0.6, 0.4, 1.5], to: [0.45, 0.5, 1.15], text: () => "Frühjahr 1384. Lübeck ist reich, aber nicht jeder in Lübeck ist es. Das Brot kostet doppelt so viel wie zu Kaisers Zeiten." },
      { pic: "rat", from: [0.65, 0.45, 1.4], to: [0.4, 0.5, 1.1], text: (v) => `${v.name} ${v.haus} sitzt nun selbst unter denen, die entscheiden. Durch die Fenster hört man, wie auf dem Markt die Messer gewetzt werden.` },
    ],
  },
  "k4-schwur": {
    title: () => "Neun Männer und ein Messer",
    music: "hinterzimmer", ambience: "stille",
    shots: [
      { pic: "verschwoerung", from: [0.5, 0.55, 1.7], to: [0.5, 0.5, 1.1], text: () => "Im Haus der Knochenhauer brennt eine einzige Kerze. Was hier gesprochen wird, kostet jeden im Raum den Kopf." },
    ],
  },
  "k4-nacht": {
    title: () => "Lambertus 1384",
    music: "gefahr", ambience: "feuer",
    shots: [
      { pic: "verschwoerung", from: [0.45, 0.5, 1.4], to: [0.55, 0.5, 1.15], text: (v) => v.seite === "aufruhr" ? "In der Nacht zum 17. September warten sie auf ein Zeichen. Es kommt keines. Dann bricht die Tür." : "In der Nacht zum 17. September warten Männer in einem Keller auf ein Zeichen. Stattdessen bricht die Tür." },
      { pic: "aufruhr", from: [0.3, 0.55, 1.5], to: [0.6, 0.5, 1.1], text: () => "Fackeln ziehen durch die Gassen. Der Rat hat eine Liste, und er geht sie Haus für Haus durch." },
    ],
  },
  "k4-abschied": {
    title: () => "Das große Pult",
    music: "trauer", ambience: "stille",
    shots: [
      { pic: "pult", from: [0.62, 0.5, 1.6], to: [0.5, 0.5, 1.08], text: () => "An einem Novembermorgen brennt im Kontor kein Licht. Die Bücher sind geschlossen, die Feder liegt gerade." },
      { pic: "trauer", from: [0.5, 0.5, 1.4], to: wide, text: () => "Fünfundvierzig Jahre lang hat Alheyd Rode aufgeschrieben, was andere schuldeten. Was man ihr schuldete, stand nirgends." },
    ],
  },
  "k4-ende": {
    title: () => "Heiligabend 1384",
    music: "winter", ambience: "wind",
    shots: [
      { pic: "eis", from: [0.4, 0.45, 1.4], to: wide, text: () => "Es schneit auf den Markt, und der Schnee macht ihn wieder weiß. Die Stände der Knochenhauer sind leer. Man hat ihre Zahl halbiert." },
      { pic: "pult", from: [0.45, 0.5, 1.12], to: [0.55, 0.52, 1.5], text: (v) => v.klaus ? "Taleke schreibt das Jahr zu Ende. Irgendwo auf See ist einer, der ihren Namen trägt." : "Taleke schreibt das Jahr zu Ende. Bei einem Namen hält sie an und trocknet das Papier." },
    ],
  },
  "k4-verloren": {
    title: () => "Der leere Stuhl",
    music: "trauer", ambience: "saal",
    shots: [
      { pic: "rat", from: [0.5, 0.5, 1.5], to: [0.45, 0.5, 1.12], text: (v) => `Der Rat tagt ohne das Haus ${v.haus}. Niemand fragt nach dir. Auf dem Markt auch nicht.` },
    ],
  },
  "k5-auftakt": {
    title: () => "Fünftes Kapitel: Gottes Freunde",
    music: "gefahr", ambience: "meer",
    shots: [
      { pic: "seeraeuber", from: [0.6, 0.5, 1.5], to: [0.45, 0.5, 1.1], text: () => "Frühjahr 1392. Auf der Ostsee fahren Männer, die nach keinem König fragen. „Gottes Freunde“, sagen sie, „und aller Welt Feinde.“" },
      { pic: "stockholm", from: [0.7, 0.4, 1.5], to: [0.45, 0.5, 1.1], text: () => "Stockholm wird belagert. Wer der Stadt Brot bringt, heißt dort Bruder und überall sonst Seeräuber." },
    ],
  },
  "k5-blockade": {
    title: () => "Ohne Licht",
    music: "gefahr", ambience: "wind",
    shots: [
      { pic: "stockholm", from: [0.2, 0.65, 1.7], to: [0.5, 0.5, 1.12], text: () => "Ohne Licht und ohne ein Wort gleiten deine Schiffe an den Lagerfeuern der Dänen vorbei." },
      { pic: "kajuete", from: [0.5, 0.55, 1.5], to: [0.5, 0.5, 1.08], text: () => "Danach holt dich ein Boot. In einer niedrigen Kajüte schwingt eine Laterne, und auf dem Tisch liegt ein Stück Papier." },
    ],
  },
  "k5-schlacht": {
    title: () => "Vor Hiddensee",
    music: "gefahr", ambience: "sturm",
    shots: [
      { pic: "seeraeuber", from: [0.4, 0.5, 1.5], to: [0.6, 0.5, 1.12], text: () => "Vor Hiddensee treffen die Friedeschiffe auf drei Segel ohne Wappen. Es dauert sechs Stunden." },
      { pic: "kerker", from: [0.7, 0.4, 1.5], to: [0.45, 0.5, 1.1], text: () => "Am Abend sitzt unter dem Stadttor von Stralsund ein Mann mit hellem Haar. Er fragt als Erstes, was es zu essen gibt." },
    ],
  },
  "k5-seite": {
    title: () => "Zwei Hälften",
    music: "abendhafen", ambience: "feuer",
    shots: [
      { pic: "seite", from: [0.5, 0.5, 1.7], to: [0.5, 0.5, 1.08], text: () => "Vierundzwanzig Jahre lagen sie an zwei Enden der See. Jetzt liegen sie auf einem Tisch, Riss an Riss." },
    ],
  },
  "k5-ende": {
    title: () => "Der Name",
    music: "winter", ambience: "feuer",
    shots: [
      { pic: "seite", from: [0.4, 0.55, 1.2], to: [0.55, 0.5, 1.6], text: () => "Lambert Grevenrade. Du sprichst den Namen einmal laut aus, und es ist, als käme jemand herein, der schon immer da war." },
      { pic: "diele", from: [0.3, 0.5, 1.4], to: [0.5, 0.5, 1.1], text: () => "In Danzig sitzt zur selben Stunde ein alter Mann am Feuer und wartet auf Post." },
    ],
  },
  "k5-verloren": {
    title: () => "Nach Westen",
    music: "trauer", ambience: "meer",
    shots: [
      { pic: "ausfahrt", from: [0.5, 0.45, 1.4], to: wide, text: () => "Drei Segel ohne Wappen verlassen die Ostsee. Mit ihnen fährt ein angesengtes Stück Papier, und keiner weiß, wohin." },
    ],
  },
  "k6-auftakt": {
    title: () => "Letztes Kapitel: Das Haupt der Hanse",
    music: "ausfahrt", ambience: "meer",
    shots: [
      { pic: "hafen-luebeck", from: [0.4, 0.45, 1.4], to: [0.55, 0.5, 1.08], text: () => "Frühjahr 1401. Ein neues Jahrhundert hat begonnen, und es riecht wie das alte: nach Teer, Hering und Geld." },
      { pic: "hansetag", from: [0.5, 0.45, 1.5], to: [0.5, 0.5, 1.1], text: (v) => `Zu Johannis nächsten Jahres kommen sie alle nach Lübeck. Einer wird für alle sprechen. Warum nicht ${v.name} ${v.haus}?` },
      { pic: "kontobuch", from: [0.4, 0.5, 1.3], to: [0.5, 0.55, 1.6], text: () => "Doch im Regal steht ein Buch, auf dem „Salz, 1368“ geschrieben ist. Es wartet." },
    ],
  },
  "k6-grasbrook": {
    title: () => "Der Grasbrook",
    music: "trauer", ambience: "wind",
    shots: [
      { pic: "hafen-elbe", from: [0.5, 0.6, 1.5], to: [0.5, 0.45, 1.08], text: () => "Hamburg, am 20. Oktober 1401. Es ist noch dunkel, und die Wiese ist schon voll. Man hört den Fluss und sonst nichts." },
      { pic: "hafen-elbe", from: [0.7, 0.35, 1.6], to: [0.5, 0.4, 1.3], text: (v) => v.iven === "frei" ? "Dreiundsiebzig Männer sollten es sein. Es sind zweiundsiebzig. Einer sitzt auf einem Wagen nach Lübeck und zählt sie im Kopf." : v.iven === "dabei" ? "Einer der Letzten hat graues Haar, das früher hell war. Er sucht jemanden in der Menge." : "Klaus Störtebeker geht als Erster. Später wird man sich erzählen, er sei auch ohne Kopf noch an elf Männern vorbeigelaufen." },
    ],
  },
  "k6-diele": {
    title: () => "Am Feuer",
    music: "winter", ambience: "feuer",
    shots: [
      { pic: "greis", from: [0.35, 0.5, 1.6], to: [0.5, 0.5, 1.1], text: () => "Ein alter Mann, ein Feuer, das nicht mehr recht brennt, und ein leerer Stuhl." },
    ],
  },
  "k6-recht": {
    title: () => "Vor allen Städten",
    music: "triumph", ambience: "saal",
    shots: [
      { pic: "hansetag", from: [0.3, 0.5, 1.5], to: [0.5, 0.5, 1.12], text: () => "Johannis 1402. Bevor gewählt wird, liest eine Schreiberin aus der Mengstraße eine alte Seite vor, langsam und ohne die Stimme zu heben." },
      { pic: "seite", from: [0.5, 0.5, 1.5], to: [0.5, 0.5, 1.1], text: (v) => v.stark ? "Niemand widerspricht. Nach vierunddreißig Jahren steht Bertrams Name wieder sauber in den Büchern der Hanse." : "Manche glauben es, manche nicht. Aber gesagt ist es nun, und niemand kann es mehr ins Feuer werfen." },
      { pic: "flotte", from: [0.35, 0.5, 1.4], to: wide, text: (v) => `Dann wählen sie. Am Morgen darauf läuft die Flotte aus, und an jedem Mast kennt man den Namen ${v.haus}.` },
    ],
  },
  "k6-gnade": {
    title: () => "Der besetzte Stuhl",
    music: "triumph", ambience: "saal",
    shots: [
      { pic: "greis", from: [0.55, 0.5, 1.4], to: [0.45, 0.5, 1.1], text: () => "In Danzig brennt das Feuer in dieser Nacht bis zum Morgen. Es sitzen wieder zwei davor." },
      { pic: "hansetag", from: [0.6, 0.45, 1.5], to: [0.5, 0.5, 1.1], text: (v) => `Johannis 1402. Danzig stimmt als Erste, und sie stimmt für ${v.name} ${v.haus}. Kaum jemand im Saal weiß, warum der alte Gesandte dabei weint.` },
      { pic: "flotte", from: [0.35, 0.5, 1.4], to: wide, text: () => "Am Morgen läuft die Flotte aus. Manche Rechnung geht nicht auf. Man kann sie trotzdem schließen." },
    ],
  },
  "k6-macht": {
    title: () => "Mein liebes Kind",
    music: "hinterzimmer", ambience: "saal",
    shots: [
      { pic: "hansetag", from: [0.5, 0.5, 1.5], to: [0.5, 0.5, 1.1], text: (v) => `Johannis 1402. Alle wählen ${v.name} ${v.haus}. Einige von ihnen, weil sie wollen.` },
      { pic: "flotte", from: [0.6, 0.45, 1.4], to: [0.5, 0.5, 1.08], text: () => "Am Morgen läuft die Flotte aus. Es ist die größte, die Lübeck je gesehen hat, und sie gehört zu großen Teilen dir." },
      { pic: "brief", from: [0.5, 0.5, 1.2], to: [0.42, 0.6, 1.6], text: () => "Am Abend schreibst du an einen jungen Kaufmann in Rostock, der sein Haus geerbt hat und Geld braucht. Du beginnst mit: Mein liebes Kind." },
    ],
  },
  "k6-verloren": {
    title: () => "Ein anderer Name",
    music: "trauer", ambience: "saal",
    shots: [
      { pic: "hansetag", from: [0.4, 0.5, 1.4], to: wide, text: (v) => `Johannis 1402. Die Städte stimmen ab, eine nach der anderen. Der Name ${v.haus} fällt oft. Aber nicht oft genug.` },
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
