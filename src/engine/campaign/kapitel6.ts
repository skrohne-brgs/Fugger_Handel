// Kapitel 6 „Das Haupt der Hanse“: vom 1. April 1401 bis Johannis 1402.
// Achtung: Wer die Kampagne unbefangen spielen will, liest hier nicht weiter.
import { dateOf, dayNumberOf } from "../calendar";
import { cue } from "../scenes";
import { changeReputation } from "../society";
import { ageOf, book, log, type GameState } from "../state";
import { answered, deliver, ensure, happened, has, inPort, learn, mf, since, sir } from "./hilfen";
import type { Chapter, Choice, Goal } from "./types";

const JOHANNIS = dayNumberOf(1402, 6, 24);
export const STIMMEN_NOETIG = 6;
const STIMMEN = ["luebeck", "hamburg", "stralsund", "riga", "visby", "bergen", "bruegge", "danzig"];
export const votes = (s: GameState) => STIMMEN.filter((c) => has(s, `stimme-${c}`)).length;
const decided = (s: GameState) => has(s, "ende-recht", "ende-gnade", "ende-macht");
const vote = (s: GameState, city: string) => learn(s, `stimme-${city}`);

/** Was sich vor dem Hansetag beweisen lässt, über die Seite selbst hinaus */
const PROOFS = ["kanzlei-abschrift", "stenvort-zeuge", "tymme-zeuge", "fass-geoeffnet", "bertrams-brief"];
export const proofs = (s: GameState) => PROOFS.filter((f) => has(s, f)).length;
const heir = (s: GameState) => [...s.player.children].filter((c) => ageOf(s, c.birthDay) >= 12).sort((a, b) => a.birthDay - b.birthDay)[0];

function cityGoal(id: string, title: string, text: string, delivery: Goal["delivery"], name: string, granted: (s: GameState) => boolean = () => false): Goal {
  return {
    id: `k6-${id}`, title, text: () => text, delivery,
    visible: (s) => answered(s, "k6-liste") && !granted(s),
    reward: { text: `die Stimme von ${name}`, give: (s) => vote(s, id) },
  };
}

