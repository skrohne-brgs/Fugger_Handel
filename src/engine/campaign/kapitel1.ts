// Kapitel 1 „Das Erbe“: vom 1. April 1370 bis Martini 1371.
// Achtung: Wer die Kampagne unbefangen spielen will, liest hier nicht weiter.
import { dayNumberOf } from "../calendar";
import type { CityId } from "../data";
import { nextRandom } from "../rng";
import { cue } from "../scenes";
import { changeReputation } from "../society";
import { book, holdTotal, log, type GameState } from "../state";
import type { Chapter, Choice } from "./types";

export const KAPITEL_1_SILBER = 500;
export const KAPITEL_1_SCHULDEN = { stenvort: 2000, hospital: 600, geseke: 300 } as const;
const MARTINI = dayNumberOf(1371, 11, 11);
/** Stenvorts Aufschlag zu Neujahr auf den offenen Rest */
const AUFSCHLAG = 0.1;

// ---------------------------------------------------------------- Hilfen

const has = (s: GameState, fact: string) => s.campaign!.facts.includes(fact);
const learn = (s: GameState, fact: string) => {
  if (!has(s, fact)) s.campaign!.facts.push(fact);
};
const debt = (s: GameState, id: string) => s.campaign!.debts.find((d) => d.id === id)?.amount ?? 0;
const openSum = (s: GameState) => s.campaign!.debts.reduce((a, d) => a + d.amount, 0);
const reduce = (s: GameState, id: string, by: number) => {
  const d = s.campaign!.debts.find((x) => x.id === id);
  if (d) d.amount = Math.max(0, d.amount - by);
};
const inPort = (s: GameState, city: CityId) => s.ships.some((x) => x.location.kind === "port" && x.location.city === city);
const since = (s: GameState, y: number, m: number, d: number) => s.day >= dayNumberOf(y, m, d);
const answered = (s: GameState, id: string) => s.campaign!.letters.some((l) => l.id === id && l.closed);
const grudge = (s: GameState, by: number) => {
  const r = s.rivals.find((x) => x.family === "Stenvort");
  if (r) r.grudge = Math.max(0, Math.min(100, r.grudge + by));
};
/** Die älteste Kogge des Hauses – oder was davon übrig ist */
const flagship = (s: GameState) => s.ships.find((x) => x.name === "Sünte Marie") ?? s.ships[0];
const mend = (s: GameState, by: number) => {
  const ship = flagship(s);
  if (ship) ship.condition = Math.max(5, Math.min(100, ship.condition + by));
};
const sir = (s: GameState) => `${s.player.gender === "f" ? "Frau" : "Herr"} ${s.player.familyName}`;
const tymmeStays = (s: GameState) => !has(s, "tymme-entlassen");
/** Tymme steht zum Haus: Er wurde bezahlt, oder man hat ihm vergeben */
const tymmeLoyal = (s: GameState) => tymmeStays(s) && (has(s, "tymme-treu") || has(s, "tymme-verziehen"));

export function deliver(s: GameState, id: string): void {
  s.campaign!.letters.push({ id, day: s.day, text: KAPITEL_1.letters[id].body(s) });
}

// ---------------------------------------------------------------- Kapitel

