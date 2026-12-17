// Texte für die Chronik: Monatsbilder, feste Tage, Gerüchte.
// Sie tragen die Atmosphäre – die Spielwerte stehen in data.ts und market.ts.

export const MONTH_FLAVOR: Record<number, string[]> = {
  1: [
    "Eis und Frost. Die Koggen liegen abgetakelt in den Häfen, die Kaufleute rechnen in ihren Schreibstuben.",
    "Ein bitterer Januar. Auf der Trave treiben Eisschollen, in den Dielen brennen die Feuer.",
  ],
  2: [
    "Die Fastenzeit naht – in allen Städten fragt man nach Hering und Stockfisch.",
    "Noch hält der Winter das Land im Griff, doch die Pfaffen predigen schon vom Fasten. Fisch wird teuer.",
  ],
  3: [
    "Das Eis wird mürbe. Auf den Werften kalfatern die Zimmerleute die Rümpfe mit Werg und Teer.",
    "Die Tage werden länger. Schiffer und Knechte verdingen sich für die neue Fahrenszeit.",
  ],
  4: [
    "Die Ostsee ist frei. Die ersten Schiffe laufen nach Livland aus.",
    "Frühjahrsstürme peitschen die See, doch die Kaufleute drängt es hinaus.",
  ],
  5: [
    "Die Flüsse im Osten tauen. Bald brechen die Nowgorodfahrer zum Peterhof auf.",
    "Milde Winde. In den Häfen herrscht Gedränge an den Kränen.",
  ],
  6: [
    "Mittsommer. Gute Winde auf der Ostsee, lange helle Nächte im Norden.",
    "Johannisfeuer brennen an den Küsten. Die Fahrenszeit ist auf ihrem Höhepunkt.",
  ],
  7: [
    "In Preußen und Livland steht das Korn hoch auf den Feldern.",
    "Ein heißer Sommer. In den Gassen von Lübeck stinkt es nach Fisch und Teer.",
  ],
  8: [
    "Auf Schonen beginnt die Heringsmesse. Fischer, Salzer und Böttcher strömen nach Skanör.",
    "Die Heringsschwärme stehen so dicht im Sund, dass man sie mit Händen greifen könnte – so erzählen die Schiffer.",
  ],
  9: [
    "Erntezeit. In Danzig und Riga füllen sich die Kornspeicher.",
    "Michaelis naht. Die Bauern bringen das Korn auf die Märkte.",
  ],
  10: [
    "Die Schonische Messe geht zu Ende. Wer Salz brachte, kehrt mit Hering heim.",
    "Herbststürme ziehen auf. Kluge Schiffer suchen den nächsten Hafen.",
  ],
  11: [
    "Martini naht. Nach altem Brauch ruht dann die Schifffahrt bis Petri Stuhlfeier.",
    "Graue Novembertage. Die letzten Schiffe eilen heimwärts.",
  ],
  12: [
    "Die Häfen im Osten frieren zu. Wer jetzt noch auf See ist, dem helfe Gott.",
    "Advent. In den Kirchen brennen die Wachskerzen – teuer bezahlt aus Nowgorod.",
  ],
};

export interface FixedDay {
  month: number;
  day: number;
  /** nur in diesem Jahr (historisches Ereignis) */
  year?: number;
  text: string;
}

export const FIXED_DAYS: FixedDay[] = [
  {
    month: 5, day: 24, year: 1370,
    text: "In Stralsund wird der Friede mit König Waldemar von Dänemark besiegelt. Die Städte erhalten die Schonischen Burgen auf fünfzehn Jahre – die Hanse steht auf dem Gipfel ihrer Macht.",
  },
  { month: 11, day: 11, text: "Martini. Nach dem Brauch der Städte ruht nun die Schifffahrt. Wer dennoch ausläuft, trotzt den Winterstürmen." },
  { month: 2, day: 22, text: "Petri Stuhlfeier. Die Fahrenszeit ist eröffnet – die Schiffe dürfen wieder auslaufen." },
  { month: 12, day: 25, text: "Weihnachten. Die Glocken der Marienkirche läuten über Lübeck." },
];

export const SHIP_NAMES = [
  "Sünte Jürgen", "Gottes Gnade", "Der Pelikan", "Sünte Nikolaus", "Die Hoffnung",
  "Sünte Gertrud", "Der Wilde Mann", "Die Rose", "Sünte Anna", "Der Schwan",
  "Sünte Jakob", "Das Einhorn", "Sünte Katharina", "Der Greif", "Die Taube",
];

export const RUMOR_SOURCES = [
  "Ein Schiffer aus {from} berichtet",
  "Man erzählt sich in den Schenken",
  "Ein Bote bringt Nachricht",
  "In der Börse munkelt man",
  "Ein Fuhrmann weiß zu berichten",
];
