# Kogge & Kontor – Spielkonzept

*Ein Kaufmannsleben zur Zeit der Hanse.* Eine rundenbasierte Handels- und Lebenssimulation, deren Spielmechaniken
an „Die Fugger II“ (1996) angelehnt sind. Name, Geschichte, Texte, Karte und Grafik sind eigenständig.

## Leitgedanke: Atmosphäre

Was Fugger II ausgemacht hat, war die Atmosphäre aus Geschichte und Spielmechanik. Daran richtet sich jede Entscheidung aus:

- **Eine persönliche Geschichte:** Man erbt das heruntergekommene Handelshaus eines Oheims in Lübeck und soll
  den Familiennamen wieder zu Ehren bringen. Später kommen Heirat, Kinder, Alter und Erbfolge dazu.
- **Die Welt erzählt mit:** Eine Chronik berichtet in zeitgemäßer Sprache von Monaten, Festtagen, Wetter, Gerüchten
  und historischen Ereignissen (z. B. Stralsunder Frieden, 24. Mai 1370).
- **Der Kalender prägt das Spiel:** Zwischen Martini und Petri Stuhlfeier ruht eigentlich die Schifffahrt.
  Im Winter frieren die Häfen im Osten zu. Der Hering kommt im Herbst von der Schonischen Messe, das Korn nach der Ernte
  aus Preußen und Livland, in der Fastenzeit verlangt man Fisch.
- **Wissen ist Ware:** Preise kennt man nur dort, wo eigene Schiffe liegen, und in Lübeck, wo das Kontor steht.
  Alles andere sind veraltete Notizen oder Gerüchte.
- **Optik:** eine alte Seekarte auf Pergament, Fraktur und Fell-Schriften, Hansefarben Rot und Weiß.

## Rahmen

- **Zeit:** ab dem 1. April 1370. Eine Runde entspricht einer Woche.
- **Ort:** 16 Häfen zwischen London und Nowgorod. Dazu gehören Hansestädte, die vier großen Kontore
  (Brügge, London, Bergen, Nowgorod) und fremde Häfen (Stockholm, Skanör).
- **Spieler:** zunächst ein Spieler. Computergegner folgen in Phase 8.
- **Ziel (Endausbau):** vom einfachen Kaufmann zum Sprecher des Hansetags aufsteigen. Das entspricht dem Kaiser bei Fugger II.

## Mechaniken: Vorbild und Umsetzung

| Fugger II | Kogge & Kontor | Phase |
|---|---|---|
| Runden, 16 Städte | Wochenrunden, 16 Häfen, Kalender mit Jahreszeiten | 1 ✅ |
| Handel zwischen Städten | 12 Waren, Preise aus Angebot und Nachfrage, Marktsättigung | 1 ✅ |
| Transport | Kogge und Schnigge auf Seewegen, Reisedauer, Stürme, Verschleiß | 1 ✅ |
| – | Eis im Winter, Wissen nur vor Ort, Gerüchte | 1 ✅ |
| Betriebe und Arbeiter | Werkstätten (Brauerei, Salzsiederei, Weberei …), Lager im Kontor | 2 |
| Geld | Kredite, Zinsen, Pfundzoll, Steuern, Jahresbilanz | 3 |
| Ansehen und Titel | Bürger → Ratsherr → Bürgermeister → Ältermann → Sprecher des Hansetags | 4 |
| Politik | Ratswahlen, Ämter mit Vorteilen, Stimmenkauf | 4 |
| Familie | Alter, Brautwerbung, Mitgift, Kinder, Tod und Erbe | 5 |
| Illegales | Bestechung, Sabotage, Gerüchte streuen, Kaperbriefe und Seeräuber, Gericht | 6 |
| Ereignisse | Pest, Stadtbrand, Missernte, Krieg mit Dänemark, Handelssperren | 7 |
| Gegner | Konkurrierende Handelshäuser (Computer) | 8 |
| – | Klang, Feinschliff, Mac-Release | 9 |

## Phase 1 (umgesetzt)

- Erbschaft per Testament (Einleitung), Startkapital 1000 Mark, die Kogge „Sünte Marie“ mit 10 Last Salz.
- Marktmodell: Jeder Hafen hat Vorräte je Ware. Der Preis steigt, wenn eine Ware knapp ist, und fällt, wenn sie reichlich vorhanden ist.
  Jede gekaufte Last verteuert die nächste, jede verkaufte drückt den Preis.
  Die Vorräte erholen sich wöchentlich und streben einem Gleichgewicht zu, das von Erzeugung, Verbrauch und Jahreszeit abhängt.
- Seewege über ein Wegpunktnetz, damit Schiffe nicht über Land fahren. Fahrten auf Newa, Wolchow, Elbe, Weser und Themse sind langsamer.
- Winter: langsamere Fahrt, häufigere Stürme mit Ladungsverlust und Schäden, bis hin zum Untergang. Zugefrorene Häfen sind nicht erreichbar.
- Werften in Lübeck, Hamburg, Stralsund und Danzig: Schiffe kaufen und ausbessern.
- Wöchentliche Heuer. Gerät die Kasse zu tief ins Minus, folgt der Bankrott.
- Vermögensstufen kündigen den gesellschaftlichen Aufstieg an (Vorbereitung auf Phase 4).
- Spielstand wird automatisch gespeichert.

## Technik

- TypeScript. Die Spiellogik (`src/engine`) ist strikt von der Oberfläche (`src/ui`) getrennt und mit Vitest getestet.
- Karte: Küstenlinien aus Natural Earth (gemeinfrei), vorab in einen SVG-Pfad umgerechnet (`npm run map`).
- Mac-App: Electron-Hülle. GitHub Actions baut auf einem macOS-Rechner eine `.dmg`.
