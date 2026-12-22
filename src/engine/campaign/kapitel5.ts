// Kapitel 5 „Gottes Freunde“: vom 1. April 1392 bis Martini 1393.
// Achtung: Wer die Kampagne unbefangen spielen will, liest hier nicht weiter.
import { dayNumberOf } from "../calendar";
import type { CityId } from "../data";
import { openTrial } from "../intrigue";
import { cue } from "../scenes";
import { changeReputation } from "../society";
import { book, log, type GameState } from "../state";
import { age, answered, deliver, done, effect, ensure, happened, has, learn, since, sir, tymmeStays } from "./hilfen";
import type { Chapter, Choice } from "./types";

const OSTSEE: CityId[] = ["luebeck", "wismar", "rostock", "stralsund", "danzig", "riga", "reval", "nowgorod", "visby", "stockholm", "skanoer"];
const klausAtSea = (s: GameState) => has(s, "klaus-see", "klaus-verbannt");
const decided = (s: GameState) => has(s, "weg-kampf", "weg-handel");
const found = (s: GameState) => has(s, "zweite-haelfte");
/** Taleke hat ihrem Bruder den Tod verziehen – oder eben nicht */
const talekeCold = (s: GameState) => has(s, "klaus-ausgeliefert", "klaus-verraten");

const STORY = [
  "„Ich war siebzehn und Hausknecht in Danzig. Mein Herr gab mir ein Schiff zu lotsen, bei Nacht, nach Kopenhagen. Ich fand das lustig. Ein Jahr darauf kam ein Mann aus Lübeck in die Diele, mit einem Blatt in der Hand. Sie haben geschrien. Dann haben sie nicht mehr geschrien, das war schlimmer.“",
  "„Mein Herr riss ihm das Blatt weg, aber nur zur Hälfte. Er warf es ins Feuer und ging hinaus, um zu weinen. Ja, er hat geweint. Ich habe es herausgeholt. Ich dachte mir: So etwas ist einmal ein Leben wert.“",
];