export const KAPITEL_6: Chapter = {
  number: 6,
  title: "Das Haupt der Hanse",
  years: "1401–02",
  start: dayNumberOf(1401, 4, 1),
  deadline: JOHANNIS,
  until: "bis Johannis",
  opening: "k6-auftakt",
  creditors: {},
  finish: { label: "Den Hansetag eröffnen", note: "Du hast genug Stimmen, und mit Danzig ist alles gesagt. Der Hansetag kann beginnen." },
  tracker: (s) => `${votes(s)} von ${STIMMEN_NOETIG} Stimmen`,
  failText: (s) => votes(s) < STIMMEN_NOETIG
    ? `Der Hansetag zählt ${votes(s)} Stimmen für dich, ${STIMMEN_NOETIG} hätten es sein müssen. Ein Ratsherr aus Köln übernimmt den Vorsitz und bedankt sich höflich.`
    : "Du hattest die Stimmen, aber nicht die Antwort auf die eine Frage, die dieses Haus seit zweiunddreißig Jahren stellt.",

  begin: (s) => {
    ensure(s, 9000, 3);
    const p = s.player;
    if (p.rank < 4) {
      p.rank = 4;
      p.rankSince = dayNumberOf(1397, 2, 22);
      log(s, "politics", `Seit vier Jahren ist ${p.firstName} ${p.familyName} ${mf(s, "Bürgermeister", "Bürgermeisterin")} von Lübeck.`);
    }
    p.reputation = Math.max(p.reputation, 50);
    if (has(s, "weg-kampf")) vote(s, "stralsund");
    if (has(s, "bergen-geholfen")) vote(s, "bergen");
    deliver(s, "k6-liste");
  },

  letters: {
    "k6-liste": {
      from: "taleke",
      title: "Acht Städte, sechs Stimmen",
      body: (s) => {
        const have = STIMMEN.filter((c) => has(s, `stimme-${c}`)).map((c) => ({ stralsund: "Stralsund hat die Friedeschiffe nicht vergessen", bergen: "Bergen hat das Korn von 1393 nicht vergessen" })[c]).filter(Boolean);
        return [
          `„${mf(s, "Herr Bürgermeister", "Frau Bürgermeisterin")}“, sagt Taleke und legt eine Liste neben deine Suppe. „Zu Johannis nächsten Jahres tagt die Hanse in Lübeck. Sie wählen einen, der für alle spricht. Du bist ${ageOf(s, s.player.birthDay)}. Wenn nicht jetzt, wann?“`,
          "„Acht Städte zählen, sechs brauchst du. Riga will Salz, Visby Holz, in Bergen fehlt Korn, die Herren in Brügge wollen Pelze und so tun, als wollten sie keine. Hamburg ist Hamburg. Und unsere eigenen Leute wollen gefragt werden.“",
          ...(have.length ? [`„${have.join(". ")}. ${have.length === 1 ? "Diese Stimme hast" : "Diese Stimmen hast"} du schon.“`] : []),
          "Beim letzten Namen hält ihre Feder an. „Danzig. Für Danzig spricht seit elf Jahren derselbe Mann.“",
        ];
      },
    },

    "k6-hamburg": {
      from: "morkerke",
      title: "Post von einer alten Feindin",
      place: "Hamburg, im Mai 1401",
      body: (s) => has(s, "morkerke-geholfen", "morkerke-ehre") && !has(s, "morkerke-brand", "morkerke-ausgenutzt")
        ? [
          "He, du,",
          `ich bin über siebzig, und mein Rat fragt mich trotzdem noch, bevor er etwas beschließt. ${has(s, "morkerke-geholfen") ? "Sie wollten wissen, was ich von dir halte. Ich habe ihnen erzählt, wie du dein eigenes Schiffstau um eine brennende Bude gelegt hast." : "Sie wollten wissen, was ich von dir halte. Ich habe gesagt: Verliert ungern, wiegt ehrlich."}`,
          "Hamburg stimmt für dich. Bild dir nichts darauf ein. Mein Hering ist immer noch besser.",
        ]
        : [
          `${sir(s)},`,
          "man fragt mich in Hamburg, was ich von Euch halte. Ich habe eine Weile überlegt. Dann ist mir der Strand eingefallen und eine Nacht, in der es sehr hell war.",
          "Ich bin alt genug, um nicht mehr nachzutragen, aber nicht so alt, dass ich etwas umsonst hergebe. Schickt fünfundzwanzig Last Hering für das Spital in Hamburg. Guten. Dann reden wir nicht mehr davon.",
        ],
      sign: () => "Wobbeke Morkerke",
    },

    "k6-stenvort": {
      from: "stenvort",
      title: "Was am Grab gesagt wird",
      body: (s) => [
        "Man hat dich gerufen, weil er nach dir fragt. Hermen Stenvort liegt in einem Bett, das für ihn zu groß geworden ist. „Setzt Euch. Ich habe nie einen Stuhl bei Euch genommen. Oder doch, einmal.“",
        `„Der Schuldschein über zweitausend Mark. ${has(s, "stenvort-vergleich") ? "Ich sagte Euch, er sei mir verkauft worden und ich hätte nicht gefragt." : "Er wurde mir verkauft."} Das war gelogen. Ich habe gefragt. Es war der Faktor von Lambert Grevenrade, und ich wusste, dass der Schein falsch war. Er war sehr billig.“`,
        "„Der Rat von Lübeck hört noch auf mich, solange ich atme. Und ich kann noch schreiben. Beides könnt Ihr haben. Ich möchte dafür nur, dass Ihr mir die Hand gebt. Vor Zeugen.“",
      ],
      choices: () => [
        {
          id: "hand", label: "Ihm die Hand geben",
          effect: (s) => { learn(s, "stenvort-zeuge"); learn(s, "stenvort-hand"); vote(s, "luebeck"); },
          outcome: () => "Seine Hand ist leicht wie ein Handschuh. Er unterschreibt die Aussage, dann die Empfehlung an den Rat. „Zinsen“, sagt er noch. „Wisst Ihr, dass ich gerechnet habe, bis ich einschlief? Jede Nacht.“ Er stirbt am Sonntag. Du gehst hinter dem Sarg.",
        },
        {
          id: "aussage", label: "Nur die Aussage verlangen",
          effect: (s) => learn(s, "stenvort-zeuge"),
          outcome: () => "Er sieht auf seine Hand, die auf der Decke liegt, und zieht sie langsam zurück. Dann unterschreibt er. „Bertram hätte sie genommen“, sagt er. Du weißt, dass es stimmt.",
        },
        {
          id: "gehen", label: "Wortlos gehen",
          effect: (s) => learn(s, "stenvort-allein"),
          outcome: () => "Auf der Treppe hörst du ihn noch einmal deinen Namen sagen. Er stirbt am Sonntag. An seinem Grab spricht der Priester über die Zinsen.",
        },
      ],
    },

    "k6-iven": {
      from: "kapitaen",
      title: "Aus dem Keller von Hamburg",
      place: "Hamburg, am Tage des heiligen Gallus 1401",
      body: (s) => [
        `${sir(s)},`,
        "sie haben uns. Störtebeker, mich und siebzig andere, vor Helgoland. Am zwanzigsten Oktober ist es so weit. Störtebeker hat ihnen angeblich eine goldene Kette um die ganze Stadt versprochen. Er hat nicht einmal silberne Knöpfe.",
        has(s, "iven-wort")
          ? "Ihr habt mir in einer Kajüte einmal Euer Wort gegeben. Ich habe es nie jemandem erzählt, weil es mir keiner geglaubt hätte. Jetzt wäre der Tag."
          : "Ich bitte um nichts, ich schreibe nur, weil ich sonst niemanden habe, der lesen kann. Falls Euch aber doch danach ist: Der Hamburger Rat nimmt Geld, wenn man es Buße nennt.",
      ],
      sign: () => "Iven Rotermund, vorläufig noch am Stück",
      choices: (s): Choice[] => [
        {
          id: "buergen", label: "Für ihn bürgen und die Buße zahlen", cost: 700,
          effect: (x) => { learn(x, "iven-zeuge"); changeReputation(x, has(x, "iven-wort") ? 2 : -3); },
          outcome: () => has(s, "iven-wort")
            ? "Du reitest selbst nach Hamburg und sagst vor dem Rat nur einen Satz: „Ich habe ihm mein Wort gegeben.“ Es wird sehr still. Am Abend sitzt Iven Rotermund auf deinem Wagen, mit grauem Haar, und lacht nicht. „Dass es das gibt“, sagt er. (+2 Ansehen)"
            : "Der Hamburger Rat zählt das Geld zweimal und findet einen Fehler in der Anklage. In Lübeck fragt man sich, was dich ein Seeräuber angeht. (−3 Ansehen)",
        },
        {
          id: "nein", label: "Den Brief ins Feuer legen",
          effect: (x) => { if (has(x, "iven-wort")) { learn(x, "wort-gebrochen"); changeReputation(x, -4); } learn(x, "iven-tot"); },
          outcome: () => has(s, "iven-wort")
            ? "Das Papier rollt sich zusammen und wird schwarz. Du weißt auf einmal genau, wie es damals in jener Diele in Danzig ausgesehen haben muss. (−4 Ansehen)"
            : "Das Papier rollt sich zusammen und wird schwarz. Taleke sieht zu und sagt nichts.",
        },
      ],
    },

    "k6-erbe": {
      from: "taleke",
      title: "Wer nach dir kommt",
      body: (s) => {
        const h = heir(s);
        return [
          "Draußen schneit es, und Taleke hat zwei Becher hingestellt, was sie sonst nie tut. „Du hast Briefe an acht Städte geschrieben. An einen hast du nicht gedacht. Wer kommt nach dir?“",
          h
            ? `„${h.name} ist ${ageOf(s, h.birthDay)}. Das Blut stimmt. Ob der Kopf stimmt, weiß man in dem Alter nie. Bei dir wusste man es auch nicht.“`
            : "„Kinder, die alt genug wären, gibt es nicht. Eine Nichte in Holstein gibt es, die Kühe mag.“",
          "Sie dreht den Becher. „Ich frage nicht für mich“, sagt sie, und es ist das erste Mal in dreißig Jahren, dass sie schlecht lügt.",
        ];
      },
      choices: (s): Choice[] => {
        const h = heir(s);
        return [
          {
            id: "taleke", label: "„Du. Das Haus soll dir gehören.“",
            effect: (x) => learn(x, "erbe-taleke"),
            outcome: () => "Sie steht auf, geht zum Pult und rückt das Tintenfass gerade, das schon gerade stand. „Eine Seilerstochter“, sagt sie zum Fenster. „Bertram würde lachen.“ Dann weint sie, kurz und ordentlich, und schreibt danach weiter.",
          },
          ...(h ? [{
            id: "kind", label: `${h.name} soll das Haus führen, mit Taleke am großen Pult`,
            effect: (x: GameState) => learn(x, "erbe-kind"),
            outcome: () => `„Gut“, sagt sie. „Dann fangen wir morgen an.“ Um sechs Uhr früh klopft sie an ${h.name}s Tür, mit einer Kerze und dem Kontobuch von 1368.`,
          }] : []),
          {
            id: "offen", label: "„Das entscheide ich nach dem Hansetag.“",
            effect: (x) => learn(x, "erbe-offen"),
            outcome: () => "„Das hat Bertram auch gesagt“, antwortet Taleke. „Drei Wochen später kam sein Testament.“ Sie trinkt beide Becher aus.",
          },
        ];
      },
    },

    "k6-einladung": {
      from: "grevenrade",
      title: "Solange noch Zeit ist",
      place: "Danzig, zu Lichtmess 1402",
      body: (s) => [
        "Mein liebes Kind,",
        `verzeih, dass ich dich noch so nenne. Du bist nun ${mf(s, "Bürgermeister", "Bürgermeisterin")}, und ich bin zweiundachtzig. Der Arzt kommt jeden Tag, und er bleibt immer kürzer.`,
        "Ich weiß, dass du die Seite hast. Ich weiß es schon lange. Ich würde gern mit dir reden, bevor andere über mich reden. Komm nach Danzig, wenn das Eis fort ist. Ich gehe nicht mehr aus dem Haus, aber den Kamin halten sie mir warm.",
      ],
      sign: () => "Lambert",
    },

    "k6-diele": {
      from: "grevenrade",
      title: "Vierzig Last Roggen",
      body: (s) => [
        has(s, "grevenrade-kommt")
          ? "Sie tragen ihn in einer Sänfte in deine Diele, am Abend vor dem Hansetag. Er wiegt fast nichts mehr. „Du bist nicht gekommen“, sagt Lambert Grevenrade. „Also komme ich.“"
          : "Dieselbe Diele, derselbe Kamin. Nur der Mann darin ist klein geworden. Lambert Grevenrade zeigt auf den leeren Stuhl gegenüber. „Dort saß er“, sagt er. „Im Februar 1370. Ich habe nie jemanden darauf sitzen lassen.“",
        "„Zwei Schiffe hatte ich verloren in jenem Sommer. Ich war am Ende, und ich habe es niemandem gesagt, nicht einmal ihm. Der Däne zahlte das Dreifache. Mein eigenes Schiff hätte man erkannt. Also schrieb ich einen Brief mit Bertrams Siegel. Er hatte es bei mir liegen lassen, im Winter davor, aus Vertrauen.“",
        "„Ich wollte es ihm zurückzahlen. Dann hätte ich es erklären müssen. Und als er es wusste, brauchte ich etwas, damit er schweigt. So kam der Schuldschein. Und als er tot war, dachte ich: Ich helfe dem Kind. Zweiunddreißig Jahre lang habe ich dir geholfen. Und jedes Mal habe ich dabei gehofft, dass du die Seite nie findest.“",
        "Er sieht dich an. „Morgen, übermorgen, wann du willst. Was wirst du tun?“",
      ],
      choices: (s): Choice[] => [
        {
          id: "recht", label: "„Der Hansetag wird es hören. Alles.“",
          effect: (x) => {
            learn(x, "ende-recht");
            if (proofs(x) >= 4) { learn(x, "beweis-stark"); vote(x, "danzig"); changeReputation(x, 6); } else changeReputation(x, 1);
          },
          outcome: (x) => has(x, "beweis-stark")
            ? "Er nickt, als hätte er es seit Jahren so bestellt. Du legst vor, was du hast, Blatt um Blatt, Zeuge um Zeuge. Die Danziger selbst entziehen ihm nach einer Stunde das Wort und geben es dir. (+6 Ansehen, die Stimme von Danzig)"
            : "Er nickt, als hätte er es seit Jahren so bestellt. Doch deine Beweise sind dünn, und er hat viele Freunde. Danzig nennt es eine alte Geschichte. Ein Teil des Saales glaubt dir. Der andere sieht auf seine Hände. (+1 Ansehen)",
        },
        {
          id: "gnade", label: "Dich auf den leeren Stuhl setzen",
          effect: (x) => { learn(x, "ende-gnade"); vote(x, "danzig"); changeReputation(x, 3); },
          outcome: () => "Es ist ein harter Stuhl. Ihr redet bis zum Morgen über Bertram, wie er lachte, wie er log, wenn er höflich sein wollte, wie er in Bergen fror. Bei Tagesanbruch unterschreibt Grevenrade ein Geständnis. „Lies es vor, wenn ich tot bin“, sagt er. „Nicht vorher. Ich bin feige, das weißt du ja.“ (+3 Ansehen, die Stimme von Danzig)",
        },
        {
          id: "macht", label: "„Ab heute gehörst du mir.“",
          effect: (x) => { learn(x, "ende-macht"); vote(x, "danzig"); book(x, "sonstiges", 6000); },
          outcome: () => `Er versteht sofort. Es ist ja seine Sprache. Sechstausend Mark, die Stimme von Danzig, sein Kontor, seine Schiffe, und dafür schweigst du. Beim Hinausgehen siehst du dich im dunklen Fenster. ${mf(s, "Ein freundlicher älterer Herr", "Eine freundliche ältere Dame")}, denkst du. (+6000 Mark, die Stimme von Danzig)`,
        },
      ],
    },

    "k6-vorabend": {
      from: "taleke",
      title: "Drei Wochen",
      body: (s) => [
        `„${votes(s)} Stimmen“, sagt Taleke. „${votes(s) >= STIMMEN_NOETIG ? "Es reicht. Ich habe dreimal gezählt, weil ich es nicht glauben wollte." : `Es fehlen noch ${STIMMEN_NOETIG - votes(s)}. Drei Wochen sind nicht viel, aber es ist Sommer, und der Wind steht gut.`}“`,
        "Im Rathaus werden die Bänke gewachst. In der Mengstraße hängen sie Laub über die Türen. Auf deinem Pult liegt noch immer, zwischen zwei Deckeln, ein Buch mit der Aufschrift: Salz, 1368.",
      ],
    },
  },

  goals: [
    {
      id: "k6-stimmen", main: true, title: "Sechs Stimmen",
      text: () => "Gewinne bis Johannis 1402 mindestens sechs der acht Städte. Jede will etwas anderes.",
      progress: (s) => ({ value: Math.min(STIMMEN_NOETIG, votes(s)), target: STIMMEN_NOETIG, unit: "Stimmen" }),
      done: (s) => votes(s) >= STIMMEN_NOETIG,
    },
    {
      id: "k6-antwort", main: true, title: "Der leere Stuhl",
      text: (s) => !happened(s, "k6-einladung")
        ? "Lambert Grevenrade spricht für Danzig. Eines Tages wirst du ihm gegenübersitzen müssen. Je mehr du bis dahin beweisen kannst, desto besser."
        : `Grevenrade erwartet dich. Lauf mit einem Schiff Danzig an, sobald der Hafen eisfrei ist. Du hast die ganze Seite und ${proofs(s)} weitere Beweise.`,
      done: decided,
    },
    cityGoal("riga", "Salz für Riga", "Die Rigaer salzen ihr Fleisch mit Hoffnung. Bring ihnen dreißig Last Salz.", { good: "salz", qty: 30, city: "riga", pay: 28, to: "den Rat von Riga" }, "Riga"),
    cityGoal("visby", "Ein Dach für Visby", "Nach den Vitalienbrüdern steht in Visby kein Dachstuhl mehr gerade. Bring vierzig Last Holz und Teer.", { good: "holz", qty: 40, city: "visby", pay: 14, to: "den Rat von Visby" }, "Visby"),
    cityGoal("bergen", "Korn für die Deutsche Brücke", "In Bergen wächst nichts außer Fisch. Bring dreißig Last Getreide.", { good: "getreide", qty: 30, city: "bergen", pay: 26, to: "die Kaufleute der Deutschen Brücke" }, "Bergen", (s) => has(s, "bergen-geholfen")),
    cityGoal("bruegge", "Pelze für Brügge", "Die Herren im Kontor zu Brügge nehmen keine Geschenke. Acht Last Pelze zum Freundschaftspreis nehmen sie.", { good: "pelze", qty: 8, city: "bruegge", pay: 170, to: "das Kontor zu Brügge" }, "Brügge"),
    cityGoal("stralsund", "Eisen für Stralsund", "Stralsund erneuert seine Tore. Bring zwölf Last Eisen.", { good: "eisen", qty: 12, city: "stralsund", pay: 60, to: "den Rat von Stralsund" }, "Stralsund", (s) => has(s, "weg-kampf")),
    {
      id: "k6-hamburg", title: "Hering für Hamburg",
      visible: (s) => answered(s, "k6-hamburg") && has(s, "hamburg-fordert"),
      text: () => "Wobbeke Morkerke verlangt fünfundzwanzig Last guten Hering für das Spital in Hamburg.",
      delivery: { good: "hering", qty: 25, city: "hamburg", pay: 20, to: "das Spital in Hamburg" },
      reward: { text: "die Stimme von Hamburg", give: (s) => vote(s, "hamburg") },
    },
    {
      id: "k6-luebeck", title: "Die eigenen Leute",
      visible: (s) => answered(s, "k6-liste") && !has(s, "stenvort-hand"),
      text: () => "Lübeck stimmt nur für dich, wenn die Stadt dich wirklich achtet. Bring dein Ansehen auf 65.",
      progress: (s) => ({ value: Math.min(65, Math.floor(s.player.reputation)), target: 65, unit: "Ansehen" }),
      done: (s) => s.player.reputation >= 65,
      reward: { text: "die Stimme von Lübeck", give: (s) => vote(s, "luebeck") },
    },
  ],

  beats: [
    {
      id: "k6-hamburg", when: (s) => since(s, 1401, 5, 6),
      run: (s) => {
        deliver(s, "k6-hamburg");
        if (has(s, "morkerke-geholfen", "morkerke-ehre") && !has(s, "morkerke-brand", "morkerke-ausgenutzt")) {
          vote(s, "hamburg");
          log(s, "politics", "Hamburg will auf dem Hansetag für dich stimmen.");
        } else learn(s, "hamburg-fordert");
      },
    },
    { id: "k6-stenvort", when: (s) => since(s, 1401, 8, 26), run: (s) => deliver(s, "k6-stenvort") },
    { id: "k6-iven", when: (s) => since(s, 1401, 10, 1) && has(s, "iven-lebt"), run: (s) => deliver(s, "k6-iven") },
    {
      id: "k6-grasbrook", instant: true, when: (s) => since(s, 1401, 10, 20) && (!has(s, "iven-lebt") || answered(s, "k6-iven")),
      run: (s) => {
        cue(s, "k6-grasbrook", { iven: has(s, "iven-zeuge") ? "frei" : has(s, "iven-lebt") ? "dabei" : "" });
        log(s, "chronicle", "In Hamburg wird der Seeräuber Klaus Störtebeker mit seinen Gesellen auf dem Grasbrook hingerichtet.");
      },
    },
    { id: "k6-erbe", when: (s) => since(s, 1401, 12, 12), run: (s) => deliver(s, "k6-erbe") },
    { id: "k6-einladung", when: (s) => since(s, 1402, 2, 9), run: (s) => deliver(s, "k6-einladung") },
    {
      id: "k6-diele", when: (s) => answered(s, "k6-einladung") && inPort(s, "danzig") && dateOf(s.day).month >= 3,
      run: (s) => { cue(s, "k6-diele"); deliver(s, "k6-diele"); },
    },
    { id: "k6-vorabend", when: (s) => since(s, 1402, 5, 30), run: (s) => deliver(s, "k6-vorabend") },
    {
      // Wer nicht nach Danzig fährt, dem begegnet er trotzdem
      id: "k6-saenfte", when: (s) => since(s, 1402, 6, 12) && !happened(s, "k6-diele"),
      run: (s) => { s.campaign!.beats.push("k6-diele"); learn(s, "grevenrade-kommt"); cue(s, "k6-diele"); deliver(s, "k6-diele"); },
    },
  ],

  onWin: (s) => {
    // Wer früh fertig ist, überspringt die Wochen bis zum großen Tag
    s.day = Math.max(s.day, KAPITEL_6.deadline);
    const p = s.player;
    p.rank = 5;
    p.rankSince = s.day;
    changeReputation(s, 10);
    cue(s, has(s, "ende-recht") ? "k6-recht" : has(s, "ende-gnade") ? "k6-gnade" : "k6-macht", {
      name: p.firstName, haus: p.familyName, titel: mf(s, "Sprecher", "Sprecherin"), stark: has(s, "beweis-stark") ? "ja" : "",
    });
    log(s, "story", `Der Hansetag zu Lübeck wählt ${p.firstName} ${p.familyName} mit ${votes(s)} von acht Stimmen zum Haupt der Versammlung.`);
  },
  onFail: (s) => {
    cue(s, "k6-verloren", { haus: s.player.familyName });
    log(s, "warning", "Johannis 1402. Der Hansetag wählt, aber nicht dich.");
  },

  review: (s) => {
    const lines: string[] = [];
    lines.push(has(s, "ende-recht")
      ? has(s, "beweis-stark") ? "Lambert Grevenrade starb im Herbst, ohne Amt und ohne Freunde. In den Büchern der Hanse steht Bertrams Name seither ohne Makel." : "Lambert Grevenrade starb im Herbst. In Danzig hängt sein Bild noch im Rathaus. Du weißt, was wahr ist, und die Hälfte der Hanse weiß es auch."
      : has(s, "ende-gnade") ? "Lambert Grevenrade starb im Herbst. Du hast sein Geständnis selbst verlesen, in Danzig, neben dem leeren Stuhl. Danach hat man ihn weggeräumt."
        : "Lambert Grevenrade starb im Herbst. Sein Haus gehört nun dir, und mit ihm eine eiserne Lade voller Papiere über andere Leute. Du hast sie nicht verbrannt.");
    if (has(s, "iven-zeuge")) lines.push("Iven Rotermund lotst Schiffe durch die Trave. Tagsüber.");
    lines.push(has(s, "erbe-taleke") ? "Über der Tür in der Mengstraße steht seit 1409 der Name Wulf. Darunter, kleiner, steht deiner."
      : has(s, "erbe-kind") ? "Dein Kind führt das Haus. Taleke korrigiert die Zahlen und sagt nichts dazu."
        : "Wer nach dir kommt, weiß noch niemand. Taleke hat vorsorglich ein Testament aufgesetzt. Es fehlt nur der Name.");
    if (has(s, "klaus-see", "klaus-verbannt")) lines.push("Zu Weihnachten kam ein Schinken aus Wismar, etwas schief geschnitten, ohne Absender.");
    lines.push("Das Kontobuch von 1368 steht wieder im Regal. Es fehlt keine Seite.");
    return lines;
  },
};
