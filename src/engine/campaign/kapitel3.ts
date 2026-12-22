// Kapitel 3 „Der Kaiser kommt“: vom 1. April bis zum 19. Oktober 1375.
// Achtung: Wer die Kampagne unbefangen spielen will, liest hier nicht weiter.
import { dayNumberOf } from "../calendar";
import { nextRandom } from "../rng";
import { cue } from "../scenes";
import { changeReputation } from "../society";
import { book, log, type GameState } from "../state";
import { answered, deliver, done, ensure, grudge, has, learn, mf, since, sir } from "./hilfen";
import type { Chapter, Choice } from "./types";

const delivered = (s: GameState, id: string) => s.campaign!.delivered?.[id] ?? 0;
const give = (s: GameState, id: string, by: number) => {
  (s.campaign!.delivered ??= {})[id] = Math.max(0, delivered(s, id) + by);
};
const allDelivered = (s: GameState) => ["k3-wein", "k3-tuch", "k3-pelze"].every((g) => done(s, g));

export const KAPITEL_3: Chapter = {
  number: 3,
  title: "Der Kaiser kommt",
  years: "1375",
  start: dayNumberOf(1375, 4, 1),
  deadline: dayNumberOf(1375, 10, 19),
  until: "bis der Kaiser kommt",
  opening: "k3-auftakt",
  creditors: {},
  finish: { label: "Den Kaiser empfangen", note: "Alles liegt bereit. Bis zum 19. Oktober kannst du noch Nebenaufträge erfüllen, dann reitet er ein." },
  tracker: (s) => (allDelivered(s) ? "Alles ist geliefert" : "Lieferungen für den Rat"),
  failText: () => "Der Kaiser reitet ein, und die Tafel ist halb leer. Der Rat hat den Rest bei Hermen Stenvort gekauft, zum doppelten Preis und auf deine Rechnung.",

  begin: (s) => {
    ensure(s, 2500, 2);
    deliver(s, "k3-auftrag");
  },

  letters: {
    "k3-auftrag": {
      from: "ratsherr",
      title: "Seit zweihundert Jahren nicht",
      body: (s) => [
        `„${sir(s)}, macht bitte die Tür zu.“ Marquard Ellerbrok sieht aus, als hätte er schlecht geschlafen. „Kaiser Karl kommt nach Lübeck. Im Oktober, mit der Kaiserin und achthundert Pferden. Seit Barbarossa war kein Kaiser mehr hier.“`,
        "„Der Rat richtet das Fest aus, und der Rat hat keinen Wein. Ich brauche zwanzig Last Wein, fünfzehn Last Tuch und sechs Last Pelze, hier in Lübeck, bis zum 19. Oktober. Wir zahlen bei Lieferung, und wir zahlen anständig.“",
        "„Wein findet Ihr in Bremen und Brügge, Tuch in Brügge, Pelze in Nowgorod oder Reval. Ich habe Euch vorgeschlagen, weil Eure Tonnen seit zwei Jahren das rechte Maß haben. Blamiert mich nicht.“",
      ],
    },

    "k3-tafel": {
      from: "ratsherr",
      title: "Wer am Tisch sitzt",
      body: (s) => [
        "Ellerbrok bleibt nach der Messe neben dir stehen. „Ihr beliefert die Tafel. Schön. Aber sitzen werdet Ihr daran nicht. Dort sitzt die Zirkelgesellschaft.“",
        s.player.rank >= 2
          ? "Dann lächelt er. „Verzeiht, das war ein alter Scherz unter uns. Ihr gehört ja dazu.“"
          : `„Man nimmt nur auf, wer Vermögen hat, einen guten Namen und ${s.player.spouse ? "ein geordnetes Haus. Letzteres habt Ihr" : "ein Ehebett. Verzeiht, so steht es nicht in den Statuten, aber so ist es"}. Seht in den Büchern nach, was Euch noch fehlt. Der Kaiser spricht nur mit denen, die er sehen kann.“`,
      ],
    },

    "k3-magister": {
      from: "magister",
      title: "Der Mann mit den Augengläsern",
      body: () => [
        "Er trägt zwei runde Gläser auf der Nase und betrachtet dein Haus, als wollte er es ins Lateinische übersetzen. „Magister Wenzel, Kanzlei Seiner Majestät. Ich reise voraus und zähle Betten. In diesem hier würde ich gern schlafen.“",
        "Beim Wein erzählt er, dass die Kanzlei alles aufhebt. Jeden Brief, jede Klage. „Sogar vom Dänenkönig, als er im Exil am Hof saß und Geld brauchte. Der Mann hat uns kistenweise Rechnungen dagelassen. Kein Mensch liest das. Ich lese es.“",
      ],
      choices: () => [
        {
          id: "gast", label: "Ihn als Gast aufnehmen", cost: 80,
          effect: (s) => learn(s, "magister-gast"),
          outcome: () => "Er bleibt fünf Wochen. Er isst wie ein Fuhrmann, bringt Taleke das Griechische bei und streitet mit Alheyd über Kommas. Beim Abschied fragt er, ob es etwas gebe, das du gern wüsstest.",
        },
        {
          id: "geld", label: "Ihm Geld für einen Blick in die Rechnungen bieten", cost: 200,
          effect: (s) => learn(s, "magister-gekauft"),
          outcome: () => "Er nimmt die Gläser ab und putzt sie. „So direkt fragt man bei uns nicht. Man fragt erst nach dem Wetter.“ Er steckt den Beutel ein. „Dänemark, Herbst 1368. Ich schreibe Euch.“",
        },
        {
          id: "wirtshaus", label: "Ihm ein gutes Wirtshaus empfehlen",
          outcome: () => "„Ah“, sagt er und klappt sein Büchlein zu. Du siehst noch, wie er darin etwas durchstreicht.",
        },
      ],
    },

    "k3-stenvort": {
      from: "stenvort",
      title: "Ein vernünftiger Vorschlag",
      body: (s) => [
        `Hermen Stenvort setzt sich diesmal. Er ist dünner geworden. „Ich habe acht Last Rheinwein im Keller, und ${has(s, "stenvort-beleidigt", "stenvort-verklagt") ? "ich weiß, dass Ihr lieber Essig trinken würdet, als bei mir zu kaufen" : "ich höre, Euch läuft die Zeit davon"}.“`,
        "„Ich gebe sie Euch. Kein Geld. Ihr nennt vor dem Rat nur beide Namen, Euren und meinen. Ich bin nicht mehr jung, und ich möchte, dass man an meinem Grab etwas anderes sagt als Zinsen.“",
      ],
      choices: () => [
        {
          id: "teilen", label: "Den Auftrag mit ihm teilen (8 Last Wein)",
          effect: (s) => { learn(s, "stenvort-partner"); grudge(s, "Stenvort", -60); give(s, "k3-wein", 8); },
          outcome: () => "Ihr rollt die Fässer gemeinsam ins Rathaus. Die Leute bleiben stehen und staunen. „Seht nur hin“, murmelt Stenvort. „Es ist nur Wein.“ Aber er geht aufrechter als sonst.",
        },
        {
          id: "ablehnen", label: "„Meinen Namen stelle ich nicht neben Euren.“",
          effect: (s) => { learn(s, "stenvort-abgewiesen"); grudge(s, "Stenvort", 25); changeReputation(s, 1); },
          outcome: () => "Er nickt langsam. „Nein“, sagt er. „Das täte ich an Eurer Stelle wohl auch nicht.“ Es ist das erste Mal, dass er dir leidtut, und es dauert nicht lange. (+1 Ansehen)",
        },
      ],
    },

    "k3-klaus": {
      from: "geseke",
      title: "Ein Messer und eine Schürze",
      body: (s) => has(s, "geseke-betrogen")
        ? [
          "Geseke Wulf steht in deiner Diele, zum ersten Mal seit fünf Jahren. Sie sieht an dir vorbei. „Ich wäre nicht gekommen. Taleke hat gesagt, ich soll.“",
          "„Klaus ist vierzehn. Die Knochenhauer nehmen ihn als Lehrjungen, aber sie wollen sechzig Mark Lehrgeld. Für das Geld, das Ihr mir schuldet, hätte er zweimal Meister werden können.“",
        ]
        : [
          "Geseke Wulf schiebt einen langen Jungen durch die Tür, der nicht weiß, wohin mit seinen Händen. „Klaus. Vierzehn. Zum Seildrehen fehlt ihm die Geduld, aber stark ist er.“",
          "„Die Knochenhauer nehmen ihn, für sechzig Mark Lehrgeld. Ich habe vierzig. Ich bitte nicht gern, das wisst Ihr.“",
        ],
      choices: (s): Choice[] => [
        {
          id: "zahlen", label: "Das Lehrgeld bezahlen", cost: 60,
          effect: (x) => { learn(x, "klaus-lehre"); changeReputation(x, 2); },
          outcome: () => has(s, "geseke-betrogen")
            ? "Sie nimmt das Geld und zählt es. „Das macht nichts gut“, sagt sie. Der Junge aber dreht sich an der Tür noch einmal um und grüßt. (+2 Ansehen)"
            : "Klaus wird so rot wie seine künftige Schürze. Zu Weihnachten liegt ein Schinken vor der Tür, etwas schief geschnitten. (+2 Ansehen)",
        },
        {
          id: "nein", label: "Ablehnen",
          effect: (x) => learn(x, "klaus-abgewiesen"),
          outcome: () => "„Dann trägt er eben Hälften, bis er es verdient hat“, sagt Geseke. Der Junge sieht dich an, lange und ohne Zorn. Er merkt sich nur dein Gesicht.",
        },
      ],
    },

    "k3-pelze": {
      from: "alheyd",
      title: "Zobel mit langen Ohren",
      body: () => [
        "Alheyd hält einen Zobel ans Fenster und bläst in den Pelz. Darunter ist er weiß. „Kaninchen“, sagt sie. „Gefärbt. Zwei Last davon, mitten zwischen den guten. Irgendwer in Nowgorod lacht gerade sehr.“",
        "„Sie liegen schon im Rathaus. Bis jetzt hat keiner hineingeblasen.“",
      ],
      choices: () => [
        {
          id: "zugeben", label: "Zu Ellerbrok gehen und es zugeben",
          effect: (s) => { learn(s, "pelze-ehrlich"); give(s, "k3-pelze", -2); s.campaign!.goals = s.campaign!.goals.filter((g) => g !== "k3-pelze"); changeReputation(s, 4); },
          outcome: () => "Ellerbrok wird blass, dann lacht er, bis ihm die Kappe rutscht. „Kaninchen für die Kaiserin!“ Er lässt die zwei Last zurückbringen. „Besorgt neue. Und erzählt das niemandem. Ich mache es.“ (+4 Ansehen, zwei Last Pelze fehlen wieder)",
        },
        {
          id: "ersetzen", label: "Still neue Pelze kaufen lassen", cost: 420,
          effect: (s) => learn(s, "pelze-ersetzt"),
          outcome: () => "Ein Kürschner in der Hüxstraße hilft, für Geld und noch mehr Geld. In der Nacht werden die Ballen getauscht. Alheyd bucht es unter „Kaninchen, einmalig“.",
        },
        {
          id: "schweigen", label: "Hoffen, dass es niemand merkt",
          effect: (s) => {
            learn(s, "pelze-schwindel");
            if (nextRandom(s) < 0.5) { learn(s, "pelze-entdeckt"); changeReputation(s, -8); }
          },
          outcome: (s) => has(s, "pelze-entdeckt")
            ? "Es regnet am nächsten Sonntag. Der Mantel eines Ratsdieners färbt ihm den Hals schwarz bis zu den Ohren. In den Schenken heißt dein Haus jetzt der Hasenstall. (−8 Ansehen)"
            : "Es bleibt trocken in diesem Herbst. Du siehst trotzdem jeden Morgen zuerst zum Himmel.",
        },
      ],
    },

    "k3-fenster": {
      from: "alheyd",
      title: "Ein Platz am Fenster",
      body: () => [
        "„Ich habe noch nie um etwas gebeten“, sagt Alheyd, und das stimmt. „In der Breiten Straße vermieten sie Fenster für den Einzug. Es ist eine Schande, was sie verlangen.“",
        "Sie ordnet Federn, die schon geordnet sind. „Bertram und ich wollten einmal nach Prag. Den Kaiser sehen. Es kam immer ein Schiff dazwischen.“",
      ],
      choices: () => [
        {
          id: "fenster", label: "Das beste Fenster der Straße mieten", cost: 90,
          effect: (s) => learn(s, "alheyd-fenster"),
          outcome: () => "Es ist ein Eckfenster mit Kissen. Sie sagt, das sei Verschwendung, und probiert drei Tage vorher schon einmal, wie man darin sitzt.",
        },
        {
          id: "strasse", label: "„Wir stellen uns zusammen an die Straße.“",
          effect: (s) => learn(s, "alheyd-strasse"),
          outcome: () => "„In das Gedränge?“, fragt sie. „In meinem Alter?“ Am nächsten Tag hat sie ihre guten Schuhe zum Schuster gebracht.",
        },
        {
          id: "arbeit", label: "„An dem Tag brauche ich dich hier.“",
          effect: (s) => learn(s, "alheyd-kaiser-nein"),
          outcome: () => "„Natürlich“, sagt sie. „Einer muss ja schreiben, was es gekostet hat.“ Danach ist sie sehr still, und sie verschreibt sich zweimal.",
        },
      ],
    },

    "k3-register": {
      from: "magister",
      title: "Eine Rechnung aus Kopenhagen",
      place: "Prag, am Tage des heiligen Wenzel 1375",
      body: (s) => [
        has(s, "magister-gast") ? "Lieber Gastfreund," : `Sehr geehrte${mf(s, "r Herr", " Frau")} ${s.player.familyName},`,
        "ich habe gefunden, was ich nicht finden sollte. Eine Rechnung des dänischen Kämmerers, Oktober 1368: vierzig Last Roggen, geliefert von einem Schiff aus Lübeck, bezahlt nicht an den Schiffer und nicht an den Eigner. Bezahlt mit einem Wechsel, einzulösen in Lübeck, beim Wechsler am Kohlmarkt.",
        has(s, "grevenrade-gefallen")
          ? "Der Name des Empfängers ist mit einem Messer ausgeschabt. Aber wer über Jahre denselben Wechsler benutzt, hinterlässt dort Spuren. Fragt Euch, wer in Eurem Leben schon einmal einen Wechsel am Kohlmarkt ausgestellt hat."
          : "Der Name des Empfängers ist mit einem Messer ausgeschabt. Sehr sorgfältig, von einem, der Zeit hatte und sich in Kanzleien auskennt.",
      ],
      sign: () => "Wenzel, der zu viel liest",
    },

    "k3-wunsch": {
      from: "magister",
      title: "Was wünscht das Haus?",
      body: (s) => [
        `Magister Wenzel ist zurück, diesmal in Rot. „Zwanzig Last Wein, und keine davon sauer. Seine Majestät pflegt sich erkenntlich zu zeigen. Leise, damit es nicht Mode wird.“`,
        `Er legt ein leeres Pergament auf den Tisch, unten hängt schon das Siegel. „Schreibt nichts Unbescheidenes. Was wünscht das Haus ${s.player.familyName}?“`,
      ],
      choices: (s): Choice[] => [
        {
          id: "silber", label: "Einen Freibrief für den Handel (+900 Mark)",
          effect: (x) => { learn(x, "kaiser-freibrief"); book(x, "sonstiges", 900); },
          outcome: () => "Der Freibrief ist in einer Woche dreimal weiterverkauft und am Ende neunhundert Mark wert. „So macht man das bei Euch?“, fragt Wenzel. Er klingt beinahe neidisch.",
        },
        {
          id: "ehre", label: "Bertrams guten Namen",
          effect: (x) => { learn(x, "bertram-ehre"); changeReputation(x, 6); },
          outcome: () => `Er schreibt es selbst: Bertram ${s.player.familyName} sei allezeit ein treuer und unbescholtener Kaufmann gewesen. Alheyd liest es zweimal. Dann geht sie nach nebenan, und man hört eine Weile nichts. (+6 Ansehen)`,
        },
        {
          id: "abschrift", label: "Eine beglaubigte Abschrift der dänischen Rechnung",
          effect: (x) => learn(x, "kanzlei-abschrift"),
          outcome: () => has(s, "magister-gast", "magister-gekauft")
            ? "„Das wird Euch keinen Pfennig bringen“, sagt Wenzel und siegelt. „Aber vor Gericht wiegt es mehr als ein Schiff.“ Du legst das Blatt zu der halben Seite."
            : "„Von welcher Rechnung sprecht Ihr?“ Du erzählst ihm von vierzig Last Roggen. Er sucht eine Nacht lang in seinen Kisten und kommt mit staubigen Ärmeln wieder. „Bezahlt mit einem Wechsel, hier am Kohlmarkt. Der Name ist ausgeschabt.“ Er siegelt die Abschrift.",
        },
      ],
    },
  },

  goals: [
    {
      id: "k3-wein", main: true, title: "Wein für achthundert Gäste",
      text: () => "Liefere zwanzig Last Wein in Lübeck ab. Es gibt ihn in Bremen und Brügge.",
      delivery: { good: "wein", qty: 20, city: "luebeck", pay: 100, to: "den Rat von Lübeck" },
    },
    {
      id: "k3-tuch", main: true, title: "Tuch für die Ehrenpforten",
      text: () => "Liefere fünfzehn Last Tuch in Lübeck ab. Das beste kommt aus Brügge.",
      delivery: { good: "tuch", qty: 15, city: "luebeck", pay: 135, to: "den Rat von Lübeck" },
    },
    {
      id: "k3-pelze", main: true, title: "Pelze für die Kaiserin",
      text: () => "Liefere sechs Last Pelze in Lübeck ab. Nowgorod ist ab Mai eisfrei, auch Reval handelt damit.",
      delivery: { good: "pelze", qty: 6, city: "luebeck", pay: 225, to: "den Rat von Lübeck" },
    },
    {
      id: "k3-zirkel", title: "Ein Platz an der Tafel",
      visible: (s) => answered(s, "k3-tafel") || s.player.rank >= 2,
      text: () => "Werde in die Zirkelgesellschaft aufgenommen, bevor der Kaiser kommt. Was dir noch fehlt, steht unter „Haus & Rat“.",
      done: (s) => s.player.rank >= 2,
      reward: { text: "+5 Ansehen, der Kaiser spricht mit dir", give: (s) => changeReputation(s, 5) },
    },
    {
      id: "k3-kerzen", title: "Licht für St. Marien",
      visible: (s) => since(s, 1375, 6, 1),
      text: () => "Der Dom bekommt den Kaiser, St. Marien die Kaiserin. Der Küster braucht sechs Last Wachs für die Kerzen.",
      delivery: { good: "wachs", qty: 6, city: "luebeck", pay: 150, to: "den Küster von St. Marien" },
      reward: { text: "+3 Ansehen", give: (s) => changeReputation(s, 3) },
    },
  ],

  beats: [
    { id: "k3-wunsch", instant: true, when: (s) => allDelivered(s) && !(answered(s, "k3-pelze") === false && s.campaign!.beats.includes("k3-pelze")), run: (s) => deliver(s, "k3-wunsch") },
    { id: "k3-tafel", when: (s) => since(s, 1375, 4, 20), run: (s) => deliver(s, "k3-tafel") },
    { id: "k3-magister", when: (s) => since(s, 1375, 5, 5), run: (s) => deliver(s, "k3-magister") },
    {
      id: "k3-pelze", when: (s) => delivered(s, "k3-pelze") >= 4 && !s.campaign!.beats.includes("k3-wunsch"),
      run: (s) => deliver(s, "k3-pelze"),
    },
    { id: "k3-klaus", when: (s) => since(s, 1375, 6, 10), run: (s) => deliver(s, "k3-klaus") },
    { id: "k3-stenvort", when: (s) => since(s, 1375, 7, 10) && !done(s, "k3-wein"), run: (s) => deliver(s, "k3-stenvort") },
    { id: "k3-fenster", when: (s) => since(s, 1375, 8, 25), run: (s) => deliver(s, "k3-fenster") },
    { id: "k3-register", when: (s) => since(s, 1375, 9, 28) && has(s, "magister-gast", "magister-gekauft"), run: (s) => { learn(s, "wechsler"); deliver(s, "k3-register"); } },
  ],

  onWin: (s) => {
    // Wer früh fertig ist, überspringt die Wochen bis zum großen Tag
    s.day = Math.max(s.day, KAPITEL_3.deadline);
    const near = s.player.rank >= 2;
    changeReputation(s, near ? 8 : 4);
    if (has(s, "kanzlei-abschrift")) learn(s, "wechsler");
    // Der Magister hält Wort, auch wenn der Brief zu spät käme
    if (has(s, "magister-gast", "magister-gekauft")) learn(s, "wechsler");
    cue(s, "k3-einzug", {
      name: s.player.firstName, haus: s.player.familyName, tafel: near ? "ja" : "",
      alheyd: has(s, "alheyd-fenster") ? "fenster" : has(s, "alheyd-strasse") ? "strasse" : "",
    });
    log(s, "chronicle", `Kaiser Karl IV. zieht in Lübeck ein und nennt die Ratsherren „Herren“.${near ? " Beim Festmahl richtet er ein paar Worte an dich." : " Du siehst ihn aus der dritten Reihe."} (+${near ? 8 : 4} Ansehen)`);
  },
  onFail: (s) => {
    cue(s, "k3-verloren", { haus: s.player.familyName });
    log(s, "warning", "Der Kaiser kommt, und die Lieferung für den Rat ist nicht vollständig. In Lübeck wird man lange davon sprechen.");
  },

  review: (s) => {
    const lines: string[] = [];
    lines.push(s.player.rank >= 2 ? "Der Kaiser hat dich gefragt, ob es in Lübeck immer regnet. Du hast Ja gesagt." : "Du hast den Kaiser gesehen. Er dich nicht.");
    lines.push(has(s, "alheyd-fenster") ? "Alheyd hat vom Eckfenster aus gewinkt. Sie behauptet, der Kaiser habe zurückgewinkt."
      : has(s, "alheyd-strasse") ? "Alheyd stand neben dir in der ersten Reihe, in guten Schuhen, und hat den ganzen Zug lang deinen Arm nicht losgelassen."
        : "Alheyd hat die Glocken durch das geschlossene Fenster gehört.");
    lines.push(has(s, "klaus-lehre") ? "Klaus Wulf lernt bei den Knochenhauern." : "Klaus Wulf trägt am Schrangen Rinderhälften und wartet auf seine Gelegenheit.");
    if (has(s, "stenvort-partner")) lines.push("Hermen Stenvort hat zum ersten Mal deine Hand geschüttelt.");
    if (has(s, "kanzlei-abschrift")) lines.push("In deiner Truhe liegt ein Blatt mit dem Siegel des Kaisers.");
    if (has(s, "wechsler")) lines.push("Wer Bertrams Schiff benutzte, ließ sich am Kohlmarkt zu Lübeck bezahlen.");
    return lines;
  },
};
