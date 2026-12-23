// Kino: spielt die Filmsequenzen bildschirmfüllend ab.
import { formatDate } from "../engine/calendar";
import type { SceneCue } from "../engine/scenes";
import { SCENES, shotSeconds } from "./scenes";
import { setMusic } from "./music";
import { setAmbience, type Ambience } from "./sound";
import { preload, Stage } from "./stage";

const KEY = "kogge-und-kontor.film";

export function filmsOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "aus";
  } catch {
    return true;
  }
}

export function setFilms(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "an" : "aus");
  } catch {
    /* ignorieren */
  }
}

export class Cinema {
  private host: HTMLElement;
  private queue: SceneCue[] = [];
  private stage?: Stage;
  private timer = 0;
  private advance?: () => void;
  private skipped = false;
  private done?: () => void;

  constructor(host: HTMLElement) {
    this.host = host;
    host.addEventListener("click", (e) => {
      e.stopPropagation();
      if ((e.target as HTMLElement).closest("[data-cinema=skip]")) this.skip();
      else this.next();
    });
  }

  get playing(): boolean {
    return this.stage !== undefined;
  }

  /** Spielt die Sequenzen nacheinander; `done` folgt nach der letzten. */
  play(cues: SceneCue[], done?: () => void): void {
    if (!cues.length) return done?.();
    this.queue.push(...cues);
    if (done) this.done = done;
    if (!this.playing) void this.run();
  }

  key(e: KeyboardEvent): void {
    if ((e.target as HTMLElement).closest?.("button") && e.key !== "Escape") return;
    if (e.key === "Escape") this.skip();
    else if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") this.next();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  private next(): void {
    this.advance?.();
  }

  private skip(): void {
    this.skipped = true;
    this.advance?.();
  }

  private wait(seconds: number): Promise<void> {
    return new Promise((resolve) => {
      const go = () => {
        window.clearTimeout(this.timer);
        this.advance = undefined;
        resolve();
      };
      this.timer = window.setTimeout(go, seconds * 1000);
      this.advance = go;
    });
  }

  private async run(): Promise<void> {
    this.host.innerHTML = `
      <div class="cinema" role="dialog" tabindex="-1" aria-modal="true" aria-label="Filmsequenz">
        <div class="cinema-stage"></div>
        <div class="cinema-title"><h2></h2><p></p></div>
        <div class="cinema-bar"><p class="cinema-text" aria-live="polite"></p></div>
        <div class="cinema-hint"><span class="for-mouse">Klick oder Leertaste: weiter</span><span class="for-touch">Tippen: weiter</span><button class="ghost" data-cinema="skip">Überspringen<span class="for-mouse"> (Esc)</span></button></div>
      </div>`;
    const root = this.host.querySelector<HTMLElement>(".cinema")!;
    const text = root.querySelector<HTMLElement>(".cinema-text")!;
    const title = root.querySelector<HTMLElement>(".cinema-title")!;
    root.focus({ preventScroll: true });
    this.stage = new Stage(root.querySelector<HTMLElement>(".cinema-stage")!);
    const before: Ambience = setAmbience("stille");

    while (this.queue.length) {
      const cue = this.queue.shift()!;
      const scene = SCENES[cue.id];
      if (!scene) continue;
      this.skipped = false;
      preload(scene.shots.map((s) => s.pic));
      title.querySelector("h2")!.textContent = scene.title(cue.vars);
      title.querySelector("p")!.textContent = formatDate(cue.day);
      setAmbience(scene.ambience);
      setMusic([scene.music], true);
      for (const [i, shot] of scene.shots.entries()) {
        const words = shot.text(cue.vars);
        const seconds = shotSeconds(words) + (i === 0 ? 1.5 : 0);
        try {
          await this.stage.show(shot.pic, shot.from, shot.to, seconds + 1);
        } catch {
          /* Bild fehlt – der Text erzählt trotzdem weiter */
        }
        text.textContent = words;
        root.classList.toggle("titled", i === 0);
        root.classList.add("lit");
        await this.wait(seconds);
        root.classList.remove("lit");
        await new Promise((r) => window.setTimeout(r, this.skipped ? 150 : 600));
        if (this.skipped) break;
      }
    }
    this.stage.destroy();
    this.stage = undefined;
    this.host.innerHTML = "";
    setAmbience(before);
    const done = this.done;
    this.done = undefined;
    done?.();
  }
}
