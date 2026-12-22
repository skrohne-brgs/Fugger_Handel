# Die Kampagne

> **Achtung, dieses Dokument verrät die Auflösung.** Wer die Kampagne unbefangen spielen will, liest nur den ersten Abschnitt.

## Aufbau

- Die Kampagne hat einen eigenen Spielstand, das freie Spiel bleibt davon unberührt. Zu Beginn jedes Kapitels wird
  zusätzlich ein Stand gesichert, von dem aus sich das Kapitel wiederholen lässt.
- Jedes Kapitel hat ein Hauptziel mit Frist und freiwillige Nebenaufträge. Der Reiter „Aufträge“ zeigt Ziele, Gläubiger und alte Briefe,
  ein Merkzettel auf der Karte die Restschuld und die nächsten Schritte.
- Personen melden sich mit Briefen und Gesprächen, höchstens einmal in der Woche. Manche verlangen eine Entscheidung.
- Ein abgeschlossener Stand lässt sich als freies Spiel weiterführen und bleibt für das nächste Kapitel erhalten.

| | Kapitel | Stand |
|---|---|---|
| 1 | Das Erbe (1370–71) | ✅ spielbar |
| 2 | Silber des Meeres (1372–74) | geplant |
| 3 | Der Kaiser kommt (1375) | geplant |
| 4 | Blut auf dem Markt (1384) | geplant |
| 5 | Gottes Freunde (1390–95) | geplant |
| 6 | Das Haupt der Hanse (1400–02) | geplant |

## Was wirklich geschah (Auflösung)

Im Herbst 1368, mitten im Krieg gegen Dänemark, lieferte **Lambert Grevenrade** aus Danzig verbotenes Korn nach Kopenhagen. Dafür nutzte er
mit einem gefälschten Brief Bertrams Schiff. Tymme Quast fuhr es und nahm Schweigegeld. Als Bertram ein Jahr später dahinterkam, ließ Grevenrade
einen Schuldschein fälschen und verkaufte ihn an Hermen Stenvort, der nicht nachfragte. So verlor Bertram Geld und Ruf, und wer ein
Verbrechen auf dem eigenen Schiff anzeigt, zeigt sich selbst an.

Spuren in Kapitel 1:

- Bertram warnt vor jedem, „der dir ungefragt hilft“. Der Erste, der das tut, ist Grevenrade.
- Der Schuldschein trägt ein Datum, an dem Bertram in Bergen war.
- In Danzig nennt Grevenrade „vierzig Last“, obwohl ihm niemand die Menge gesagt hat.
- Bertrams Briefwechsel mit seinem besten Freund brach im Winter 1369 ab.
- Stenvorts Hausmarke trägt den Balken oben, auf der halben Seite liegt er unten.

## Was Entscheidungen hinterlassen

Die Folgen stehen als `facts` im Spielstand und sind für spätere Kapitel gedacht.

| Fakt | Herkunft |
|---|---|
| `tymme-treu`, `tymme-kalt`, `tymme-verziehen`, `tymme-entlassen` | Heuer im Frühjahr, Geständnis |
| `geseke-bezahlt`, `geseke-wartet`, `geseke-betrogen` | Forderung der Seilerin |
| `grevenrade-gefallen`, `grevenrade-abgelehnt` | Wechsel aus Danzig |
| `seite-behalten`, `seite-abschrift`, `seite-weg` | Gespräch in der Diele |
| `stenvort-beleidigt`, `schein-verdacht`, `stenvort-verklagt`, `gericht-gewonnen`, `stenvort-vergleich`, `schein-verschwiegen` | Umgang mit Stenvort und seinem Schein |
| `alheyd-arzt`, `alheyd-abend`, `alheyd-allein`, `alheyd-erspartes`, `alheyd-abgelehnt` | Winter und Strumpf |
| `kai-bewacht`, `kai-schaden` | Sabotage am Kai |

## Technik

- `src/engine/campaign/campaign.ts` steuert den Ablauf für alle Kapitel, `kapitel1.ts` enthält nur Inhalt (Briefe, Ziele, Wendepunkte).
- Nach jeder Handlung treten nur sofortige Wendepunkte ein, zum Wochenwechsel höchstens ein weiterer.
- In der Kampagne stirbt die Hauptfigur nicht durch Zufall, und das erste Schiff kommt nach einem schweren Sturm als Wrack an, statt zu sinken.
- Schwierigkeit: mit simulierten Spielern geprüft (je 24 Durchgänge). Gute Händler schaffen Kapitel 1 immer, gemächliche in etwa vier von fünf Fällen,
  wer kaum handelt, scheitert.
