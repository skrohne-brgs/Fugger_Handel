// Erzähltexte der Oberfläche.
import { escapeHtml } from "./util";

export function testamentHtml(familyName: string): string {
  const fam = escapeHtml(familyName || "Holste");
  return `
    <p class="letter-place">Lübeck, am Tage Mariä Verkündigung, Anno Domini 1370</p>
    <p>Mein liebes Patenkind,</p>
    <p>wenn dich dieser Brief erreicht, hat der Herr mich zu sich gerufen. Ich hinterlasse dir,
    was von unserem Hause geblieben ist: das Kontor in der Mengstraße, die alte Kogge
    <em>„Sünte Marie“</em> – sie ist nicht mehr die Jüngste, doch zwanzig Jahre hat sie mich
    heimgebracht – zehn Last Lüneburger Salz in ihrem Bauch und tausend Mark lübisch.</p>
    <p>Der Krieg mit dem Dänen hat uns viel gekostet. Dein Großvater saß noch im Rat dieser Stadt;
    heute grüßen uns die Herren kaum noch auf dem Markt. Bringe den Namen ${fam} wieder zu Ehren.</p>
    <p>Kaufe, wo die Ware reichlich ist, und verkaufe, wo man nach ihr verlangt. Salz geht nach Osten,
    Korn nach Norden, Pelz und Wachs nach Westen, und das feine Tuch kommt aus Flandern.
    Traue keinem Preis, den du nicht mit eigenen Augen gesehen hast. Und hüte dich vor den
    Winterstürmen – zwischen Martini und Petri Stuhlfeier bleibt ein kluger Schiffer im Hafen.</p>
    <p class="letter-sign">Gott befohlen,<br />dein Oheim Bertram ${fam}</p>
  `;
}

export const HELP_HTML = `
  <h3>Wie man Handel treibt</h3>
  <ul>
    <li><b>Schiff wählen:</b> Klicke links auf ein Schiff oder auf der Karte auf seinen Hafen.</li>
    <li><b>Kaufen &amp; Verkaufen:</b> Liegt ein Schiff im Hafen, handelst du dort auf dem Markt.
      Jede Last, die du kaufst, verteuert die nächste – jede verkaufte drückt den Preis.</li>
    <li><b>Segel setzen:</b> Wähle ein Schiff im Hafen und klicke auf der Karte eine andere Stadt an.</li>
    <li><b>Woche beenden:</b> Die Zeit vergeht wochenweise (Leertaste). Schiffe segeln, Märkte erholen sich, Neuigkeiten treffen ein.</li>
    <li><b>Wissen:</b> Preise kennst du nur dort, wo eines deiner Schiffe liegt – und in Lübeck, wo dein Kontor steht.
      Andernorts siehst du den Stand deines letzten Besuchs. Gerüchte in der Chronik geben Hinweise.</li>
    <li><b>Jahreszeiten:</b> Im Winter frieren die Häfen im Osten zu, Stürme sind häufiger.
      Im Herbst gibt es Hering in Skanör, nach der Ernte billiges Korn in Preußen und Livland.</li>
    <li><b>Kosten:</b> Jede Woche wird die Heuer der Mannschaften fällig. Gerät die Kasse zu tief ins Minus, droht der Bankrott.</li>
  </ul>
`;
