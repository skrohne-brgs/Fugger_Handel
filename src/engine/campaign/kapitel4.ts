// Kapitel 4 „Blut auf dem Markt“: vom 1. April bis Heiligabend 1384.
// Der Aufstand der Knochenhauer ist überliefert, alles um das eigene Haus ist erfunden.
// Achtung: Wer die Kampagne unbefangen spielen will, liest hier nicht weiter.
import { dayNumberOf } from "../calendar";
import { nextRandom } from "../rng";
import { cue } from "../scenes";
import { changeReputation } from "../society";
import { log, type GameState } from "../state";
import { answered, deliver, done, ensure, happened, has, learn, mf, since, sir, tymmeStays } from "./hilfen";
import type { Chapter, Choice } from "./types";

const chosen = (s: GameState) => has(s, "seite-rat", "seite-aufruhr", "seite-mitte");
const add = (s: GameState, id: string, by: number) => {
  const d = (s.campaign!.delivered ??= {});
  d[id] = (d[id] ?? 0) + by;
};
const cornGoal = (s: GameState) => (has(s, "seite-rat") ? "k4-kornhaus" : has(s, "seite-aufruhr") ? "k4-zunft" : "k4-brot");
const ready = (s: GameState) =>
  has(s, "seite-rat") ? done(s, "k4-armbrust") && done(s, "k4-kornhaus")
    : has(s, "seite-aufruhr") ? done(s, "k4-eisen") && done(s, "k4-zunft")
      : done(s, "k4-brot");
const klausLives = (s: GameState) => has(s, "klaus-see", "klaus-verbannt");

