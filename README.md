# Kogge & Kontor

*Ein Kaufmannsleben zur Zeit der Hanse* – eine rundenbasierte Handelssimulation, inspiriert von den
Spielmechaniken von „Die Fugger II“, angesiedelt in Nord- und Ostsee ab 1370.

Konzept und Ausbauplan: [docs/KONZEPT.md](docs/KONZEPT.md) · Kampagne (verrät die Auflösung!): [docs/KAMPAGNE.md](docs/KAMPAGNE.md)

## Spielen auf dem Mac

### Variante A: fertige App (empfohlen)

1. Auf GitHub im Reiter **Actions** den neuesten erfolgreichen Lauf von „Mac-App bauen“ öffnen.
2. Unten unter *Artifacts* **Kogge-und-Kontor-mac** herunterladen und entpacken. Darin liegt die `.dmg`.
3. Die `.dmg` öffnen und „Kogge & Kontor“ in den Programme-Ordner ziehen.
4. Die App ist nicht von Apple signiert. Beim ersten Start deshalb **Rechtsklick → Öffnen** wählen.
   Meldet macOS, die App sei „beschädigt“, hilft im Terminal einmalig:

   ```sh
   xattr -cr "/Applications/Kogge & Kontor.app"
   ```

### Variante B: im Browser (für Entwicklung)

Voraussetzung: [Node.js](https://nodejs.org) ab Version 22.

```sh
npm install
npm run dev        # öffnet das Spiel unter http://localhost:5173
```

Die Mac-App selbst bauen (auf einem Mac):

```sh
npm run dist:mac   # Ergebnis in release/
```

## Spielen auf dem iPad

Das Spiel läuft auf dem iPad als Web-App, im Querformat ab 1024 Pixeln Breite. Dafür muss der Inhalt von `dist/` (nach `npm run build`)
auf einer Webseite mit HTTPS liegen.

1. Die Seite in Safari öffnen, dann *Teilen* → *Zum Home-Bildschirm*.
2. Das Spiel über sein Symbol starten. Nach dem ersten Laden läuft es auch ohne Internet, eine neue Fassung wird im Hintergrund geladen und gilt ab dem nächsten vollständigen Neustart.

**Auf eigenem Webspace (z. B. STRATO):** `npm run build` ausführen und den Inhalt von `dist/` samt `.htaccess` per SFTP in einen eigenen
Unterordner laden, etwa `kogge/`. Die Domain braucht ein SSL-Zertifikat, sonst gibt es keinen Offline-Betrieb. Bei einer neuen Fassung
den Ordnerinhalt ersetzen, `sw.js` und `index.html` zuletzt. Spielstände bleiben erhalten, solange die Adresse gleich bleibt.

- **Karte:** zwei Finger zoomen, einer verschiebt. Ein Tipp wählt die nächstgelegene Stadt.
- **Preise und Erklärungen:** Knopf gedrückt halten. Auf gesperrten Knöpfen genügt ein kurzer Tipp.
- **Ton:** Bleibt es still, ist oft der Stummmodus im Kontrollzentrum an.
- Spielstände bleiben auf dem Gerät. Mac und iPad tauschen sie nicht aus.

## Bedienung

- **Hauptmenü:** Kampagne und freies Spiel haben getrennte Spielstände. Gesichert wird laufend von selbst.
- **Kampagne:** sechs Kapitel von 1370 bis 1402 mit drei möglichen Enden. Der Reiter *Aufträge* zeigt Ziele, Frist, Lieferungen, Gläubiger und alte Briefe.
  Wer scheitert, wiederholt nur das Kapitel.
- **Ziel im freien Spiel:** Vom kleinen Kaufmann zum Sprecher des Hansetags – über Kaufleutekompanie, Zirkelgesellschaft, Rat und Bürgermeisteramt.
- **Reiter rechts:** *Hafen* (Flotte, Markt, Kontor, Werft), *Haus & Rat* (Familie, Stand, Wahlen),
  *Kontobuch* (Vermögen, Bilanz, Kredite), *Hinterzimmer* (Gericht, Stimmenkauf, Rivalen). Tasten **1–4** wechseln
  (in der Kampagne **1–5**, mit *Aufträge* an erster Stelle).
- **Handeln:** Liegt das gewählte Schiff im Hafen, kaufst und verkaufst du mit +1/+5/max und −1/−5/alle.
  Hast du dort ein Kontor, kannst du zwischen Schiff und Speicher umschalten und umladen.
- **Segeln:** Ein Schiff im Hafen wählen, dann eine andere Stadt auf der Karte anklicken und „auslaufen“.
- **Woche beenden:** Schaltfläche oben rechts oder **Leertaste**.
- **Karte:** Mausrad oder Trackpad zum Zoomen, Ziehen zum Verschieben, ⤢ zeigt wieder die ganze Karte.
  Kleine Schiffe in fremden Farben gehören den Rivalen.
- **Räume:** *Haus & Rat*, *Kontobuch* und *Hinterzimmer* zeigen statt der Karte den jeweiligen Raum. „Zur Karte“ oder
  **Esc** führt zurück. Ein Klick auf das Bild einer Stadt zeigt ihren Hafen in groß.
- **Filme:** Große Ereignisse (Hochzeit, Geburt, Wahl, Pest, Schiffbruch …) werden als kurze Sequenzen erzählt. Klick oder
  **Leertaste** blättert weiter, **Esc** überspringt. Unter „Erinnerungen“ in der Chronik lassen sie sich erneut ansehen,
  dort und in der Hilfe auch ausschalten.
- **Ton:** Die Glocke oben öffnet die Regler für Musik und Geräusche. **M** schaltet den Ton ganz aus und wieder ein.

## Entwicklung

```sh
npm test           # Spiellogik-Tests
npm run build      # Typprüfung + Produktionsbau nach dist/
npm run map        # Küstenlinien neu erzeugen (src/ui/mapData.ts)
```

Küstenlinien: [Natural Earth](https://www.naturalearthdata.com/) (gemeinfrei).
Gemälde (`src/assets/bilder`): für dieses Spiel mit der Bild-KI von Canva erzeugt.
Musik (`src/assets/musik`): eigene Stücke, erzeugt mit [scripts/musik](scripts/musik/README.md). Instrumente aus der Klangsammlung
„MS Basic“ / MuseScore General (Frank Wen, Michael Cowgill, S. Christian Collins u. a., MIT-Lizenz, siehe `src/assets/musik/LIZENZ-Klangsammlung.txt`).
Schriften: EB Garamond, IM Fell English, UnifrakturMaguntia (SIL Open Font License).
