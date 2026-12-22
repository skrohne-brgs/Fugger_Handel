// Kapitel 2 „Silber des Meeres“: vom 1. April 1372 bis Martini 1373.
// Achtung: Wer die Kampagne unbefangen spielen will, liest hier nicht weiter.
import { dateOf, dayNumberOf } from "../calendar";
import { newKontor } from "../production";
import { nextRandom } from "../rng";
import { cue } from "../scenes";
import { changeReputation } from "../society";
import { addGoods, book, holdTotal, log, nextId, type GameState } from "../state";
import { SHIP_TYPES } from "../data";
import { age, answered, count, deliver, effect, ensure, grudge, happened, has, inPort, learn, since, sir, sold, tymmeStays } from "./hilfen";
import type { Chapter } from "./types";

/** So viel Hering muss zuerst verkauft sein */
export const HERING_ZIEL = 160;
const MARTINI = dayNumberOf(1373, 11, 11);
const morkerke = (s: GameState) => Math.min(HERING_ZIEL - 1, Math.round(s.campaign!.tally?.morkerke ?? 0));

export const KAPITEL_2: Chapter = {
  number: 2,
  title: "Silber des Meeres",
  years: "1372–73",
  start: dayNumberOf(1372, 4, 1),
  deadline: MARTINI,
  until: "bis Martini",
  opening: "k2-auftakt",
  creditors: {},
  finish: { label: "Kapitel abschließen", note: "Der Strand gehört dir. Offene Nebenaufträge verfallen mit dem Kapitel." },
  tracker: (s) => `Hering: ${sold(s, "hering")} von ${HERING_ZIEL} Last`,
  failText: (s) => `Du hast ${sold(s, "hering")} von ${HERING_ZIEL} Last Hering verkauft. Die Schonenfahrer verpachten ihren Strand an Wobbeke Morkerke.`,

  begin: (s) => {
    ensure(s, 900, 1);
    if (!has(s, "seite-gefunden")) {
      learn(s, "seite-gefunden");
      learn(s, "seite-von-alheyd");
    }
    deliver(s, "k2-strand");
  },

  /** Haus Morkerke verkauft in jedem Herbst; kleine Schwankungen machen das Rennen lebendig */
  weekly: (s) => {
    const m = dateOf(s.day).month;
    if (m < 8 || m > 11) return;
    const pace = has(s, "morkerke-brand", "morkerke-ausgenutzt") ? 3.4 : 4;
    count(s, "morkerke", pace + nextRandom(s) * 2);
  },

  letters: {
    "k2-strand": {
      from: "alheyd",
      title: "Der Strand von Skanör",
      body: (s) => [
        ...(has(s, "seite-von-alheyd") ? ["Alheyd legt ein halbes Blatt auf das Pult, grob abgerissen. „Du bist nie nach Stralsund gefahren. Also bin ich gefahren. Vierzig Last Roggen für den Dänen, auf Bertrams Schiff, ohne sein Wissen. Und eine halbe Hausmarke. Wir reden darüber, wenn wir mehr wissen.“"] : []),
        `„Und nun zum Hering. Seit dem Frieden gehören die Schlösser am Sund den Städten, und mit ihnen der Strand von Skanör. Die Schonenfahrer verpachten ihn neu.“ Sie taucht die Feder ein. „Wer zuerst ${HERING_ZIEL} Last Hering in die Städte bringt, bekommt den besten Platz, auf zwanzig Jahre. Schluss ist Martini nächsten Jahres.“`,
        "„Gefangen wird nur von August bis Oktober, auf Schonen selbst zählt nichts. Du hast also zwei Herbste. Kauf in Skanör, verkauf in Lübeck, Danzig, Riga oder Hamburg, und nimm für die Hinfahrt Salz mit. Ohne Salz ist Hering nach drei Tagen nur noch Gestank.“",
        "„Ein zweites Schiff wäre kein Luxus.“ Sie sieht auf. „Das hat Bertram auch immer gesagt. Kurz bevor er eins kaufte.“",
      ],
    },

    "k2-wette": {
      from: "morkerke",
      title: "Besuch aus Hamburg",
      body: (s) => [
        "Sie setzt sich, bevor du ihr einen Stuhl anbietest, und stellt ein Fässchen auf dein Pult. „Wobbeke Morkerke. Probier. Das ist Hering. Was ihr Lübecker so nennt, füttere ich meinen Katzen.“",
        `„${HERING_ZIEL} Last, wer zuerst da ist. Meine Mutter stand schon auf diesem Strand, als er noch dem Dänen gehörte. Und jetzt kommst du, mit ${s.ships.length === 1 ? "einem Schiff" : `${s.ships.length} Schiffen`} und Bertrams Nase.“ Sie grinst. „Er war der Einzige von euch, der ehrlich gewogen hat.“`,
        "„Wir können uns bekriegen. Oder wir reden vorher über den Preis. Zwei, die sich einig sind, verkaufen teurer als zwei, die sich hassen.“",
      ],
      choices: () => [
        {
          id: "ehrlich", label: "„Wer zuerst da ist. Ohne Absprachen.“",
          effect: (x) => { learn(x, "morkerke-ehre"); changeReputation(x, 2); },
          outcome: () => "Sie schlägt ein, und ihre Hand ist härter als deine. „Dann ein Rat umsonst. Fahr im August nicht als Letzter los. Nach Mariä Geburt kauft halb Europa auf diesem Strand.“ Das Fässchen lässt sie dir da. (+2 Ansehen)",
        },
        {
          id: "absprache", label: "Einen gemeinsamen Preis vereinbaren",
          effect: (x) => {
            learn(x, "morkerke-absprache");
            effect(x, { kind: "heringspreis", title: "Abgesprochener Heringspreis", cities: ["luebeck", "hamburg", "danzig", "bremen", "bruegge"], goods: ["hering"], eqMult: 0.75, until: MARTINI });
          },
          outcome: () => "Ihr schreibt nichts auf. Bis Martini nächsten Jahres wird keiner von euch unter Preis verkaufen, und in den Städten zahlt man mehr. Alheyd, die im Nebenzimmer sitzt, hört an diesem Tag auffallend laut nicht zu.",
        },
        {
          id: "schroff", label: "„Ich brauche keinen Rat aus Hamburg.“",
          effect: (x) => grudge(x, "Morkerke", 20),
          outcome: () => "Sie steht auf und nimmt das Fässchen wieder mit. „Schade“, sagt sie. „Bertram hätte gelacht.“",
        },
      ],
    },

    "k2-gefallen": {
      from: "grevenrade",
      title: "Ein kleiner Gefallen",
      place: "Danzig, am Sonntag Trinitatis 1372",
      body: (s) => [
        "Mein liebes Kind,",
        has(s, "grevenrade-gefallen")
          ? "du erinnerst dich an den Wechsel, den ich dir in deinem ersten Jahr schickte. Heute darf ich dich um den Gefallen bitten, von dem ich damals schrieb. Er ist klein."
          : "du hast meinen Wechsel damals zurückgeschickt, und ich habe dich dafür geachtet. Heute bitte ich trotzdem um etwas, wie man unter Freunden bittet.",
        "Zwölf Tonnen Hering liegen für mich in Wismar. Lass sie auf deinem nächsten Schiff nach Schonen mitfahren, unter deinem Namen. Dort holt sie ein Mann aus Kopenhagen. Der Vogt muss davon nichts wissen, er macht nur Umstände. 250 Mark lege ich für deine Mühe bei.",
      ],
      sign: () => "Dein Lambert Grevenrade",
      choices: () => [
        {
          id: "mitnehmen", label: "Die Tonnen mitnehmen (+250 Mark)",
          effect: (s) => { learn(s, "fass-geliefert"); book(s, "sonstiges", 250); },
          outcome: () => "In der zweiten Nacht vor Skanör kommt ein Boot ohne Licht. Sechs Männer heben die Tonnen hinüber, und sie heben schwerer, als man an Hering hebt. Keiner grüßt. „Wer fährt denn Hering nach Schonen?“, fragt Alheyd, als du es ihr erzählst.",
        },
        {
          id: "oeffnen", label: "Annehmen und eine Tonne öffnen",
          effect: (s) => { learn(s, "fass-geoeffnet"); changeReputation(s, 1); },
          outcome: () => "Unter zwei Lagen Hering liegen Schwertklingen, in geölte Tücher gewickelt. Auf dem Boden der Tonne war eine Hausmarke eingebrannt, aber jemand hat sie sauber weggehobelt. Du bringst alles zum Vogt und sagst, du hättest es am Strand gefunden. Das Geld geht zurück nach Danzig. Eine Antwort kommt nie. (+1 Ansehen)",
        },
        {
          id: "ablehnen", label: "Freundlich ablehnen",
          effect: (s) => learn(s, "fass-abgelehnt"),
          outcome: () => "Du schreibst, dein Laderaum sei schon vergeben. Grevenrade antwortet mit zwei Zeilen: Das verstehe er. Bertram habe auch nie Platz gehabt.",
        },
      ],
    },

    "k2-messe": {
      from: "morkerke",
      title: "Die Regeln des Strandes",
      body: (s) => [
        "Zwanzigtausend Menschen auf einer Landzunge, die im Winter leer ist. Es riecht nach Rauch, Salz und Fischblut. Wobbeke Morkerke geht mit gerafftem Rock zwischen den Buden hindurch und nickt nach links und rechts.",
        "„Regel eins: keine Waffen. Regel zwei: Wer kleinere Tonnen macht als die Rostocker, dem brennt man das Zeichen ein, und zwar nicht auf die Tonne.“",
        has(s, "morkerke-ehre")
          ? "„Regel drei steht nirgends“, sagt sie. „Wenn es brennt, helfen alle. Auch dem, den sie nicht leiden können. Alles hier ist Holz.“"
          : "„Regel drei“, sagt sie und sieht dich an, „lernst du noch.“",
      ],
    },

    "k2-brand": {
      from: "morkerke",
      title: "Feuer am Strand",
      body: (s) => [
        `Mitten in der Nacht ist es hell. ${tymmeStays(s) ? "Tymme rüttelt dich wach." : "Jemand hämmert an die Bretterwand."} Drei Buden brennen, und die mittlere trägt das Zeichen der Morkerke.`,
        "Sie steht im Hemd davor, mit rußigen Armen, und schreit nach Eimern. Hinter ihr liegen hundert Tonnen. Deine eigene Ware liegt dreißig Schritt weiter, und der Wind dreht.",
      ],
      choices: () => [
        {
          id: "helfen", label: "Mit allen Leuten löschen helfen",
          effect: (s) => {
            learn(s, "morkerke-geholfen");
            changeReputation(s, 4);
            const ship = s.ships.find((x) => x.location.kind === "port");
            if (ship) ship.condition = Math.max(20, ship.condition - 12);
          },
          outcome: () => "Ihr schleppt Wasser bis zum Morgen und reißt mit deinem Schiffstau die Nachbarbude ein, damit das Feuer nicht weiterspringt. Als es hell wird, sitzt sie neben dir im Sand. „Das vergesse ich nicht“, sagt sie. Es klingt fast ärgerlich. (+4 Ansehen)",
        },
        {
          id: "eigene", label: "Die eigene Ware in Sicherheit bringen",
          effect: (s) => learn(s, "morkerke-brand"),
          outcome: () => "Deine Leute rollen deine Tonnen ans Wasser. Hinter euch stürzt das Dach ein. Am Morgen geht sie durch die Asche und zählt, was übrig ist. Zu dir sieht sie nicht herüber.",
        },
        {
          id: "kaufen", label: "Ihr noch in der Nacht den Hering abkaufen", cost: 350,
          effect: (s) => {
            learn(s, "morkerke-ausgenutzt");
            changeReputation(s, -4);
            grudge(s, "Morkerke", 35);
            let left = 30;
            for (const ship of s.ships) {
              if (ship.location.kind !== "port" || ship.location.city !== "skanoer") continue;
              const take = Math.min(left, SHIP_TYPES[ship.type].capacity - holdTotal(ship));
              if (take > 0) addGoods(ship, "hering", take, Math.round((take * 350) / 30));
              left -= Math.max(0, take);
            }
          },
          outcome: () => "Sie starrt dich an, dann das Feuer, dann dein Silber. „Nimm“, sagt sie, „bevor es verbrennt.“ Dein Laderaum ist voll, und auf dem ganzen Strand spricht am Morgen keiner mit dir. (−4 Ansehen)",
        },
      ],
    },

    "k2-winter": {
      from: "alheyd",
      title: "Das Kind am Ofen",
      body: (s) => [
        `„${sold(s, "hering")} Last“, sagt Alheyd. „Die Morkerke steht bei ${morkerke(s)}. Der zweite Herbst entscheidet.“ Dann hustet sie und sieht zum Ofen.`,
        has(s, "geseke-betrogen")
          ? "Dort sitzt ein Mädchen von sieben Jahren und malt mit einem kalten Stück Kohle Buchstaben auf eine Schindel. „Taleke. Die Jüngste der Seilerin. Seit die Reeperbahn verkauft ist, essen sie nicht jeden Tag. Ich habe dich nicht gefragt, weil ich deine Antwort nicht hören wollte.“"
          : "Dort sitzt ein Mädchen von sieben Jahren und malt mit einem kalten Stück Kohle Buchstaben auf eine Schindel. „Taleke. Die Jüngste der Seilerin. Sie bringt mir das Garn und geht nicht wieder. Sie hat gefragt, was da steht. Nicht ob sie darf. Was da steht.“",
        "„Ich bin einundsechzig. Irgendwann braucht dieses Buch jemand anderen.“",
      ],
      choices: () => [
        {
          id: "pult", label: "Ihr ein eigenes kleines Pult bauen lassen", cost: 40,
          effect: (s) => { learn(s, "taleke-pult"); changeReputation(s, 1); },
          outcome: () => "Der Tischler lacht, als er die Maße hört. Zu Lichtmess steht das Pult neben dem großen, halb so hoch und genauso gerade. Taleke schreibt ihren Namen auf die Unterseite, wo ihn keiner sieht. Alheyd hat es gesehen.",
        },
        {
          id: "abends", label: "„Abends, wenn die Arbeit getan ist.“",
          effect: (s) => learn(s, "taleke-abends"),
          outcome: () => "Also abends. Sie kommt bei jedem Wetter. Im März rechnet sie schneller als der Knecht, im April verbessert sie dich.",
        },
      ],
    },

    "k2-tonnen": {
      from: "ratsherr",
      title: "Das Maß der Rostocker",
      body: (s) => [
        `Ein Ratsherr kommt nicht selbst, wenn es gut steht. Marquard Ellerbrok nimmt die Kappe ab. „${sir(s)}. In Hamburg hat man zwanzig Eurer Tonnen aufgemacht. Sie sind einen Finger zu niedrig.“`,
        "„Ich glaube nicht, dass Ihr das wart. Ein Böttcher in Wismar hat zu dünn gehobelt, und zufällig hat ihn jemand dafür bezahlt. Aber es steht Euer Zeichen darauf.“ Er dreht die Kappe. „Der Rat muss etwas tun. Sagt mir, was.“",
      ],
      choices: () => [
        {
          id: "zahlen", label: "Die Buße zahlen und jede Tonne ersetzen", cost: 180,
          effect: (s) => { learn(s, "tonnen-ersetzt"); changeReputation(s, 4); },
          outcome: () => "Du lässt die Tonnen auf dem Markt zerschlagen, vor allen Leuten, und die Heringe an die Armen geben. Ellerbrok sieht zu. „Teuer“, sagt er. „Aber man wird sich erinnern.“ (+4 Ansehen)",
        },
        {
          id: "suchen", label: "Den Böttcher zum Reden bringen",
          effect: (s) => {
            if (nextRandom(s) < 0.6) { learn(s, "boettcher-redet"); changeReputation(s, 2); } else changeReputation(s, -3);
          },
          outcome: (s) => has(s, "boettcher-redet")
            ? "Der Böttcher redet nach zwei Bieren. Ein Knecht mit Silberkette habe ihm zehn Mark gegeben, einer aus dem Hause Stenvort. Vor dem Rat will er es nicht wiederholen, aber es spricht sich herum. (+2 Ansehen)"
            : "Als du nach Wismar kommst, ist die Werkstatt leer. Der Böttcher sei nach Reval gezogen, sagen die Nachbarn, sehr plötzlich und mit neuen Stiefeln. Der Verdacht bleibt an dir hängen. (−3 Ansehen)",
        },
        {
          id: "leugnen", label: "Alles abstreiten",
          effect: (s) => changeReputation(s, -4),
          outcome: () => "„Wie Ihr meint“, sagt Ellerbrok und setzt die Kappe wieder auf. Man kann dir nichts beweisen. Auf dem Fischmarkt messen sie jetzt trotzdem nach, wenn dein Zeichen auf der Tonne steht. (−4 Ansehen)",
        },
      ],
    },

    "k2-geruecht": {
      from: "alheyd",
      title: "Ein teurer Hering",
      body: () => [
        "„In der Fischstraße haben sie einen Vers gemacht“, sagt Alheyd. „Er handelt von zwei Heringen, die sich einig sind. Er reimt sich leider.“",
        "„Einen gemeinsamen Preis abzusprechen ist verboten. Bis jetzt lachen sie nur. Willst du warten, bis einer im Rat den Vers versteht?“",
      ],
      choices: () => [
        {
          id: "aufheben", label: "Die Absprache beenden",
          effect: (s) => { s.effects = s.effects.filter((e) => e.kind !== "heringspreis"); learn(s, "absprache-beendet"); changeReputation(s, 2); },
          outcome: () => "Du schreibst nach Hamburg. Die Antwort besteht aus einem Wort: Angsthase. Aber sie hält sich daran, und der Vers kommt aus der Mode. (+2 Ansehen)",
        },
        {
          id: "weiter", label: "Weitermachen",
          effect: (s) => changeReputation(s, -5),
          outcome: () => "Der Vers bekommt eine zweite Strophe. Darin kommt dein Name vor. (−5 Ansehen)",
        },
      ],
    },

    "k2-letzte": {
      from: "alheyd",
      title: "Zehn Wochen",
      body: (s) => [
        `„Du ${sold(s, "hering")}, sie ${morkerke(s)}“, sagt Alheyd, ohne Guten Morgen. „Zehn Wochen bis Martini.“`,
        sold(s, "hering") >= morkerke(s)
          ? "„Du liegst vorn. Sieh nicht zurück, sieh auf den Wind.“"
          : "„Sie liegt vorn. Aber sie hat angefangen zu rechnen, statt zu fahren. Das sehe ich an ihren Briefen.“",
      ],
    },

    "k2-abend": {
      from: "morkerke",
      title: "Der Junge am Ruder",
      body: (s) => [
        has(s, "morkerke-ausgenutzt")
          ? "Sie kommt nicht herein. „Du hast gewonnen“, sagt sie an der Tür. „Ich zahle meine Schulden, auch bei Leuten wie dir. Deshalb sage ich dir etwas.“"
          : `Wobbeke Morkerke bringt diesmal ein großes Fass. „${HERING_ZIEL} Last. Verflucht sollst du sein.“ Sie trinkt auf deinen Sieg, und dann noch einmal, weil es ihr schmeckt. Erst als Alheyd zu Bett gegangen ist, wird sie leise.`,
        "„Ich habe die ‚Sünte Marie‘ gesehen, damals. Herbst 68, mitten im Krieg, im Hafen von Kopenhagen. Ich hatte dort selbst nichts zu suchen, also frag nicht. Sie haben Säcke gelöscht, die ganze Nacht.“",
        "„Am Ruder stand nicht dein Schiffer. Da stand ein Junge, siebzehn vielleicht, mit hellem Haar. Er hat mich angesehen und gelacht, als wäre das alles ein Spiel. Ein Lotse. Bertram hat mich später danach gefragt. Er sah aus wie ein Mann, der die Antwort schon kennt.“",
      ],
    },
  },

  goals: [
    {
      id: "k2-hering", main: true, title: "Der Wettlauf um den Hering",
      text: (s) => `Verkaufe bis Martini 1373 mindestens ${HERING_ZIEL} Last Hering außerhalb von Schonen. Wobbeke Morkerke steht bei ${morkerke(s)} Last.`,
      progress: (s) => ({ value: Math.min(HERING_ZIEL, sold(s, "hering")), target: HERING_ZIEL, unit: "Last" }),
      done: (s) => sold(s, "hering") >= HERING_ZIEL,
      reward: { text: "+6 Ansehen", give: (s) => changeReputation(s, 6) },
    },
    {
      id: "k2-salz", title: "Salz für Schonen",
      text: () => "Der Vogt braucht Salz, bevor die Schwärme kommen. Bring dreißig Last nach Skanör, und er überlässt dir eine eigene Bude am Strand.",
      visible: (s) => answered(s, "k2-strand"),
      delivery: { good: "salz", qty: 30, city: "skanoer", pay: 30, to: "den Vogt von Skanör" },
      reward: {
        text: "Kontor und Vitte in Skanör",
        give: (s) => {
          const k = (s.kontore.skanoer ??= newKontor("skanoer", 60));
          if (!k.workshops.some((w) => w.type === "vitte")) k.workshops.push({ id: nextId(s), type: "vitte", workers: 0, progress: 0 });
          log(s, "story", "Der Vogt von Skanör überlässt dir eine Bude am Strand, mit eigener Vitte. Zur Heringszeit kannst du dort Leute anstellen und selbst einsalzen, solange Salz im Speicher liegt.");
        },
      },
    },
    {
      id: "k2-schiff", title: "Ein zweiter Kiel",
      text: () => "Der Herbst ist kurz. Kauf ein weiteres Schiff.",
      visible: (s) => answered(s, "k2-strand"),
      done: (s) => s.ships.length >= 2,
      reward: { text: "+2 Ansehen", give: (s) => changeReputation(s, 2) },
    },
    {
      id: "k2-osten", title: "Fastenspeise für den Osten",
      visible: (s) => happened(s, "k2-messe"),
      text: () => "Bring zwanzig Last Hering zu den Ordensleuten nach Riga. Sie zahlen gut und beten dafür.",
      delivery: { good: "hering", qty: 20, city: "riga", pay: 48, to: "die Ordensleute in Riga" },
      reward: { text: "+3 Ansehen, zählt für den Wettlauf", give: (s) => { changeReputation(s, 3); count(s, "hering", 20); } },
    },
  ],

  beats: [
    { id: "k2-abend", instant: true, when: (s) => sold(s, "hering") >= HERING_ZIEL, run: (s) => { learn(s, "lotse-gesehen"); deliver(s, "k2-abend"); } },
    { id: "k2-wette", when: (s) => since(s, 1372, 4, 15), run: (s) => deliver(s, "k2-wette") },
    { id: "k2-gefallen", when: (s) => since(s, 1372, 6, 1), run: (s) => deliver(s, "k2-gefallen") },
    {
      id: "k2-messe", when: (s) => since(s, 1372, 8, 1) && inPort(s, "skanoer") && [8, 9, 10].includes(dateOf(s.day).month),
      run: (s) => { cue(s, "k2-messe"); deliver(s, "k2-messe"); },
    },
    {
      id: "k2-brand", when: (s) => answered(s, "k2-messe") && age(s, "k2-messe") >= 14 && inPort(s, "skanoer") && [8, 9, 10].includes(dateOf(s.day).month),
      run: (s) => deliver(s, "k2-brand"),
    },
    { id: "k2-winter", when: (s) => since(s, 1372, 12, 6), run: (s) => deliver(s, "k2-winter") },
    { id: "k2-tonnen", when: (s) => since(s, 1373, 3, 10), run: (s) => deliver(s, "k2-tonnen") },
    { id: "k2-geruecht", when: (s) => since(s, 1373, 6, 10) && has(s, "morkerke-absprache"), run: (s) => deliver(s, "k2-geruecht") },
    { id: "k2-letzte", when: (s) => since(s, 1373, 9, 1), run: (s) => deliver(s, "k2-letzte") },
  ],

  onWin: (s) => {
    changeReputation(s, 4);
    cue(s, "k2-gewonnen", { haus: s.player.familyName, freund: has(s, "morkerke-ausgenutzt", "morkerke-brand") ? "" : "ja" });
    log(s, "story", `Die Schonenfahrer verpachten dem Haus ${s.player.familyName} den besten Platz am Strand von Skanör. (+4 Ansehen)`);
  },
  onFail: (s) => {
    cue(s, "k2-verloren", { haus: s.player.familyName });
    log(s, "warning", "Martini 1373. Der Strand von Skanör geht an das Haus Morkerke.");
  },

  review: (s) => {
    const lines: string[] = [];
    lines.push(has(s, "morkerke-geholfen") ? "Wobbeke Morkerke schuldet dir eine Nacht am Strand. Sie zahlt ihre Schulden."
      : has(s, "morkerke-ausgenutzt") ? "Wobbeke Morkerke hat deinen Namen in ihr Buch geschrieben. Nicht auf die gute Seite."
        : "Wobbeke Morkerke grüßt dich seither auf der Straße. Als Gegner, aber sie grüßt.");
    lines.push(has(s, "fass-geoeffnet") ? "Du weißt, was in Grevenrades Heringstonnen lag. Er weiß, dass du es weißt."
      : has(s, "fass-geliefert") ? "Zwölf schwere Tonnen sind in deinem Namen nach Kopenhagen gegangen."
        : "Grevenrade hat für seine Tonnen ein anderes Schiff gefunden.");
    lines.push(has(s, "taleke-pult") ? "Im Kontor stehen nun zwei Pulte, ein großes und ein kleines." : "Abends sitzt ein Kind an Alheyds Pult und rechnet.");
    lines.push("Am Ruder der „Sünte Marie“ stand im Herbst 1368 ein Junge mit hellem Haar.");
    return lines;
  },
};
