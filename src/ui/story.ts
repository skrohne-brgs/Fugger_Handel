// Erzähltexte der Oberfläche.
import { formatDate } from "../engine/calendar";
import { netWorth } from "../engine/finance";
import type { GameState, Gender } from "../engine/game";
import { rankTitle } from "../engine/society";
import { escapeHtml, mark } from "./util";

export function testamentHtml(familyName: string, gender: Gender = "m"): string {
  const fam = escapeHtml(familyName || "Holste");
  const child = gender === "f" ? "meine liebe Patentochter" : "mein lieber Patensohn";
  const warn = gender === "f"
    ? `Man wird dir sagen, eine Frau gehöre nicht ins Kontor. Die Witwe Vrese hat zwanzig Jahre lang den halben Pelzhandel nach Brügge geführt – lass sie reden.`
    : `Lass dich nicht von den Alten am Kohlmarkt einschüchtern; auch sie haben einmal mit einer einzigen Kogge angefangen.`;
  return `
    <p class="letter-place">Lübeck, am Tage Mariä Verkündigung, Anno Domini 1370</p>
    <p>${child[0].toUpperCase()}${child.slice(1)},</p>
    <p>wenn dich dieser Brief erreicht, hat der Herr mich zu sich gerufen. Ich hinterlasse dir,
    was von unserem Hause geblieben ist: das Kontor in der Mengstraße, die alte Kogge
    <em>„Sünte Marie“</em> – sie ist nicht mehr die Jüngste, doch zwanzig Jahre hat sie mich
    heimgebracht – zehn Last Lüneburger Salz in ihrem Bauch und tausend Mark lübisch.</p>
    <p>Der Krieg mit dem Dänen hat uns viel gekostet. Dein Großvater saß noch im Rat dieser Stadt;
    heute grüßen uns die Herren kaum noch auf dem Markt. Bringe den Namen ${fam} wieder zu Ehren –
    in den Rat, und wenn Gott will, bis an die Spitze des Hansetags. ${warn}</p>
    <p>Kaufe, wo die Ware reichlich ist, und verkaufe, wo man nach ihr verlangt. Salz geht nach Osten,
    Korn nach Norden, Pelz und Wachs nach Westen, und das feine Tuch kommt aus Flandern.
    Traue keinem Preis, den du nicht mit eigenen Augen gesehen hast. Hüte dich vor den
    Winterstürmen – und vor den Häusern Stenvort, Morkerke und Grevenrade. Sie lächeln am Markt
    und bohren nachts die Schiffe an.</p>
    <p class="letter-sign">Gott befohlen,<br />dein Oheim Bertram ${fam}</p>
  `;
}

export function victoryHtml(s: GameState): string {
  const p = s.player;
  const years = Math.round((s.day - s.stats.startDay) / 365);
  return `
    <h1>Sieg!</h1>
    <p class="subtitle">${formatDate(s.day)}</p>
    <div class="letter-body">
      <p>Im großen Saal des Lübecker Rathauses erheben sich die Ratssendboten von Köln bis Reval.
      ${escapeHtml(p.firstName)} ${escapeHtml(p.familyName)} ist nun ${rankTitle(s)} – die Stimme der Hanse.</p>
      <p>Vor ${years} Jahren begann alles mit einem Brief, einer alten Kogge und zehn Last Salz.
      ${p.generation > 1 ? `Über ${p.generation} Generationen hat das Haus ${escapeHtml(p.familyName)} daran gearbeitet.` : ""}
      Heute besitzt das Haus ${s.ships.length} ${s.ships.length === 1 ? "Schiff" : "Schiffe"}, ${Object.keys(s.kontore).length} ${Object.keys(s.kontore).length === 1 ? "Kontor" : "Kontore"}
      und ein Reinvermögen von ${mark(netWorth(s))}.</p>
      <p>Der Oheim wäre stolz.</p>
    </div>`;
}

export const HELP_HTML = `
  <h3>Wie man Handel treibt</h3>
  <ul>
    <li><b>Ziel:</b> Bringe dein Haus zu Reichtum und Ehre – über die Kaufleutekompanie und die Zirkelgesellschaft in den Rat, ins Bürgermeisteramt und schließlich an die Spitze des Hansetags.</li>
    <li><b>Kampagne:</b> Der Reiter „Aufträge“ zeigt Ziele, Frist und Gläubiger. Schulden zahlst du dort in beliebigen Teilen, und dort lieferst du bestellte Ware ab, sobald sie auf einem Schiff oder im Speicher am Zielort liegt. Alte Briefe kannst du nachlesen.</li>
    <li><b>Handeln:</b> Wähle ein Schiff im Hafen und kaufe oder verkaufe auf dem Markt. Jede Last verschiebt den Preis. In Städten mit Kontor handelt auch dein Speicher – umschalten über „Schiff / Speicher“.</li>
    <li><b>Segeln:</b> Schiff wählen, dann auf der Karte ein Ziel <span class="for-mouse">anklicken</span><span class="for-touch">antippen</span>. Die Woche beendest du mit <span class="for-mouse">der Leertaste oder </span>dem Knopf oben rechts.</li>
    <li><b>Wissen:</b> Preise kennst du nur, wo eines deiner Schiffe liegt oder ein Kontor steht. Andernorts siehst du den Stand deines letzten Besuchs.</li>
    <li><b>Kontore &amp; Betriebe:</b> Ein Kontor bietet Lagerraum und Platz für Betriebe – Brauhaus, Webstube, Vitte auf Schonen, Holzhof oder Hammerwerk. Betriebe brauchen Arbeiter und oft Rohstoffe im Speicher.</li>
    <li><b>Haus &amp; Rat:</b> Heirate, bekomme Kinder (sie sind deine Erben), tritt den Gesellschaften bei, stifte und feiere für dein Ansehen und kandidiere für Ämter.</li>
    <li><b>Kontobuch:</b> Hier siehst du Vermögen, laufende Kosten und die Jahresbilanz – und kannst Kredite aufnehmen. Zu Martini wird der Schoß fällig.</li>
    <li><b>Hinterzimmer:</b> Gerichtsverfahren, Stimmenkauf und Ränke gegen die Rivalen. Wer erwischt wird, landet vor Gericht.</li>
    <li><b>Gefahren:</b> Winterstürme und Eis, Seeräuber (Bewaffnete helfen), Seuchen, Fehden und Sperren. Gerät die Kasse zu tief ins Minus, droht der Bankrott.</li>
    <li><b>Ansehen:</b> Ein Klick auf das Bild einer Stadt zeigt ihren Hafen in groß. Große Ereignisse werden als kurze Filme erzählt – nachzusehen unter „Erinnerungen“ in der Chronik.</li>
    <li class="for-mouse"><b>Tasten:</b> Leertaste = Woche beenden (im Film: weiter) · M = Ton an/aus · 1–5 = Reiter wechseln · Esc = Dialog schließen, Film überspringen, zurück zur Karte.</li>
    <li class="for-touch"><b>Mit dem Finger:</b> Zwei Finger vergrößern die Karte, einer verschiebt sie. Halte einen Knopf gedrückt, dann siehst du Preise und Erklärungen, ohne etwas auszulösen. Im Film führt ein Tipp weiter.</li>
  </ul>
  <p class="muted">Musik: eigene Stücke, gespielt mit der Klangsammlung MuseScore General (F. Wen, M. Cowgill, S. C. Collins u. a., MIT-Lizenz). Gemälde: mit der Bild-KI von Canva erzeugt.</p>
`;
