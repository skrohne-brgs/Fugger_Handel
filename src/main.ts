import "@fontsource/unifrakturmaguntia/400.css";
import "@fontsource/im-fell-english/400.css";
import "@fontsource/im-fell-english/400-italic.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource/eb-garamond/600.css";
import "./ui/style.css";
import { deserialize, serialize, type GameState } from "./engine/game";
import { App, type Persistence } from "./ui/app";

const KEY = "kogge-und-kontor.spielstand";

const persistence: Persistence = {
  load(): GameState | undefined {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? deserialize(raw) : undefined;
    } catch {
      return undefined;
    }
  },
  save(state: GameState): void {
    try {
      localStorage.setItem(KEY, serialize(state));
    } catch {
      /* Speichern nicht möglich – Spiel läuft trotzdem weiter */
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignorieren */
    }
  },
};

const app = new App(document.getElementById("app")!, persistence);
app.bindForms();