export const KAPITEL_1: Chapter = {
  number: 1,
  title: "Das Erbe",
  years: "1370–71",
  start: dayNumberOf(1370, 4, 1),
  deadline: MARTINI,
  until: "bis Martini",
  opening: "k1-auftakt",
  failText: (s) => `Zu Martini waren noch ${openSum(s)} Mark offen. Hermen Stenvort hat das Haus in der Mengstraße übernommen.`,

  creditors: {
    stenvort: { name: "Hermen Stenvort", note: "Zahlbar zu Martini 1371, sonst fällt ihm das Haus zu. Zu Neujahr schlägt er ein Zehntel auf den offenen Rest." },
    hospital: { name: "Heilig-Geist-Hospital", note: "Für Almosen, die der Oheim versprach. Die Brüder warten geduldig bis Martini." },
    geseke: { name: "Geseke Wulf, Seilerin", note: "Tauwerk für die „Sünte Marie“, per Handschlag vereinbart." },
  },

  letters: {
    testament: {
      from: "bertram",
      title: "Der letzte Brief",
      place: "Lübeck, am Tage Mariä Verkündigung 1370",
      body: (s) => [
        `${s.player.gender === "f" ? "Meine liebe Patentochter" : "Mein lieber Patensohn"},`,
        "wenn du dies liest, hat der Herr mich zu sich gerufen. Das Kontor in der Mengstraße gehört nun dir, ebenso die alte „Sünte Marie“, zehn Last Lüneburger Salz und das Silber, das noch in der Truhe liegt.",
        "Es ist weniger, als du erwartest, und es hängen Schulden daran. Vor drei Jahren war unser Haus gesund. Was dann geschah, schreibe ich hier nicht auf. Ich weiß nicht, wer diesen Brief vor dir öffnet.",
        "Frag Alheyd, sie führt die Bücher. Trau dem Kontobuch. Und sei vorsichtig mit jedem, der dir ungefragt hilft.",
      ],
      sign: () => "Gott befohlen, dein Oheim Bertram",
    },

    glaeubiger: {
      from: "alheyd",
      title: "Drei Gläubiger",
      body: (s) => [
        `„Da bist du ja. Setz dich, ${s.player.firstName}. Ich führe seit einunddreißig Jahren die Bücher dieses Hauses, und so dünn wie heute waren sie nie.“`,
        `„Drei Leute wollen Geld von uns: Hermen Stenvort ${KAPITEL_1_SCHULDEN.stenvort} Mark, das Heilig-Geist-Hospital ${KAPITEL_1_SCHULDEN.hospital} und die Seilerin Geseke Wulf ${KAPITEL_1_SCHULDEN.geseke}. Bis Martini nächsten Jahres muss alles bezahlt sein, sonst nimmt sich Stenvort das Haus. Du kannst jederzeit zahlen, auch in kleinen Teilen. Es steht alles im Auftragsbuch.“`,
        "„Fang mit dem Salz an. Hier liegt es an jeder Ecke, in Danzig, Riga und Reval zahlt man gut dafür. Und komm nicht mit leerem Schiff zurück.“",
        "Sie schlägt das Kontobuch auf und dreht es zu dir. Zwischen zwei Blättern steht ein schmaler, gezackter Rand. „Noch etwas. Hier fehlt eine Seite, aus dem Herbst 1368. Er hat mir nie gesagt, warum.“",
      ],
    },

    heuer: {
      from: "tymme",
      title: "Die Heuer vom letzten Herbst",
      body: (s) => [
        `Der Schiffer der „Sünte Marie“ steht in der Tür und dreht die Mütze in den Händen. „${sir(s)}. Tymme Quast. Elf Jahre fahre ich das Schiff nun schon.“`,
        "„Es ist mir nicht angenehm. Der alte Herr ist uns die Heuer vom Herbst schuldig geblieben. Sechzig Mark, für mich und acht Leute. Im Frühjahr, hat er gesagt.“ Er sieht zum Fenster. „Nun ist Frühjahr.“",
      ],
      choices: () => [
        {
          id: "zahlen", label: "Die Heuer auszahlen", cost: 60,
          effect: (s) => { learn(s, "tymme-treu"); mend(s, 10); },
          outcome: () => "Tymme steckt das Geld ein, ohne nachzuzählen. „Das hätte der Alte auch getan.“ Am Abend dichten seine Leute ungefragt zwei Nähte am Rumpf ab.",
        },
        {
          id: "warten", label: "Um Geduld bitten",
          effect: (s) => learn(s, "tymme-kalt"),
          outcome: () => "Tymme nickt, als hätte er nichts anderes erwartet. „Dann eben im Herbst“, sagt er und setzt die Mütze auf. Im Herbst wird er nicht mehr fragen.",
        },
      ],
    },

    besuch: {
      from: "stenvort",
      title: "Ein Besuch",
      body: () => [
        "Hermen Stenvort setzt sich nicht. Er sieht sich im Kontor um wie jemand, der Maß nimmt.",
        "„Ihr seht Eurem Oheim ähnlich. Hoffen wir, dass Ihr besser rechnet.“ Er legt ein Pergament auf den Tisch. „Zweitausend Mark, geliehen am Johannistag 1369. Darunter sein Siegel.“",
        "„Ihr könnt es Euch leicht machen. Überschreibt mir das Haus noch heute, und wir sind quitt. Das Schiff dürft Ihr behalten.“",
      ],
      choices: () => [
        {
          id: "hoeflich", label: "„Ihr bekommt Euer Geld zu Martini.“",
          outcome: () => "„Zu Martini“, wiederholt Stenvort und rollt das Pergament zusammen. „Ich habe schon viele gehört, die das sagten.“ Er schließt die Tür leise hinter sich.",
        },
        {
          id: "tuer", label: "Ihm die Tür weisen",
          effect: (s) => { learn(s, "stenvort-beleidigt"); grudge(s, 25); changeReputation(s, 3); },
          outcome: () => "Du öffnest die Tür und wartest, bis er geht. Bis zum Abend weiß es die halbe Mengstraße, und im Ratskeller lacht man darüber. Stenvort lacht nicht. (+3 Ansehen)",
        },
        {
          id: "pruefen", label: "Den Schuldschein einem Notar zeigen", cost: 40,
          effect: (s) => learn(s, "schein-verdacht"),
          outcome: () => "Der Notar hält das Pergament gegen das Licht. „Das Siegel ist echt. Nur der Tag ist sonderbar.“ Alheyd schlägt im Reisebuch nach. An Johannis 1369 war Bertram gar nicht in Lübeck. Er war in Bergen.",
        },
      ],
    },

    freund: {
      from: "grevenrade",
      title: "Ein Freund aus Danzig",
      place: "Danzig, in der Woche nach Pfingsten 1370",
      body: () => [
        "Mein liebes Kind,",
        "erst heute höre ich, dass Bertram tot ist. Wir haben zusammen in Bergen gefroren, als wir jünger waren als du jetzt. Er war der ehrlichste Mann, den ich kannte.",
        "Nun ist Friede mit dem Dänen und die See wieder offen, und gerade jetzt wird dir das Silber fehlen. Ich lege einen Wechsel über 400 Mark bei. Keine Zinsen, kein Schein. Nur die Bitte, dass auch du mir einmal einen Gefallen tust.",
      ],
      sign: () => "In alter Freundschaft, Lambert Grevenrade",
      choices: () => [
        {
          id: "annehmen", label: "Den Wechsel einlösen (+400 Mark)",
          effect: (s) => { learn(s, "grevenrade-gefallen"); book(s, "sonstiges", 400); },
          outcome: () => "Der Wechsler am Kohlmarkt zahlt ohne Zögern aus. Alheyd trägt die Summe ein und lässt die Spalte daneben frei. „Vierhundert Mark für einen Gefallen“, sagt sie. „Ich wüsste gern, für welchen.“",
        },
        {
          id: "ablehnen", label: "Mit Dank zurückschicken",
          effect: (s) => { learn(s, "grevenrade-abgelehnt"); changeReputation(s, 2); },
          outcome: () => "Du schickst den Wechsel mit freundlichen Worten zurück. Alheyd siegelt den Brief. „Dein Oheim hat zuletzt keinen Brief aus Danzig mehr beantwortet“, sagt sie. „Ich habe ihn nie gefragt, warum.“ (+2 Ansehen)",
        },
      ],
    },

    seilerin: {
      from: "geseke",
      title: "Die Seilerin",
      body: (s) => [
        "Sie hat Hanffasern an den Ärmeln und bleibt an der Schwelle stehen. „Mein Mann ist zu Pfingsten gestorben. Die Reeperbahn läuft weiter, aber den Hanf muss ich bezahlen, bevor ich ein Seil daraus drehe.“",
        `„Es sind noch ${debt(s, "geseke") || KAPITEL_1_SCHULDEN.geseke} Mark offen, für das Tauwerk der ‚Sünte Marie‘. Ein Papier habe ich nicht. Euer Oheim und mein Mann haben sich die Hand darauf gegeben. Bis Martini kann ich nicht warten.“`,
      ],
      choices: (s): Choice[] => [
        {
          id: "zahlen", label: "Alles sofort bezahlen", cost: debt(s, "geseke"),
          effect: (x) => { x.campaign!.paid += debt(x, "geseke"); reduce(x, "geseke", 9999); learn(x, "geseke-bezahlt"); changeReputation(x, 4); mend(x, 15); },
          outcome: () => "Geseke zählt das Geld zweimal, dann gibt sie dir die Hand darauf, wie ihr Mann es getan hätte. Zwei Tage später liegt neues Tauwerk an Bord. Sie hat es nicht berechnet. (+4 Ansehen)",
        },
        {
          id: "warten", label: "Sie auf Martini vertrösten",
          effect: (x) => learn(x, "geseke-wartet"),
          outcome: () => "„Martini“, sagt sie. „Das ist lang für drei Kinder.“ Sie geht, ohne die Tür zu schließen.",
        },
        {
          id: "bestreiten", label: "Die Forderung bestreiten, sie hat keinen Beweis",
          effect: (x) => { reduce(x, "geseke", 9999); learn(x, "geseke-betrogen"); changeReputation(x, -6); },
          outcome: () => "Geseke sagt lange nichts. Dann geht sie. Alheyd streicht den Posten aus dem Buch und schreibt daneben: nicht bezahlt. In den Gassen um St. Jakobi grüßt dich niemand mehr. (−6 Ansehen)",
        },
      ],
    },

    faden: {
      from: "alheyd",
      title: "Die fehlende Seite",
      body: () => [
        "Alheyd hat den Einband des Kontobuchs mit einem Messer geöffnet. „Einunddreißig Jahre, und ich habe nie unter das Leder gesehen.“",
        "Vor ihr liegt ein gefalteter Zettel. Zwei Mark an Arnd Kröpelin, Stadtschreiber zu Stralsund, für Verwahrung. Das Datum: vier Wochen vor Bertrams Tod.",
        "„Er hat die Seite nicht vernichtet“, sagt sie. „Er hat sie weggebracht. Wenn unser Schiff in Stralsund liegt, frag nach diesem Mann.“",
      ],
    },

    stadtschreiber: {
      from: "arnd",
      title: "Die halbe Seite",
      body: () => [
        "Arnd Kröpelin verriegelt die Tür, bevor er spricht. „Er sagte: Gebt es dem, der mein Haus erbt, und sonst niemandem. Ich habe es nicht gelesen.“ Er wird rot. „Nur einmal.“",
        "Es ist eine halbe Seite, grob abgerissen. Bertrams Schrift, eng und hastig: vierzig Last Roggen, zu Danzig bei Nacht geladen, auf meinem eigenen Schiff und ohne mein Wissen. Gelöscht zu Kopenhagen, da doch bei Leib und Gut verboten war, dem Dänen Korn zu bringen.",
        "Darunter steht der Anfang einer Hausmarke, zwei Striche und unten ein halber Balken. Der Riss geht mitten hindurch.",
        "„Mitten im Krieg“, flüstert Arnd. „Dafür verliert man den Kopf. Wo die andere Hälfte ist, wusste er selbst nicht.“",
      ],
    },

    tymme: {
      from: "tymme",
      title: "Was Tymme weiß",
      body: (s) => has(s, "tymme-treu")
        ? [
          "Du brauchst nicht zu fragen. Tymme sieht das Blatt in deiner Hand und setzt sich.",
          "„Im Herbst 68 lag ich in Danzig. Nachts kam einer mit einem Brief, darunter das Siegel des alten Herrn. Korn laden, nach Visby. Erst auf See gab der Lotse mir den neuen Kurs. Ich hätte umkehren müssen. Er legte hundert Mark auf den Tisch, und ich bin nicht umgekehrt.“",
          "„Bertram hat es ein Jahr später erfahren. Er hat mich nicht hinausgeworfen. Er hat mich gar nicht mehr angesehen. Das war schlimmer.“",
        ]
        : [
          "Tymme liest die halbe Seite langsam. Dann gibt er sie dir zurück.",
          "„Ja“, sagt er. „Das war ich. In Danzig, nachts, mit einem Brief vom alten Herrn. Wenigstens stand sein Siegel darunter. Mehr sage ich nicht. Ihr habt mich im Frühjahr warten lassen, nun wartet Ihr.“",
        ],
      choices: (s): Choice[] => [
        {
          id: "verzeihen", label: "„Du bleibst mein Schiffer.“",
          effect: (x) => learn(x, "tymme-verziehen"),
          outcome: () => has(s, "tymme-treu")
            ? "Tymme steht auf und findet lange kein Wort. „Wenn Ihr den sucht, der den Brief geschrieben hat“, sagt er schließlich, „dann fahre ich Euch hin. Egal wohin.“"
            : "Damit hat er nicht gerechnet. An der Tür dreht er sich noch einmal um. „Der Mann mit dem Brief sprach wie einer aus Danzig“, sagt er. „Und er hatte es nicht eilig. Er kannte das Haus.“",
        },
        {
          id: "entlassen", label: "Ihn entlassen",
          effect: (x) => { learn(x, "tymme-entlassen"); mend(x, -10); },
          outcome: () => "Tymme holt seinen Seesack selbst von Bord. Drei seiner Leute gehen mit ihm. Der neue Schiffer kennt das alte Schiff nicht und setzt es gleich am ersten Tag hart gegen den Kai.",
        },
      ],
    },

    diele: {
      from: "grevenrade",
      title: "In der Diele zu Danzig",
      body: (s) => [
        `Lambert Grevenrade umarmt dich, bevor du deinen Namen sagen kannst. „Du hast Bertrams Stirn.“ Er lässt Wein bringen und einen Braten${has(s, "grevenrade-abgelehnt") ? " und verliert kein Wort über den zurückgeschickten Wechsel" : ""}.`,
        "Du erzählst ihm nur, dass im Kontobuch eine Seite fehlte und dass eine halbe Hausmarke darauf steht. Er dreht den Becher in der Hand. „Zwei Striche und ein Balken? So zeichnet Hermen Stenvort. Der hat in diesem Krieg an jedem verdient.“",
        "Er schüttelt den Kopf. „Vierzig Last Roggen für den Dänen, auf Bertrams Kiel. Kein Wunder, dass es ihn umgebracht hat.“ Dann beugt er sich vor. „Lass mir das Blatt hier. In Lübeck ist es nicht sicher.“",
      ],
      choices: () => [
        {
          id: "behalten", label: "Die Seite behalten",
          effect: (s) => learn(s, "seite-behalten"),
          outcome: () => "„Natürlich“, sagt er. „Es gehört dir.“ Er lächelt, aber er sieht dabei auf deine Tasche.",
        },
        {
          id: "abschrift", label: "Ihm eine Abschrift geben",
          effect: (s) => learn(s, "seite-abschrift"),
          outcome: () => "Sein Schreiber kopiert die Zeilen in schöner Schrift. Grevenrade liest sie langsam und legt sie ins Feuer. „Je weniger davon herumliegt, desto besser für dich.“",
        },
        {
          id: "lassen", label: "Ihm die Seite anvertrauen",
          effect: (s) => learn(s, "seite-weg"),
          outcome: () => "Er schließt das Blatt in eine eiserne Lade und steckt den Schlüssel ein. Zum Abschied gibt er dir ein Fässchen Rheinwein für Alheyd mit. Sie wird es nie anbrechen.",
        },
      ],
    },

    neujahr: {
      from: "stenvort",
      title: "Zum neuen Jahr",
      place: "Lübeck, am Neujahrstag 1371",
      body: (s) => [
        `${sir(s)},`,
        `wie vereinbart schlage ich zum neuen Jahr ein Zehntel auf den offenen Betrag. Eure Schuld beläuft sich damit auf ${debt(s, "stenvort")} Mark.`,
        "Ich habe mir erlaubt, einen Baumeister in die Mengstraße zu schicken. Er meint, das Dach müsse erneuert werden. Das hat Zeit bis Martini.",
      ],
      sign: () => "Hermen Stenvort",
    },

    schnee: {
      from: "alheyd",
      title: "Schnee in der Mengstraße",
      body: () => [
        "Seit drei Tagen liegt die Feder unberührt auf dem Pult. Alheyd sitzt in Decken gewickelt am Ofen und hustet. „Es ist nur der Winter“, sagt sie. „Den hatte ich schon neunundfünfzig Mal.“",
        "Das Buch liegt aufgeschlagen auf ihren Knien, aber sie blättert nicht um.",
      ],
      choices: () => [
        {
          id: "arzt", label: "Den Arzt holen", cost: 50,
          effect: (s) => learn(s, "alheyd-arzt"),
          outcome: () => "Der Arzt verordnet Honig, Thymian und Ruhe. Zu Lichtmess steht Alheyd wieder am Pult. Sie hat seine Rechnung eingetragen, unter „unnötige Ausgaben“. Daneben liegt ein Paar neue Handschuhe für dich.",
        },
        {
          id: "sitzen", label: "Den Abend bei ihr bleiben",
          effect: (s) => learn(s, "alheyd-abend"),
          outcome: () => "Ihr redet, bis die Kerze herunterbrennt. Von Bertram, der in Bergen eine Frau liebte und sie nie fragte. Und von seinem besten Freund, mit dem er jeden Winter Briefe wechselte. „Bis zum Winter 69“, sagt sie. „Danach kam keiner mehr.“",
        },
        {
          id: "arbeiten", label: "Die Bücher selbst weiterführen",
          effect: (s) => learn(s, "alheyd-allein"),
          outcome: () => "Du nimmst ihr das Buch von den Knien und rechnest bis Mitternacht. Im März steht sie wieder am Pult. Sie verbessert zwei deiner Zahlen und sagt nichts dazu.",
        },
      ],
    },

    gericht: {
      from: "alheyd",
      title: "Johannis 1369",
      body: () => [
        "Alheyd legt das Reisebuch neben den Schuldschein. „An dem Tag, an dem Bertram das hier gesiegelt haben soll, hat er in Bergen Stockfisch verladen. Vor zwei Zeugen.“",
        "„Du kannst damit vor den Rat ziehen. Oder du sagst es Stenvort unter vier Augen und lässt ihn selbst rechnen, was ihm sein guter Name wert ist.“",
      ],
      choices: (s): Choice[] => [
        {
          id: "rat", label: "Vor den Rat ziehen", cost: 60,
          effect: (x) => {
            grudge(x, 20);
            learn(x, "stenvort-verklagt");
            if (nextRandom(x) < 0.65) {
              learn(x, "gericht-gewonnen");
              reduce(x, "stenvort", 600);
              changeReputation(x, 4);
            } else changeReputation(x, -2);
          },
          outcome: () => has(s, "gericht-gewonnen")
            ? "Zwei Stunden lang streiten die Herren über einen einzigen Tag im Kalender. Dann entscheiden sie: Der Schein gilt, aber nicht in dieser Höhe. 600 Mark weniger. Stenvort sieht dich beim Hinausgehen an, als sähe er dich zum ersten Mal. (+4 Ansehen)"
            : "Ein Schreibfehler, sagt Stenvort. Der Rat glaubt ihm, er sitzt mit dreien von ihnen in der Zirkelgesellschaft. Die Schuld bleibt, wie sie ist, und das Gericht kostet dich sechzig Mark. (−2 Ansehen)",
        },
        {
          id: "vergleich", label: "Es ihm unter vier Augen sagen",
          effect: (x) => { learn(x, "stenvort-vergleich"); reduce(x, "stenvort", 300); },
          outcome: () => "Stenvort liest die Zeile im Reisebuch zweimal. „Der Schein wurde mir verkauft“, sagt er schließlich. „Ich habe nicht gefragt, von wem.“ Er streicht 300 Mark und wünscht dir einen guten Tag.",
        },
        {
          id: "schweigen", label: "Nichts davon sagen",
          effect: (x) => learn(x, "schein-verschwiegen"),
          outcome: () => "Du schließt beides in die Truhe. Manches Wissen ist mehr wert, solange niemand davon weiß.",
        },
      ],
    },

    kai: {
      from: "tymme",
      title: "Nachts am Kai",
      body: () => [
        "Tymme klopft, als es schon dunkel ist. „Zwei Männer fragen in den Schenken nach der ‚Sünte Marie‘. Wann sie liegt, wer an Bord schläft. Einer hatte einen Bohrer im Gürtel.“",
        "„Gebt mir vierzig Mark für vier Mann und ein Fass Bier, dann bleibt das Schiff trocken.“",
      ],
      choices: () => [
        {
          id: "wache", label: "Die Wache bezahlen", cost: 40,
          effect: (s) => learn(s, "kai-bewacht"),
          outcome: () => "In der dritten Nacht springen zwei Männer ins Hafenwasser, einer ohne Schuhe. Tymme bringt dir am Morgen den Bohrer. Auf dem Griff ist nichts eingeritzt.",
        },
        {
          id: "nein", label: "Abwinken",
          effect: (s) => { learn(s, "kai-schaden"); mend(s, -30); },
          outcome: () => "Vier Tage später steht das Wasser kniehoch in der Bilge. Drei saubere Löcher unter der Wasserlinie. Tymme sagt nichts. Er hat sie schon verstopft.",
        },
      ],
    },

    loecher: {
      from: "alheyd",
      title: "Löcher im Rumpf",
      body: () => [
        "„Setz dich“, sagt Alheyd. „In der ‚Sünte Marie‘ steht das Wasser kniehoch. Drei saubere Löcher unter der Wasserlinie, mit einem Bohrer gemacht.“",
        "„In den Schenken wusste man seit Tagen, dass sich jemand nach dem Schiff erkundigt. Uns hat es keiner gesagt.“ Sie sieht dich über das Buch hinweg an. „Früher hätte uns das einer gesagt.“",
      ],
    },

    erspartes: {
      from: "alheyd",
      title: "Der Strumpf",
      body: () => [
        "Alheyd wartet, bis die anderen gegangen sind. Dann stellt sie einen Wollstrumpf auf das Pult. Er klirrt.",
        "„Zweihundertfünfzig Mark. Einunddreißig Jahre lang ein paar Witten in der Woche. Es sollte für mein Begräbnis sein und für einen Platz bei den Beginen.“ Sie schiebt ihn dir hin. „Ein Kaufmann ohne Silber hat nur ein Boot.“",
      ],
      choices: () => [
        {
          id: "nehmen", label: "Das Geld annehmen (+250 Mark)",
          effect: (s) => { learn(s, "alheyd-erspartes"); book(s, "sonstiges", 250); },
          outcome: () => "Sie schreibt es nicht ins Buch. „Das merken wir uns beide auch so“, sagt sie und legt den leeren Strumpf ordentlich zusammen.",
        },
        {
          id: "ablehnen", label: "Es nicht annehmen",
          effect: (s) => learn(s, "alheyd-abgelehnt"),
          outcome: () => "Du schiebst den Strumpf zurück. „Dann sieh zu, dass du es nicht bereust“, sagt sie, und ihre Stimme ist rauer als sonst.",
        },
      ],
    },

    mahnung: {
      from: "alheyd",
      title: "Zwölf Wochen",
      body: (s) => [
        `„Zwölf Wochen bis Martini“, sagt Alheyd, „und noch ${openSum(s)} Mark offen.“ Sie hat die Zahl zweimal unterstrichen.`,
        "„Wenn es knapp wird: Im Kontobuch findest du, wer uns Geld leiht. Eine neue Schuld ist keine schöne Sache. Aber ein Darlehen hat Zinsen, und Stenvort hat einen Baumeister.“",
      ],
    },

    quittung: {
      from: "alheyd",
      title: "Quittiert",
      body: (s) => [
        "Alheyd zieht unter die letzte Zeile einen Strich, langsam und sehr gerade. „Bezahlt. Bis auf den letzten Witten.“",
        ...(has(s, "geseke-betrogen") ? ["Bei einer Zeile hält sie die Feder an. „Die Seilerin ausgenommen. Ich habe es aufgeschrieben, wie es war.“"] : []),
        has(s, "seite-gefunden")
          ? "Dann schiebt sie dir Stenvorts Quittung hin. Unten steht seine Hausmarke, zwei Striche und ein Balken. „Sieh genau hin. Bei ihm liegt der Balken oben. Auf Bertrams Seite liegt er unten.“ Sie nimmt die Brille ab. „Stenvort ist ein Geier. Aber er war es nicht.“"
          : "Dann schiebt sie dir das Kontobuch hin, aufgeschlagen beim Herbst 1368. „Damit ist das Haus gerettet. Aber wer es ruiniert hat, weißt du noch immer nicht.“",
        "„Du kannst das Kapitel im Auftragsbuch abschließen, wann du willst. Oder du nutzt die Zeit bis Martini.“",
      ],
    },
  },

  goals: [
    {
      id: "schulden", main: true, title: "Die Schulden des Oheims",
      text: () => "Zahle alle Gläubiger aus, bevor zu Martini 1371 die Frist verstreicht. Sonst verliert dein Haus das Kontor.",
      progress: (s) => ({ value: s.campaign!.paid, target: s.campaign!.paid + openSum(s), unit: "Mark" }),
      done: (s) => openSum(s) === 0,
    },
    {
      id: "salz", title: "Zehn Last Salz",
      text: () => "Bring das Salz aus Lübeck fort und verkaufe es, wo man es braucht: in Danzig, Riga, Reval oder auf Schonen.",
      done: (s) => s.stats.sold > 0 && s.stats.voyages > 0,
      reward: { text: "+2 Ansehen", give: (s) => changeReputation(s, 2) },
    },
    {
      id: "heimkehr", title: "Nicht leer heimkehren",
      text: () => "Lauf mit mindestens zwanzig Last Ware aus einem anderen Hafen wieder in Lübeck ein.",
      visible: (s) => s.campaign!.goals.includes("salz"),
      done: (s) => s.stats.voyages > 1 && has(s, "volle-heimkehr"),
      reward: { text: "+2 Ansehen", give: (s) => changeReputation(s, 2) },
    },
    {
      id: "haefen", title: "Mit eigenen Augen",
      text: () => "Lerne die Preise in sechs Städten kennen.",
      progress: (s) => ({ value: Math.min(6, Object.keys(s.knowledge).length), target: 6, unit: "Städte" }),
      done: (s) => Object.keys(s.knowledge).length >= 6,
      reward: { text: "+3 Ansehen", give: (s) => changeReputation(s, 3) },
    },
    {
      id: "seite", title: "Die fehlende Seite",
      visible: (s) => s.campaign!.beats.includes("faden"),
      text: (s) => !has(s, "seite-gefunden")
        ? "Lauf mit einem Schiff Stralsund an und frag nach dem Stadtschreiber Arnd Kröpelin."
        : !answered(s, "tymme")
          ? "Der Roggen fuhr auf der „Sünte Marie“. Ihr Schiffer muss davon wissen."
          : "Der Roggen kam aus Danzig. Dort lebt auch Bertrams alter Freund Lambert Grevenrade. Lauf mit einem Schiff Danzig an.",
      done: (s) => answered(s, "diele"),
      reward: { text: "+3 Ansehen", give: (s) => changeReputation(s, 3) },
    },
    {
      id: "kompanie", title: "Einer von ihnen",
      visible: (s) => since(s, 1370, 9, 1) || s.player.rank > 0,
      text: () => "Werde in die Kaufleutekompanie aufgenommen (unter „Haus & Rat“). Wer dazugehört, dem hört man zu.",
      done: (s) => s.player.rank >= 1,
      reward: { text: "+3 Ansehen", give: (s) => changeReputation(s, 3) },
    },
  ],

  beats: [
    // Sofort: Beobachtungen und der Abschluss
    {
      id: "volle-heimkehr", instant: true,
      when: (s) => s.stats.voyages > 1 && s.campaign!.goals.includes("salz") && s.campaign!.facts.includes("auswaerts-geladen") &&
        s.ships.some((x) => x.location.kind === "port" && x.location.city === "luebeck" && holdTotal(x) >= 20),
      run: (s) => learn(s, "volle-heimkehr"),
    },
    {
      id: "auswaerts-geladen", instant: true,
      when: (s) => s.ships.some((x) => holdTotal(x) >= 20 && x.location.kind === "sea" && x.location.to === "luebeck"),
      run: (s) => learn(s, "auswaerts-geladen"),
    },
    {
      id: "quittung", instant: true,
      when: (s) => openSum(s) === 0,
      run: (s) => deliver(s, "quittung"),
    },
    // Die Spur der fehlenden Seite geht allem anderen vor
    {
      id: "seite",
      when: (s) => s.campaign!.beats.includes("faden") && inPort(s, "stralsund"),
      run: (s) => {
        learn(s, "seite-gefunden");
        cue(s, "k1-seite");
        deliver(s, "stadtschreiber");
      },
    },
    {
      // Rettungsanker: Wer alles an die Gläubiger gegeben hat, käme sonst nie wieder auf die Beine
      id: "erspartes",
      when: (s) => s.player.money < 120 && openSum(s) > 0 && [...s.ships, ...Object.values(s.kontore)].every((h) => !h || holdTotal(h) < 5),
      run: (s) => deliver(s, "erspartes"),
    },
    { id: "tymme", when: (s) => answered(s, "stadtschreiber"), run: (s) => deliver(s, "tymme") },
    { id: "diele", when: (s) => answered(s, "tymme") && inPort(s, "danzig"), run: (s) => deliver(s, "diele") },
    // Der Lauf des Jahres
    { id: "heuer", when: () => true, run: (s) => deliver(s, "heuer") },
    { id: "besuch", when: (s) => since(s, 1370, 4, 20), run: (s) => deliver(s, "besuch") },
    { id: "freund", when: (s) => since(s, 1370, 6, 8), run: (s) => deliver(s, "freund") },
    { id: "faden", when: (s) => since(s, 1370, 6, 25), run: (s) => deliver(s, "faden") },
    { id: "seilerin", when: (s) => since(s, 1370, 7, 20) && debt(s, "geseke") > 0, run: (s) => deliver(s, "seilerin") },
    {
      id: "neujahr", when: (s) => since(s, 1371, 1, 1) && debt(s, "stenvort") > 0,
      run: (s) => {
        const d = s.campaign!.debts.find((x) => x.id === "stenvort")!;
        d.amount += Math.round(d.amount * AUFSCHLAG);
        log(s, "warning", `Stenvort schlägt zu Neujahr ein Zehntel auf den offenen Rest. Du schuldest ihm nun ${d.amount} Mark.`);
        deliver(s, "neujahr");
      },
    },
    { id: "schnee", when: (s) => since(s, 1371, 1, 18), run: (s) => deliver(s, "schnee") },
    { id: "gericht", when: (s) => since(s, 1370, 9, 12) && has(s, "schein-verdacht") && debt(s, "stenvort") > 0, run: (s) => deliver(s, "gericht") },
    {
      id: "kai", // Wer in Danzig nach der Seite gefragt hat, bekommt früher Besuch
      when: (s) => (since(s, 1371, 5, 20) || (answered(s, "diele") && since(s, 1370, 10, 20))) && s.ships.length > 0,
      run: (s) => {
        if (tymmeLoyal(s)) return deliver(s, "kai");
        learn(s, "kai-schaden");
        mend(s, -30);
        deliver(s, "loecher");
      },
    },
    { id: "mahnung", when: (s) => since(s, 1371, 8, 19) && openSum(s) > 0, run: (s) => deliver(s, "mahnung") },
  ],

  onWin: (s) => {
    changeReputation(s, 5);
    cue(s, "k1-gerettet", { haus: s.player.familyName, name: s.player.firstName, seite: has(s, "seite-gefunden") ? "ja" : "" });
    log(s, "story", `Das Haus ${s.player.familyName} ist frei von den Schulden des Oheims. (+5 Ansehen)`);
  },
  onFail: (s) => {
    cue(s, "k1-verloren", { haus: s.player.familyName });
    log(s, "warning", `Zu Martini sind noch ${openSum(s)} Mark offen. Hermen Stenvort lässt sich die Schlüssel zum Kontor geben.`);
  },

  review: (s) => {
    const lines: string[] = [];
    lines.push(has(s, "geseke-bezahlt") ? "Geseke Wulf hat ihre Werkstatt behalten. Sie wird sich daran erinnern."
      : has(s, "geseke-betrogen") ? "Geseke Wulf musste ihre Reeperbahn verkaufen. Sie wird sich daran erinnern."
        : "Geseke Wulf hat ihr Geld bekommen.");
    lines.push(!tymmeStays(s) ? "Tymme Quast fährt nicht mehr für dich. Niemand weiß, auf welchem Schiff er angeheuert hat."
      : tymmeLoyal(s) ? "Tymme Quast fährt weiter für dich, und er würde für dich durchs Eis fahren."
        : "Tymme Quast fährt weiter für dich. Mehr als nötig sagt er nicht.");
    if (has(s, "alheyd-erspartes")) lines.push("Alheyds Strumpf ist noch leer. Sie hat es nie erwähnt.");
    if (has(s, "grevenrade-gefallen")) lines.push("Du schuldest Lambert Grevenrade einen Gefallen.");
    lines.push(!has(s, "seite-gefunden") ? "Die fehlende Seite liegt noch immer in Stralsund."
      : has(s, "seite-weg") ? "Bertrams halbe Seite liegt in einer eisernen Lade in Danzig."
        : "Bertrams halbe Seite liegt in deiner Truhe. Die andere Hälfte hat ein anderer.");
    if (has(s, "stenvort-verklagt") || has(s, "stenvort-beleidigt")) lines.push("Hermen Stenvort vergisst nicht, wie du mit ihm umgesprungen bist.");
    else if (has(s, "schein-verschwiegen")) lines.push("Du weißt etwas über Stenvorts Schuldschein, das er nicht weiß.");
    return lines;
  },
};