export const KAPITEL_5: Chapter = {
  number: 5,
  title: "Gottes Freunde",
  years: "1392–93",
  start: dayNumberOf(1392, 4, 1),
  deadline: dayNumberOf(1393, 11, 11),
  until: "bis Martini",
  opening: "k5-auftakt",
  creditors: {},
  finish: { label: "Kapitel abschließen", note: "Du kennst den Namen. Bis Martini kannst du noch Nebenaufträge erfüllen." },
  tracker: (s) => (found(s) ? "Die Seite ist ganz" : has(s, "weg-kampf") ? "Krieg den Vitalienbrüdern" : has(s, "weg-handel") ? "Ein Geschäft im Dunkeln" : "Seeräuber auf der Ostsee"),
  failText: () => "Martini ist vorbei. Iven Rotermund hat die Ostsee verlassen, und mit ihm die andere Hälfte der Seite.",

  begin: (s) => {
    ensure(s, 6000, 3);
    s.player.rank = Math.max(3, s.player.rank);
    s.player.reputation = Math.max(42, s.player.reputation);
    effect(s, { kind: "vitalien", title: "Vitalienbrüder auf der Ostsee", cities: OSTSEE, goods: [], eqMult: 1, piracy: 3.2, until: dayNumberOf(1398, 4, 1) });
    effect(s, { kind: "belagerung", title: "Stockholm belagert", cities: ["stockholm"], goods: ["getreide", "bier", "salz"], eqMult: 0.45, until: dayNumberOf(1395, 9, 1) });
    effect(s, { kind: "hering", title: "Kein Friede auf Schonen", cities: ["skanoer"], goods: ["hering"], eqMult: 0.45, until: dayNumberOf(1395, 9, 1) });
    if (has(s, "klaus-tot")) learn(s, "taleke-trauer");
    deliver(s, "k5-buch");
  },

  letters: {
    "k5-buch": {
      from: "taleke",
      title: "Drei Schiffe weniger",
      body: (s) => [
        `Taleke Wulf führt das große Buch seit acht Jahren. Sie hat das Kissen gekauft. ${talekeCold(s) ? "Über ihren Bruder spricht sie nie, und wenn du den Raum betrittst, wird ihre Schrift kleiner." : "Wenn sie rechnet, bewegt sie die Lippen, genau wie Alheyd."}`,
        "„In diesem Frühjahr sind vor Gotland vierzehn Schiffe verschwunden. Drei davon hatten Ware von uns an Bord. Die Königin Margarethe belagert Stockholm, Mecklenburg bezahlt Kaperer, damit sie Brot in die Stadt bringen. Sie nennen sich Vitalienbrüder. Unterwegs nehmen sie, was ihnen begegnet.“",
        "„Schick kein Schiff ohne Bewaffnete los. Zehn Mann kosten weniger als eine Ladung Wachs.“ Sie blättert um. „Alheyd hätte gesagt: Seeräuber sind auch nur Kaufleute, die den ersten Teil auslassen.“",
      ],
    },

    "k5-friede": {
      from: "ratsherr",
      title: "Friedeschiffe",
      body: (s) => [
        `Marquard Ellerbrok geht am Stock. „Der Hansetag will Friedeschiffe ausrüsten. Vier Koggen, hundert Mann auf jeder. Stralsund baut sie. Es fehlt an Eisen, es fehlt an Holz und vor allem an Leuten, die nicht heimlich verdienen, solange es Krieg gibt.“`,
        has(s, "aufruhr-gestanden")
          ? "Er sieht dich an. „Ich habe Euch einmal etwas durchgehen lassen. Ich würde gern wissen, dass es richtig war.“"
          : "Er sieht dich an. „Ich frage nicht, ob Ihr dazugehört. Ich frage, ob Ihr helft.“",
        "„Entscheidet Euch nicht heute. Aber entscheidet Euch.“",
      ],
    },

    "k5-angebot": {
      from: "kapitaen",
      title: "Gottes Freunde und aller Welt Feinde",
      place: "Auf See, das genügt",
      body: (s) => [
        `${sir(s)},`,
        klausAtSea(s)
          ? "einer meiner Leute heißt Klaus Wulf und ist der beste Mann am Tau, den ich je hatte. Er sagt, mit Euch könne man reden. Er sagt auch, Ihr hättet einmal Eure Hintertür aufgemacht. Das zählt bei uns."
          : "Ihr habt drei Schiffe verloren und ich habe drei gewonnen. Das ist kein guter Anfang, aber es ist einer.",
        "Stockholm hungert. Bringt vierzig Last Getreide und zwanzig Last Bier hinein, und Ihr bekommt mehr dafür, als irgendein Kaufmann zahlt. Meine Leute werden wegsehen. Und ich habe noch etwas, das Euch gehört. Ein halbes Blatt Papier, angesengt. Ich habe es vor sehr langer Zeit aus einem Kamin gezogen.",
        "Schreibt mir Ja, und wir handeln. Schreibt mir nichts, und wir begegnen uns anders.",
      ],
      sign: () => "Iven Rotermund, Hauptmann",
      choices: () => [
        {
          id: "handel", label: "Ja schreiben und mit ihm handeln",
          effect: (s) => learn(s, "weg-handel"),
          outcome: () => "Taleke liest deine Antwort, bevor sie sie siegelt. „Wenn das jemand findet“, sagt sie, „brauchst du keinen Kaufmann mehr, sondern einen Priester.“ Dann drückt sie das Siegel fest hinein.",
        },
        {
          id: "kampf", label: "Den Brief zu Ellerbrok bringen und Friedeschiffe ausrüsten",
          effect: (s) => { learn(s, "weg-kampf"); changeReputation(s, 4); },
          outcome: () => "Ellerbrok liest und pfeift durch die Zähne. „Lebend“, sagst du. „Ich brauche ihn lebend.“ – „Das“, antwortet er, „wird den Hauptleuten nicht gefallen. Aber wenn Ihr das Eisen bezahlt, dürft Ihr Wünsche haben.“ (+4 Ansehen)",
        },
      ],
    },

    "k5-papier": {
      from: "grevenrade",
      title: "Ein altes Blatt",
      place: "Danzig, zu Mariä Heimsuchung 1392",
      body: () => [
        "Mein liebes Kind,",
        "ich werde alt, und alte Männer räumen auf. Unter den Vitalienbrüdern ist ein gewisser Rotermund, der früher in meinem Hause diente und mich bestohlen hat. Er bietet jetzt überall ein angesengtes Blatt an und erzählt Schauergeschichten dazu.",
        "Falls es dir begegnet: Kauf es, ganz gleich zu welchem Preis, und schick es mir ungelesen. Ich zahle dir tausend Mark. Es ist nichts Wichtiges. Nur eine Jugendsünde.",
      ],
      sign: () => "Dein Lambert Grevenrade",
      choices: () => [
        {
          id: "zusagen", label: "Zusagen und den Vorschuss nehmen (+300 Mark)",
          effect: (s) => { learn(s, "papier-versprochen"); book(s, "sonstiges", 300); },
          outcome: () => "Du schreibst: Selbstverständlich. Taleke streut Sand auf die Tinte. „Tausend Mark“, sagt sie. „Für nichts Wichtiges.“",
        },
        {
          id: "fragen", label: "Zurückfragen, woher er davon weiß",
          effect: (s) => learn(s, "papier-gefragt"),
          outcome: () => "Die Antwort kommt ungewöhnlich schnell. Man höre so manches, schreibt er. Die Schrift ist zittrig, und zum ersten Mal fehlt das „liebes Kind“.",
        },
        {
          id: "schweigen", label: "Nicht antworten",
          effect: (s) => learn(s, "papier-schweigen"),
          outcome: () => "Du legst den Brief zu den anderen aus Danzig. Taleke zählt sie. „Einundzwanzig Briefe in zweiundzwanzig Jahren“, sagt sie. „Und jeder kam, wenn etwas schiefging. Als hätte er ein Fenster in dieses Haus.“",
        },
      ],
    },

    "k5-tymme": {
      from: "tymme",
      title: "Die letzte Fahrt",
      body: (s) => tymmeStays(s)
        ? [
          "Tymme Quast legt den Schlüssel der Schiffskiste auf dein Pult. Sein Bart ist weiß. „Meine Augen“, sagt er. „Gestern habe ich eine Boje gegrüßt.“",
          "„Vierunddreißig Jahre auf diesem Schiff. Ich habe es einmal falsch gesteuert, und davon hatte jeder in diesem Haus etwas. Wenn es je zu einem Gericht kommt: Ich sage aus. Schreibt es auf, solange ich noch weiß, wo ich unterschreibe.“",
        ]
        : [
          "Der alte Mann an der Tür muss sich am Rahmen festhalten. Du hast ihn vor zwei Jahrzehnten entlassen. „Ich will nichts“, sagt Tymme Quast. „Nur etwas loswerden.“",
          "„Der Lotse von damals, der Junge mit dem hellen Haar. Er ist jetzt Hauptmann bei den Vitalienbrüdern. Ich habe ihn in Visby gesehen, er hat mir ein Bier bezahlt. Wenn Ihr mich je als Zeugen braucht, ich sage aus. Es ist das Einzige, was ich Euch noch schulde.“",
        ],
      choices: () => [
        {
          id: "bleiben", label: "Ihm eine Kammer im Haus geben", cost: 100,
          effect: (s) => { learn(s, "tymme-kammer"); learn(s, "tymme-zeuge"); changeReputation(s, 2); },
          outcome: () => "Er bekommt die Kammer zum Hafen hinaus. Jeden Morgen sitzt er am Fenster und sagt Taleke, welches Schiff einläuft. Er irrt sich fast immer, und sie trägt trotzdem alles ein. (+2 Ansehen)",
        },
        {
          id: "aussage", label: "Seine Aussage aufschreiben und ihn verabschieden",
          effect: (s) => learn(s, "tymme-zeuge"),
          outcome: () => "Er diktiert langsam und lässt nichts aus, auch die hundert Mark nicht. Dann macht er sein Zeichen darunter, einen kleinen Anker. Draußen bleibt er noch lange stehen und sieht auf den Fluss.",
        },
      ],
    },

    "k5-verdacht": {
      from: "stenvort",
      title: "Ein Nachbar meldet sich",
      body: (s) => has(s, "stenvort-partner", "stenvort-vergleich")
        ? [
          "Hermen Stenvort hustet in ein Tuch, bevor er spricht. „Mich hat einer besucht. Er wollte wissen, ob ich vor dem Rat bezeugen würde, dass Eure Schiffe nach Stockholm fahren.“",
          "„Er bot gutes Geld. Er kam aus Danzig, glaube ich, er sagte Weichsel wie einer, der daran wohnt.“ Er steckt das Tuch ein. „Ich habe gesagt, meine Augen seien schlecht. Das stimmt sogar. Seht Euch vor.“",
        ]
        : [
          "Hermen Stenvort hustet in ein Tuch, bevor er spricht. „Ich bin aus Höflichkeit hier. Ich habe heute vor dem Rat ausgesagt, dass Eure Schiffe Korn nach Stockholm bringen.“",
          "„Man hat mich dafür bezahlt. Einer aus Danzig. Früher hätte ich Euch das nicht gesagt.“ Er steht mühsam auf. „Ich werde wohl alt.“",
        ],
    },

    "k5-kajuete": {
      from: "kapitaen",
      title: "In der Kajüte",
      body: (s) => [
        `Iven Rotermund schenkt dir aus einem Kelch ein, der einmal in einer Kirche stand. Sein Haar ist immer noch hell. „Ihr habt Wort gehalten. Stockholm hat gegessen.“${klausAtSea(s) ? " Hinter ihm lehnt ein breiter Mann mit einer Narbe an der Seite. Klaus Wulf nickt dir zu, und mehr braucht es nicht." : ""}`,
        ...STORY,
        `Er legt das angesengte Blatt auf den Tisch und hält den Finger darauf. „${klausAtSea(s) ? "Klaus sagt, ich soll es Euch schenken. Klaus ist ein guter Mensch. Ich nicht. Zweihundert Mark" : "Fünfhundert Mark"}. Oder Euer Wort, dass Ihr für mich sprecht, wenn sie mich eines Tages haben. Sie werden mich haben.“`,
      ],
      choices: (s): Choice[] => [
        {
          id: "zahlen", label: "Das Blatt kaufen", cost: klausAtSea(s) ? 200 : 500,
          effect: (x) => { learn(x, "zweite-haelfte"); learn(x, "iven-lebt"); cue(x, "k5-seite"); },
          outcome: () => "Er zählt nicht nach. „Geld ist ehrlich“, sagt er. „Es verspricht nichts.“ Als dein Boot ablegt, steht er am Heck und winkt wie ein Junge.",
        },
        {
          id: "wort", label: "Ihm dein Wort geben",
          effect: (x) => { learn(x, "zweite-haelfte"); learn(x, "iven-lebt"); learn(x, "iven-wort"); cue(x, "k5-seite"); },
          outcome: () => "Er sieht dich lange an, dann nimmt er den Finger vom Papier. „Ihr seid der Zweite, der mir je sein Wort gibt“, sagt er. „Der Erste hat es ins Feuer geworfen.“",
        },
      ],
    },

    "k5-kerker": {
      from: "kapitaen",
      title: "Unter dem Stadttor",
      body: (s) => [
        `Sie haben ihn vor Hiddensee gefasst, nach sechs Stunden. Iven Rotermund sitzt im Stroh, als wäre es ein Lehnstuhl.${klausAtSea(s) ? " „Euer Klaus ist entkommen“, sagt er zur Begrüßung. „Ich dachte, das wollt Ihr zuerst hören.“" : " „Ihr habt mir nicht geantwortet“, sagt er. „Das war auch eine Antwort.“"}`,
        ...STORY,
        "Er zieht den linken Stiefel aus und holt ein angesengtes Blatt aus der Sohle. „Morgen früh wollen sie mich köpfen. Das Papier bekommt Ihr so oder so, ich kann es ja nicht mitnehmen. Aber vielleicht fällt Euch noch etwas ein.“",
      ],
      choices: (): Choice[] => [
        {
          id: "retten", label: "Seine Begnadigung erwirken", cost: 500,
          effect: (x) => { learn(x, "zweite-haelfte"); learn(x, "iven-lebt"); changeReputation(x, -3); cue(x, "k5-seite"); },
          outcome: () => "Fünfhundert Mark und ein Gespräch mit dem Stralsunder Rat, an das sich später keiner erinnert. Am Morgen ist die Zelle leer. Auf dem Stroh liegt der zweite Stiefel. (−3 Ansehen)",
        },
        {
          id: "urteil", label: "Dem Urteil seinen Lauf lassen",
          effect: (x) => { learn(x, "zweite-haelfte"); learn(x, "iven-tot"); changeReputation(x, 3); cue(x, "k5-seite"); },
          outcome: () => "„Dachte ich mir“, sagt er freundlich. Du stehst am nächsten Morgen nicht in der Menge. Aber du hörst sie, und du hörst, wann sie still wird. (+3 Ansehen)",
        },
      ],
    },

    "k5-name": {
      from: "taleke",
      title: "Zwei Hälften",
      body: (s) => [
        has(s, "seite-weg")
          ? "Taleke geht zum Schrank und holt ein Blatt in Alheyds Schrift. „Die halbe Seite, die du damals in Danzig gelassen hast. Sie hat sie abgezeichnet, bevor du abgereist bist, jeden Riss. Sie wollte dich nicht kränken.“ Sie schiebt beide zusammen. Es passt."
          : "Taleke wischt das Pult ab, bevor sie die beiden Hälften aneinanderlegt. Es passt, Faser an Faser, nur am Rand fehlt ein Stück, das verbrannt ist.",
        "Zwei Striche. Der Balken unten. Darunter Bertrams Schrift, jetzt vollständig: „… auf Geheiß dessen, der mein Freund war, Lambert Grevenrade.“",
        `Es ist sehr still. „Der Wechsel in deinem ersten Jahr“, sagt Taleke. „${has(s, "grevenrade-korn") ? "Das Korn im Hungerjahr. " : ""}Die Briefe, immer wenn etwas brannte. Er hatte kein Fenster in dieses Haus. Er hatte ein schlechtes Gewissen.“`,
        "„Er ist einer der mächtigsten Männer an der Ostsee. Und wir haben ein halb verbranntes Blatt Papier.“",
      ],
      choices: (s): Choice[] => [
        {
          id: "warten", label: "„Wir warten, bis man uns glauben muss.“",
          effect: (x) => learn(x, "wissen-geheim"),
          outcome: () => "Taleke legt die Seite zwischen zwei Deckel und schreibt auf den Rücken: Salz, 1368. „Das liest nie jemand“, sagt sie. Es klingt nach Alheyd.",
        },
        {
          id: "schreiben", label: "Ihm einen leeren Bogen mit seiner Hausmarke schicken",
          effect: (x) => learn(x, "wissen-gezeigt"),
          outcome: () => `Du zeichnest zwei Striche und den Balken unten, sonst nichts. Drei Wochen später kommt ein Paket aus Danzig. Darin liegt ${has(s, "seite-weg") ? "Bertrams halbe Seite, das Original" : "Bertrams Taschenmesser mit seinem Namen"}. Kein Brief.`,
        },
      ],
    },
  },

  goals: [
    {
      id: "k5-weg", main: true, title: "Freund oder Feind",
      text: () => "Die Vitalienbrüder beherrschen die See. Früher oder später musst du dich zu ihnen verhalten.",
      done: decided,
    },
    {
      id: "k5-eisen", main: true, title: "Eisen für die Friedeschiffe", visible: (s) => has(s, "weg-kampf"),
      text: () => "Liefere fünfzehn Last Eisen nach Stralsund. Es kommt aus Stockholm, falls du noch hineinkommst, sonst kauf es in den Städten zusammen.",
      delivery: { good: "eisen", qty: 15, city: "stralsund", pay: 66, to: "die Werft in Stralsund" },
    },
    {
      id: "k5-holz", main: true, title: "Holz und Teer für vier Koggen", visible: (s) => has(s, "weg-kampf"),
      text: () => "Liefere vierzig Last Holz und Teer nach Stralsund, am besten aus Danzig oder Riga.",
      delivery: { good: "holz", qty: 40, city: "stralsund", pay: 14, to: "die Werft in Stralsund" },
    },
    {
      id: "k5-korn", main: true, title: "Brot für Stockholm", visible: (s) => has(s, "weg-handel"),
      text: () => "Bring vierzig Last Getreide in das belagerte Stockholm. Von Dezember bis März ist der Hafen zugefroren.",
      delivery: { good: "getreide", qty: 40, city: "stockholm", pay: 42, to: "die Stadt Stockholm" },
    },
    {
      id: "k5-bier", main: true, title: "Bier für Stockholm", visible: (s) => has(s, "weg-handel"),
      text: () => "Bring zwanzig Last Bier in das belagerte Stockholm.",
      delivery: { good: "bier", qty: 20, city: "stockholm", pay: 52, to: "die Stadt Stockholm" },
    },
    {
      id: "k5-haelfte", main: true, title: "Die andere Hälfte", visible: decided,
      text: (s) => has(s, "weg-kampf")
        ? "Iven Rotermund besitzt die andere Hälfte von Bertrams Seite. Wenn die Friedeschiffe auslaufen, werden sie ihn finden."
        : "Iven Rotermund besitzt die andere Hälfte von Bertrams Seite. Halte dein Wort, dann hält er seines.",
      done: (s) => answered(s, "k5-name"),
      reward: { text: "+4 Ansehen", give: (s) => changeReputation(s, 4) },
    },
    {
      id: "k5-wache", title: "Zwanzig Mann mit Spießen",
      visible: (s) => answered(s, "k5-buch"),
      text: () => "Heuere insgesamt zwanzig Bewaffnete für deine Schiffe an (im Hafen beim jeweiligen Schiff).",
      progress: (s) => ({ value: Math.min(20, s.ships.reduce((a, x) => a + x.guards, 0)), target: 20, unit: "Mann" }),
      done: (s) => s.ships.reduce((a, x) => a + x.guards, 0) >= 20,
      reward: { text: "+3 Ansehen", give: (s) => changeReputation(s, 3) },
    },
    {
      id: "k5-bergen", title: "Bergen brennt",
      visible: (s) => since(s, 1393, 5, 1),
      text: () => "Die Vitalienbrüder haben Bergen geplündert. Bring dreißig Last Getreide zur Deutschen Brücke, sobald der Hafen wieder offen ist.",
      delivery: { good: "getreide", qty: 30, city: "bergen", pay: 30, to: "die Kaufleute der Deutschen Brücke" },
      reward: { text: "+5 Ansehen", give: (s) => { changeReputation(s, 5); learn(s, "bergen-geholfen"); } },
    },
  ],

  beats: [
    { id: "k5-friede", when: (s) => since(s, 1392, 4, 15), run: (s) => deliver(s, "k5-friede") },
    { id: "k5-angebot", when: (s) => since(s, 1392, 5, 10), run: (s) => deliver(s, "k5-angebot") },
    {
      id: "k5-verdacht", when: (s) => has(s, "weg-handel") && (done(s, "k5-korn") || done(s, "k5-bier")),
      run: (s) => {
        if (!has(s, "stenvort-partner", "stenvort-vergleich")) openTrial(s, "Handel mit den Vitalienbrüdern", 1);
        deliver(s, "k5-verdacht");
      },
    },
    {
      id: "k5-kajuete", when: (s) => since(s, 1392, 8, 10) && done(s, "k5-korn") && done(s, "k5-bier"),
      run: (s) => { cue(s, "k5-blockade"); deliver(s, "k5-kajuete"); },
    },
    {
      id: "k5-flotte", instant: true, when: (s) => done(s, "k5-eisen") && done(s, "k5-holz"),
      run: (s) => { s.campaign!.tally!.flotte = s.day; log(s, "news", "In Stralsund werden die Friedeschiffe zu Wasser gelassen. In drei Wochen laufen sie aus."); },
    },
    {
      id: "k5-kerker", when: (s) => since(s, 1392, 8, 10) && happened(s, "k5-flotte") && s.day - (s.campaign!.tally?.flotte ?? s.day) >= 21,
      run: (s) => {
        cue(s, "k5-schlacht");
        effect(s, { kind: "vitalien", title: "Vitalienbrüder auf der Ostsee", cities: OSTSEE, goods: [], eqMult: 1, piracy: 1.6, until: dayNumberOf(1398, 4, 1) });
        log(s, "news", "Die Friedeschiffe haben vor Hiddensee drei Schiffe der Vitalienbrüder genommen. Die See wird etwas sicherer.");
        deliver(s, "k5-kerker");
      },
    },
    { id: "k5-name", when: (s) => found(s) && answered(s, has(s, "weg-kampf") ? "k5-kerker" : "k5-kajuete"), run: (s) => deliver(s, "k5-name") },
    { id: "k5-papier", when: (s) => since(s, 1392, 7, 1) && !found(s), run: (s) => deliver(s, "k5-papier") },
    { id: "k5-tymme", when: (s) => since(s, 1393, 1, 12) || (found(s) && age(s, "k5-name") >= 7), run: (s) => deliver(s, "k5-tymme") },
  ],

  onWin: (s) => {
    changeReputation(s, 3);
    // Wer früh fertig ist, bekommt Tymmes Aussage noch auf den Weg
    learn(s, "tymme-zeuge");
    cue(s, "k5-ende", { haus: s.player.familyName });
    log(s, "story", "Bertrams Seite ist wieder ganz. Der Name darauf lautet Lambert Grevenrade. (+3 Ansehen)");
  },
  onFail: (s) => {
    cue(s, "k5-verloren", { haus: s.player.familyName });
    log(s, "warning", "Iven Rotermund ist mit seinen Leuten nach Westen gesegelt. Die andere Hälfte der Seite ist fort.");
  },

  review: (s) => {
    const lines: string[] = [];
    lines.push(has(s, "weg-kampf") ? "Du hast die Friedeschiffe bezahlt. In Stralsund heißt eine Kogge nach dir." : "Stockholm hat ein Jahr länger durchgehalten, mit deinem Korn. In keiner Chronik steht, woher es kam.");
    lines.push(has(s, "iven-tot") ? "Iven Rotermund ging pfeifend zum Richtplatz." : has(s, "iven-wort") ? "Iven Rotermund ist auf See, und er hat dein Wort." : "Iven Rotermund ist auf See.");
    if (has(s, "papier-versprochen")) lines.push(`Lambert Grevenrade wartet auf ein Blatt, das du ihm versprochen hast. Er wird lange warten.`);
    lines.push("Der Mann, der Bertram ruinierte, hat dir zweiundzwanzig Jahre lang Briefe geschrieben. Jeder begann mit: Mein liebes Kind.");
    return lines;
  },
};