export const KAPITEL_4: Chapter = {
  number: 4,
  title: "Blut auf dem Markt",
  years: "1384",
  start: dayNumberOf(1384, 4, 1),
  deadline: dayNumberOf(1384, 12, 24),
  until: "bis Heiligabend",
  opening: "k4-auftakt",
  creditors: {},
  finish: { label: "Das Jahr beschließen", note: "Was geschehen ist, ist geschehen. Bis Heiligabend kannst du noch Nebenaufträge erfüllen." },
  tracker: (s) => (!chosen(s) ? "Eine unruhige Stadt" : has(s, "seite-rat") ? "Auf der Seite des Rates" : has(s, "seite-aufruhr") ? "Auf der Seite der Handwerker" : "Zwischen den Fronten"),
  failText: () => "Du hast in diesem Jahr zu viel versprochen und zu wenig gehalten. Weder der Rat noch die Zünfte wollen mit deinem Haus noch etwas zu tun haben.",

  begin: (s) => {
    ensure(s, 4000, 2);
    if (s.player.rank < 3) {
      s.player.rank = 3;
      s.player.rankSince = dayNumberOf(1381, 2, 22);
      s.player.reputation = Math.max(s.player.reputation, 38);
      log(s, "politics", `Seit der Ratssetzung von 1381 sitzt ${s.player.firstName} ${s.player.familyName} im Rat der Stadt.`);
    }
    deliver(s, "k4-pult");
  },

  letters: {
    "k4-pult": {
      from: "alheyd",
      title: "Neun Jahre später",
      body: (s) => [
        `Alheyd ist zweiundsiebzig. Sie schreibt noch, aber Taleke spitzt ihr die Federn und tut, als müsste sie das ohnehin gerade tun. „${mf(s, "Herr Ratsherr", "Frau Ratsherrin")}“, sagt Alheyd. Sie sagt es seit drei Jahren jeden Morgen, und es macht ihr immer noch Freude.`,
        "„Der Schoß ist wieder erhöht. Das Brot ist teuer. Auf dem Markt haben die Knochenhauer ihre Messer gewetzt, als die Ratsherren vorbeigingen. Es war Schlachttag, sagen sie.“",
        "„Ich habe in dieser Stadt schon einmal so eine Stille gehört. Damals war ich jung. Du wirst dich in diesem Jahr entscheiden müssen, und es wird keine Entscheidung geben, die nichts kostet.“",
      ],
    },

    "k4-schrangen": {
      from: "klaus",
      title: "Am Schrangen",
      body: (s) => [
        has(s, "klaus-lehre")
          ? "Der lange Junge von damals ist breit geworden. Er wischt sich die Hände ab, bevor er dir eine gibt. „Ihr habt mein Lehrgeld bezahlt. Darum sage ich es Euch zuerst.“"
          : "Du erkennst ihn erst am Blick. Der Junge, den du einmal weggeschickt hast, ist breit geworden. „Klaus Wulf“, sagt er. „Ihr sitzt jetzt im Rat. Dann hört Ihr eben als Ratsherr zu.“",
        "„Der Rat bestimmt, wie viele von uns auf dem Markt stehen dürfen. Er bestimmt, was der Stand kostet und wer ihn erbt. Er sitzt über uns zu Gericht, und er wählt sich selbst. Wir haben vor vier Jahren darum gebeten, dass das anders wird. Gebeten! Sie haben genickt.“",
        "Er legt das Messer hin. „Wir bitten nicht noch vier Jahre.“",
      ],
    },

    "k4-ellerbrok": {
      from: "ratsherr",
      title: "Nach der Sitzung",
      body: () => [
        "Marquard Ellerbrok hält dich am Ärmel fest, bis die anderen gegangen sind. „Ihr habt geschwiegen heute. Das ist aufgefallen.“",
        "„Es geht nicht um Fleischstände. Wenn wir ihnen heute einen Stuhl im Rat geben, sitzen morgen die Bäcker da und übermorgen die Träger. In Braunschweig haben sie so angefangen. Am Ende lagen acht Ratsherren tot vor ihren Häusern.“ Er lässt dich los. „Ich habe Enkel. Ich möchte, dass Ihr das wisst, wenn Ihr wählt.“",
      ],
    },

    "k4-hinrik": {
      from: "paternoster",
      title: "Der Mann mit der Kapuze",
      body: (s) => [
        "Er kommt durch die Hintertür, und er kennt den Weg. „Hinrik Paternostermaker. Mein Vater hatte ein Haus wie dieses. Als er starb, war es Schulden, und als ich im Rat um Aufschub bat, lachte einer.“ Er sieht sich um. „Ihr wisst, wie das ist. Euch hat man nur nicht ausgelacht.“",
        "„Zu Lambertus, am 17. September, wenn sie alle im Rathaus sitzen. Die Knochenhauer, die Bäcker, vierzig Bauern aus Holstein. Eine Stunde, dann hat die Stadt einen neuen Rat. Es braucht kein Blut zu fließen, wenn genug Leute da sind.“",
        `„Uns fehlen Eisen und Korn und ein guter Name. Ihr habt alles drei, ${sir(s)}. Schwört, oder vergesst, dass ich hier war.“`,
      ],
      choices: () => [
        {
          id: "aufruhr", label: "Schwören und den Handwerkern helfen",
          effect: (s) => { learn(s, "seite-aufruhr"); cue(s, "k4-schwur"); },
          outcome: () => "Du legst die Hand auf ein Messer, weil keine Bibel da ist. Neun Männer sehen zu. Klaus Wulf steht hinten an der Wand und atmet aus, als hätte er lange die Luft angehalten. Es gibt eine Liste. Dein Name steht nicht darauf. „Noch nicht“, sagt Paternostermaker.",
        },
        {
          id: "rat", label: "Ihn gehen lassen und den Rat warnen",
          effect: (s) => { learn(s, "seite-rat"); changeReputation(s, 3); },
          outcome: () => "Du wartest, bis seine Schritte verklungen sind, dann nimmst du den Mantel. Ellerbrok hört dir im Nachthemd zu. „Kein Wort davon“, sagt er. „Wir nehmen sie erst, wenn wir alle haben. Bis dahin brauchen wir Armbrüste und volle Kornböden.“ (+3 Ansehen im Rat)",
        },
        {
          id: "mitte", label: "„Ich will weder Euren Aufstand noch Eure Galgen.“",
          effect: (s) => learn(s, "seite-mitte"),
          outcome: () => "„In der Mitte“, sagt er, „da steht man, wenn beide schießen.“ Aber er geht, und er droht nicht. Taleke hat an der Tür gehorcht. „Hunger macht aus Wut einen Aufstand“, sagt sie. „Wenn das Brot billig wäre, stünde Klaus an seinem Hackklotz und nicht im Keller.“",
        },
      ],
    },

    "k4-roggen": {
      from: "grevenrade",
      title: "Gutes Korn für schlechte Zeiten",
      place: "Danzig, zu Mariä Himmelfahrt 1384",
      body: () => [
        "Mein liebes Kind,",
        "man hört bis hierher, dass bei euch das Brot knapp ist. Ich habe vierzig Last Roggen übrig, trocken und sauber, und ich lasse sie dir für 400 Mark. Das ist weniger, als ich selbst bezahlt habe.",
        "In solchen Jahren zeigt sich, wer Freunde hat. Bertram hätte das Angebot vermutlich abgelehnt, aus Stolz. Du bist klüger, glaube ich.",
      ],
      sign: () => "Dein alter Lambert Grevenrade",
      choices: () => [
        {
          id: "kaufen", label: "Das Korn kaufen (40 Last für deinen Auftrag)", cost: 400,
          effect: (s) => { learn(s, "grevenrade-korn"); add(s, cornGoal(s), 40); },
          outcome: () => "Das Schiff kommt nachts, wie es bei ihm üblich zu sein scheint. Der Roggen ist tatsächlich gut. Alheyd zählt die Säcke zweimal. „Vierzig“, sagt sie. „Immer vierzig.“",
        },
        {
          id: "nein", label: "Ablehnen",
          effect: (s) => learn(s, "korn-abgelehnt"),
          outcome: () => "Alheyd faltet den Brief zusammen und legt ihn zu den anderen aus Danzig. Es ist inzwischen ein ansehnlicher Stapel. „Er schreibt immer dann, wenn etwas brennt“, sagt sie.",
        },
      ],
    },

    "k4-liste": {
      from: "ratsherr",
      title: "Siebenundvierzig Namen",
      body: () => [
        "Ellerbrok schiebt dir ein Blatt über den Tisch. „Ein Bauer hat geredet. Er hatte Angst um seinen Bruder. Siebenundvierzig Namen. Heute Nacht holen wir sie.“",
        "Der neunte Name ist Klaus Wulf. Die Tinte ist noch nicht ganz trocken, und Ellerbrok muss kurz hinaus, um jemandem zu antworten.",
      ],
      choices: () => [
        {
          id: "warnen", label: "Taleke zu ihrem Bruder schicken",
          effect: (s) => learn(s, "klaus-gewarnt"),
          outcome: () => "Du schreibst zwei Worte auf einen Zettel. Taleke liest sie und ist schon auf der Treppe. Als Ellerbrok zurückkommt, lobst du die Handschrift des Schreibers.",
        },
        {
          id: "streichen", label: "Den Namen mit dem Ärmel verwischen",
          effect: (s) => { learn(s, "klaus-gestrichen"); changeReputation(s, -2); },
          outcome: () => "Aus Klaus Wulf wird ein schwarzer Fleck. Ellerbrok betrachtet das Blatt, dann deinen Ärmel. „Sechsundvierzig“, sagt er nach einer Weile. „Ich habe mich verzählt.“ (−2 Ansehen)",
        },
        {
          id: "lassen", label: "Das Blatt zurückschieben",
          effect: (s) => learn(s, "klaus-verraten"),
          outcome: () => "Du sagst nichts. Zu Hause sitzt Taleke am Pult und trägt Heringspreise ein. Sie fragt, ob etwas sei. Du sagst Nein.",
        },
      ],
    },

    "k4-plan": {
      from: "paternoster",
      title: "Der letzte Abend",
      body: () => [
        "Im Keller riecht es nach Talg und altem Blut. Paternostermaker verteilt Plätze wie bei einem Fest. „Du die Tür. Du die Treppe. Und Ihr“, er sieht dich an, „geht morgen wie immer in die Sitzung und lasst den Riegel offen.“",
        "Einer der Bauern fehlt. Keiner sagt es laut. Klaus sieht zu dir herüber. Er hat Angst, und er ist zu jung, um sie zu verbergen.",
      ],
      choices: () => [
        {
          id: "riegel", label: "Versprechen, den Riegel zu öffnen",
          effect: (s) => learn(s, "riegel-versprochen"),
          outcome: () => "Du versprichst es. Auf dem Heimweg siehst du Licht im Rathaus, um Mitternacht, in allen Fenstern. Da weißt du, dass es keinen Riegel mehr geben wird.",
        },
        {
          id: "abbrechen", label: "Sie beschwören, alles abzubrechen",
          effect: (s) => { learn(s, "klaus-gewarnt"); learn(s, "aufruhr-abgeraten"); },
          outcome: () => "„Einer fehlt, und im Rathaus brennt Licht“, sagst du. „Zählt selbst.“ Paternostermaker lacht. Aber fünf Männer gehen, und Klaus ist der letzte von ihnen.",
        },
      ],
    },

    "k4-bote": {
      from: "klaus",
      title: "Vor dem Morgen",
      body: () => [
        "Klaus steht in der Diele, das Messer noch am Gürtel. „Morgen“, sagt er. „Zu Lambertus. Ich dürfte Euch das nicht sagen.“",
        "„Ihr habt das Brot geschickt, und die Frauen in unserer Gasse beten für Euch. Meine Mutter auch, das will etwas heißen. Darum: Geht morgen nicht ins Rathaus.“",
      ],
      choices: () => [
        {
          id: "ausreden", label: "Ihn überreden, zu Hause zu bleiben",
          effect: (s) => learn(s, "klaus-gewarnt"),
          outcome: () => "Ihr redet bis zwei Uhr nachts. Du erzählst ihm von Bertram, der ein Recht hatte und trotzdem verlor. Am Ende legt er das Messer auf dein Pult. „Dann sagt Ihr es den anderen“, sagt er. „Ich kann es nicht.“",
        },
        {
          id: "rat-warnen", label: "Den Rat warnen, ohne Namen zu nennen",
          effect: (s) => { learn(s, "rat-gewarnt"); changeReputation(s, 4); },
          outcome: () => "Du schickst Ellerbrok einen Zettel ohne Unterschrift. Er kennt deine Schrift seit zwölf Jahren. Er wusste es schon. „Jetzt weiß ich nur etwas mehr“, sagt er später. „Über Euch.“ (+4 Ansehen)",
        },
        {
          id: "schweigen", label: "Ihm danken und schweigen",
          effect: (s) => learn(s, "geschwiegen"),
          outcome: () => "Er nickt und geht. Du sitzt bis zum Morgen in der Küche. Zum ersten Mal in deinem Leben hoffst du, dass beide Seiten verlieren.",
        },
      ],
    },

    "k4-hintertuer": {
      from: "klaus",
      title: "Die Hintertür",
      body: (s) => [
        has(s, "klaus-verraten")
          ? "Sie haben ihn nicht bekommen. Er lehnt an deiner Hintertür, eine Hand auf der Seite, und zwischen den Fingern ist es dunkel. „Es gab eine Liste“, sagt er. „Ihr habt sie gesehen. Taleke sagt, das kann nicht sein.“"
          : has(s, "klaus-gewarnt", "klaus-gestrichen")
            ? "Er war nicht dabei, als sie die anderen holten. Es hilft ihm wenig. „Sie fragen in jedem Haus nach mir. Ich will nicht, dass sie bei meiner Mutter fragen.“"
            : "Er lehnt an deiner Hintertür, eine Hand auf der Seite, und zwischen den Fingern ist es dunkel. „Sie haben gewartet“, sagt er. „Sie standen schon da, mit Armbrüsten.“",
        "Vom Markt her hört man Trommeln. Taleke steht auf der Treppe, die Hand vor dem Mund. In der Straße schlagen Stiefel gegen Türen, noch sechs Häuser entfernt.",
      ],
      choices: (s): Choice[] => [
        {
          id: "schiff", label: "Ihn heute Nacht aufs Schiff bringen",
          effect: (x) => { learn(x, "klaus-see"); if (nextRandom(x) < 0.35) { learn(x, "klaus-ruecht"); changeReputation(x, -5); } },
          outcome: (x) => `${tymmeStays(x) ? "Tymme fragt nichts. Er wirft eine Plane über ihn und legt ein Netz darauf." : "Der Schiffer will nichts wissen, also sagst du ihm nichts. Er bekommt vierzig Mark und sieht auf das Wasser."} Bei Sonnenaufgang ist Klaus Wulf an Travemünde vorbei. ${has(x, "klaus-ruecht") ? "Im Rat fragt man dich in den nächsten Wochen auffallend oft nach deinen Fahrplänen. (−5 Ansehen)" : "Taleke sagt nie Danke. Sie legt dir am nächsten Morgen nur die Abrechnung hin, und zum ersten Mal steht darunter ihr Name."}`,
        },
        {
          id: "fuersprache", label: "Ihn selbst zum Rat bringen und für ihn sprechen", cost: 300,
          effect: (x) => {
            const chance = 0.35 + x.player.reputation / 150 + (has(x, "seite-rat") ? 0.2 : has(x, "seite-aufruhr") ? -0.15 : 0.05);
            if (nextRandom(x) < chance) { learn(x, "klaus-verbannt"); changeReputation(x, 3); } else { learn(x, "klaus-tot"); changeReputation(x, -3); }
          },
          outcome: (x) => has(x, "klaus-verbannt")
            ? "Du redest zwei Stunden. Am Ende steht Ellerbrok auf und sagt nur: „Er ist dreiundzwanzig.“ Verbannung auf Lebenszeit statt des Rades. Klaus geht durch das Holstentor, ohne sich umzusehen. (+3 Ansehen)"
            : "Du redest zwei Stunden. Sie hören höflich zu. Drei Tage später läutet die kleine Glocke, und Taleke bleibt am Pult sitzen und schreibt, Zeile um Zeile, bis es vorbei ist. (−3 Ansehen)",
        },
        {
          id: "ausliefern", label: "Die Wache rufen",
          effect: (x) => { learn(x, "klaus-tot"); learn(x, "klaus-ausgeliefert"); changeReputation(x, 5); },
          outcome: () => `Er wehrt sich nicht. Er sieht dich nur an, wie damals${has(s, "klaus-lehre") ? ", als du sein Lehrgeld auf den Tisch gelegt hast" : ", als du ihn weggeschickt hast"}. Der Rat dankt dir in aller Form. Taleke kommt vier Tage nicht. Dann kommt sie doch, wegen Alheyd, sagt sie. (+5 Ansehen)`,
        },
      ],
    },

    "k4-verhoer": {
      from: "ratsherr",
      title: "Ein Name, der fehlt",
      body: () => [
        "„Paternostermaker ist tot“, sagt Ellerbrok. „Er hat sich in der Zelle selbst gerichtet, bevor man ihn fragen konnte. Sie haben ihn trotzdem aufs Rad gelegt.“",
        "„Man fand Eisen im Haus der Knochenhauer. Lübecker Gewicht, gute Ware. Ich kenne nur drei Häuser, die so liefern.“ Er sieht aus dem Fenster. „Ich frage Euch das ein einziges Mal, und ich frage als Freund. Habe ich etwas zu wissen?“",
      ],
      choices: () => [
        {
          id: "gestehen", label: "Die Wahrheit sagen",
          effect: (s) => { learn(s, "aufruhr-gestanden"); changeReputation(s, -6); },
          outcome: () => "Er schließt die Augen. „Danke“, sagt er. „Und jetzt vergesst, dass Ihr es gesagt habt.“ Im Protokoll steht, das Eisen stamme aus Wismar. Du sitzt weiter im Rat, aber Ellerbrok setzt sich nie wieder neben dich. (−6 Ansehen)",
        },
        {
          id: "schwoeren", label: "Schwören, dass du nichts weißt",
          effect: (s) => learn(s, "meineid"),
          outcome: () => "Du schwörst, und deine Stimme ist ganz ruhig. „Gut“, sagt Ellerbrok. „Dann ist das erledigt.“ Du hast in diesem Jahr zweimal geschworen, und beides war dasselbe Messer.",
        },
      ],
    },

    "k4-abschied": {
      from: "alheyd",
      title: "Für das große Pult",
      place: "ohne Ort, in sehr gerader Schrift",
      body: (s) => [
        `${mf(s, "Lieber", "Liebe")} ${s.player.firstName},`,
        "Taleke soll dir das geben, wenn ich nicht mehr widersprechen kann. Die Bücher stimmen bis gestern. Taleke bekommt das große Pult. Sie soll sich Kissen kaufen, es zieht von links.",
        "Im Rückendeckel liegt ein Brief von Bertram, vom Februar 1370. Er hat ihn nie abgeschickt, und ich habe ihn dir verschwiegen, weil ich mich schämte, ihn gelesen zu haben. Es steht kein Name darin. Nur dies: Du hast an meinem Tisch gesessen und mein Salz gegessen, während mein Schiff für dich zum Feind fuhr. Ich habe die Hälfte, die du mir aus der Hand gerissen hast, nie wiederbekommen. Behalte sie. Ich weiß ja, was darauf steht.",
        "Es war also kein Fremder. Es war einer, der bei uns aß. Ich habe überlegt, wie viele das waren. Es sind nicht viele. Sei vorsichtig.",
        has(s, "alheyd-strasse", "alheyd-fenster") ? "Der Kaiser hat übrigens doch gewinkt." : "Ich hätte gern einmal den Kaiser gesehen. Aber es hat wahrscheinlich geregnet.",
      ],
      sign: () => "Alheyd Rode, fünfundvierzig Jahre in diesem Haus",
      choices: () => [
        {
          id: "bertram", label: "Sie neben Bertram in St. Marien begraben", cost: 200,
          effect: (s) => { learn(s, "alheyd-bertram"); changeReputation(s, 2); },
          outcome: () => "Der Küster sagt, das gehe nicht, eine Schreiberin neben einem Kaufherrn. Zweihundert Mark später geht es. Auf dem Stein stehen beide Namen, und Taleke hat den Meißel selbst nachgezogen, weil das R schief war. (+2 Ansehen)",
        },
        {
          id: "beginen", label: "Bei den Beginen, wie sie es einmal wollte",
          effect: (s) => learn(s, "alheyd-beginen"),
          outcome: () => "Die Schwestern singen, und es kommen mehr Leute, als in die kleine Kirche passen: Krämer, Träger, ein Ratsherr, drei Kapitäne. Alle standen irgendwann in ihrem Buch. Keiner von ihnen schuldete ihr noch etwas.",
        },
      ],
    },
  },

  goals: [
    {
      id: "k4-seite", main: true, title: "Auf welcher Seite?",
      text: (s) => (since(s, 1384, 5, 20) ? "In der Stadt gärt es. Man wird dich bald fragen, wo du stehst." : "Hör dich um. Die Handwerker und der Rat werden beide auf dich zukommen."),
      done: chosen,
    },
    {
      id: "k4-armbrust", main: true, title: "Armbrüste für die Wache", visible: (s) => has(s, "seite-rat"),
      text: () => "Liefere zwölf Last Eisen in Lübeck ab, möglichst vor dem 17. September. Eisen kommt aus Stockholm.",
      delivery: { good: "eisen", qty: 12, city: "luebeck", pay: 64, to: "das Zeughaus" },
    },
    {
      id: "k4-kornhaus", main: true, title: "Volle Kornböden", visible: (s) => has(s, "seite-rat"),
      text: () => "Fülle das Kornhaus des Rates mit fünfzig Last Getreide, möglichst vor dem 17. September.",
      delivery: { good: "getreide", qty: 50, city: "luebeck", pay: 18, to: "das Kornhaus" },
    },
    {
      id: "k4-eisen", main: true, title: "Eisen unter Fellen", visible: (s) => has(s, "seite-aufruhr"),
      text: () => "Bring zwölf Last Eisen nach Lübeck, ohne dass jemand fragt. Die Knochenhauer brauchen es vor dem 17. September.",
      delivery: { good: "eisen", qty: 12, city: "luebeck", pay: 50, to: "das Haus der Knochenhauer" },
    },
    {
      id: "k4-zunft", main: true, title: "Brot für die Gassen", visible: (s) => has(s, "seite-aufruhr"),
      text: () => "Wer hungert, hält nicht durch. Bring fünfzig Last Getreide zu den Zunfthäusern.",
      delivery: { good: "getreide", qty: 50, city: "luebeck", pay: 12, to: "die Zunfthäuser" },
    },
    {
      id: "k4-brot", main: true, title: "Billiges Brot", visible: (s) => has(s, "seite-mitte"),
      text: () => "Solange das Brot teuer ist, bleibt die Wut. Gib siebzig Last Getreide unter Preis an die Bäcker, möglichst vor dem 17. September.",
      delivery: { good: "getreide", qty: 70, city: "luebeck", pay: 10, to: "die Bäcker" },
      reward: { text: "+6 Ansehen", give: (s) => changeReputation(s, 6) },
    },
    {
      id: "k4-herbst", main: true, title: "Den Herbst überstehen", visible: chosen,
      text: (s) => (happened(s, "k4-hintertuer") ? "Die Stadt leckt ihre Wunden. Alheyd geht es nicht gut." : "Am 17. September, zu Lambertus, wird sich alles entscheiden."),
      done: (s) => answered(s, "k4-abschied"),
    },
    {
      id: "k4-stiftung", title: "Etwas, das bleibt",
      visible: (s) => answered(s, "k4-pult"),
      text: () => "Eine Stadt, die sich fürchtet, braucht ein gutes Zeichen. Errichte eine Stiftung (unter „Haus & Rat“).",
      done: (s) => s.player.foundations.length > 0,
      reward: { text: "+3 Ansehen", give: (s) => changeReputation(s, 3) },
    },
  ],

  beats: [
    { id: "k4-schrangen", when: (s) => since(s, 1384, 4, 15), run: (s) => deliver(s, "k4-schrangen") },
    { id: "k4-ellerbrok", when: (s) => since(s, 1384, 5, 6), run: (s) => deliver(s, "k4-ellerbrok") },
    { id: "k4-hinrik", when: (s) => since(s, 1384, 5, 27), run: (s) => deliver(s, "k4-hinrik") },
    { id: "k4-roggen", when: (s) => since(s, 1384, 8, 19) && chosen(s) && !done(s, cornGoal(s)), run: (s) => deliver(s, "k4-roggen") },
    {
      id: "k4-vorabend", when: (s) => since(s, 1384, 9, 9) && chosen(s),
      run: (s) => {
        if (!ready(s)) {
          learn(s, "k4-zuspaet");
          changeReputation(s, -5);
          log(s, "warning", "Lambertus steht vor der Tür, und deine Zusage ist noch nicht erfüllt. Man merkt es sich. (−5 Ansehen)");
        }
        deliver(s, has(s, "seite-rat") ? "k4-liste" : has(s, "seite-aufruhr") ? "k4-plan" : "k4-bote");
      },
    },
    {
      id: "k4-hintertuer", when: (s) => since(s, 1384, 9, 17) && happened(s, "k4-vorabend"),
      run: (s) => {
        cue(s, "k4-nacht", { seite: has(s, "seite-rat") ? "rat" : has(s, "seite-aufruhr") ? "aufruhr" : "mitte" });
        log(s, "chronicle", "In Lübeck wird eine Verschwörung der Knochenhauer gegen den Rat aufgedeckt. Die Rädelsführer werden hingerichtet, ihre Häuser eingezogen.");
        deliver(s, "k4-hintertuer");
      },
    },
    { id: "k4-verhoer", when: (s) => since(s, 1384, 10, 5) && has(s, "seite-aufruhr"), run: (s) => deliver(s, "k4-verhoer") },
    {
      id: "k4-abschied", when: (s) => since(s, 1384, 11, 8) && answered(s, "k4-hintertuer"),
      run: (s) => {
        learn(s, "bertrams-brief");
        cue(s, "k4-abschied");
        log(s, "family", "Alheyd Rode ist in der Nacht gestorben, im Sessel am Ofen, die Brille noch auf der Nase.");
        deliver(s, "k4-abschied");
      },
    },
  ],

  onWin: (s) => {
    // Wer früh fertig ist, überspringt die Wochen bis zum großen Tag
    s.day = Math.max(s.day, KAPITEL_4.deadline);
    changeReputation(s, 4);
    cue(s, "k4-ende", { haus: s.player.familyName, klaus: klausLives(s) ? "ja" : "" });
    log(s, "story", "Ein Jahr geht zu Ende, von dem in Lübeck noch die Enkel sprechen werden. (+4 Ansehen)");
  },
  onFail: (s) => {
    cue(s, "k4-verloren", { haus: s.player.familyName });
    log(s, "warning", "Heiligabend 1384. An der Tafel des Rates ist ein Stuhl leer, und es ist deiner.");
  },

  review: (s) => {
    const lines: string[] = [];
    lines.push(has(s, "seite-rat") ? "Du standest auf der Seite des Rates. Der Rat hat gesiegt."
      : has(s, "seite-aufruhr") ? "Du standest auf der Seite der Verlierer. Außer drei Toten weiß es niemand genau."
        : "Du hast Brot gegeben und keine Seite gewählt. Beide haben es dir übel genommen, und beide haben davon gegessen.");
    lines.push(has(s, "klaus-see") ? "Klaus Wulf ist auf See. Es heißt, in Wismar suchen sie Leute, die nichts mehr zu verlieren haben."
      : has(s, "klaus-verbannt") ? "Klaus Wulf lebt, irgendwo hinter dem Holstentor."
        : "Klaus Wulf wurde dreiundzwanzig Jahre alt.");
    lines.push(has(s, "alheyd-bertram") ? "Alheyd liegt neben Bertram. Über das schiefe R hätte sie sich geärgert." : "Alheyd liegt bei den Beginen, und Taleke bringt ihr jeden Sonntag die Neuigkeiten.");
    lines.push("Bertram kannte den Mann, der ihn ruinierte. Er hat an seinem Tisch gesessen.");
    return lines;
  },
};
