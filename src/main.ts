import "@fontsource/unifrakturmaguntia/400.css";
import "@fontsource/im-fell-english/400.css";
import "@fontsource/im-fell-english/400-italic.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource/eb-garamond/600.css";
import "./ui/style.css";
import { deserialize, serialize, type GameState } from "./engine/game";
import { App, type Persistence, type Slot } from "./ui/app";

const KEYS: Record<Slot, string> = {
  frei: "kogge-und-kontor.spielstand",
  kampagne: "kogge-und-kontor.kampagne",
  kapitel: "kogge-und-kontor.kapitel",
};

const persistence: Persistence = {
  load(slot: Slot): GameState | undefined {
    try {
      const raw = localStorage.getItem(KEYS[slot]);
      return raw ? deserialize(raw) : undefined;
    } catch {
      return undefined;
    }
  },
  save(slot: Slot, state: GameState): void {
    try {
      localStorage.setItem(KEYS[slot], serialize(state));
    } catch {
      /* Speichern nicht möglich – Spiel läuft trotzdem weiter */
    }
  },
};

const app = new App(document.getElementById("app")!, persistence);
app.bindForms();

// Als Web-App (iPad): ohne Internet spielbar, und der Browser soll die Spielstände nicht von sich aus wegräumen
if (location.protocol === "https:" || location.hostname === "localhost") {
  navigator.serviceWorker?.register("./sw.js").catch(() => undefined);
  navigator.storage?.persist?.().catch(() => undefined);
}
