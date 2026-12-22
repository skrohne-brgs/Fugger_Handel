// Musik: eigene Stücke mit aufgenommenen Instrumenten (erzeugt mit scripts/musik).
// Ein Stück geht weich ins nächste über; wer einen Raum verlässt, hört die alte Musik dort weiter, wo sie aufhörte.
import { isMuted, musicVolume } from "./volume";

export type Track =
  | "ausfahrt" | "kauffahrt" | "abendhafen" | "winter"
  | "haus" | "kontobuch" | "hinterzimmer"
  | "tanz" | "wiegenlied" | "trauer" | "gefahr" | "triumph";

const FILES = import.meta.glob<string>("../assets/musik/*.ogg", { query: "?url", import: "default", eager: true });

export function soundUrl(name: string): string | undefined {
  return FILES[`../assets/musik/${name}.ogg`];
}

/** Was auf der Karte erklingt: im Winter das karge Stück im Wechsel mit dem ruhigen, sonst die drei Fahrtenlieder */
export function mapScore(month: number): Track[] {
  return month === 12 || month <= 2 ? ["winter", "abendhafen"] : ["ausfahrt", "kauffahrt", "abendhafen"];
}

const PAUSE = 9;      // Sekunden Stille zwischen zwei Stücken
const LINGER = 0.7;   // so lange muss man in einem Raum bleiben, bis die Musik wechselt

const players = new Map<Track, HTMLAudioElement>();
const level = new Map<Track, number>();
/** wann ein Stück zuletzt unterbrochen wurde */
const left = new Map<Track, number>();
let score: Track[] = [];
let current: Track | undefined;
let change = 0;
let pause = 0;
let fader = 0;
let fadeSeconds = 2;
let lastStep = 0;

function player(t: Track): HTMLAudioElement | undefined {
  let p = players.get(t);
  const url = soundUrl(t);
  if (!p && url) {
    p = new Audio(url);
    p.preload = "auto";
    p.volume = 0;
    p.addEventListener("ended", () => {
      level.set(t, 0);
      if (current !== t) return;
      window.clearTimeout(pause);
      pause = window.setTimeout(() => {
        if (current === t) begin(score[(score.indexOf(t) + 1) % score.length] ?? t, true);
      }, PAUSE * 1000);
    });
    players.set(t, p);
  }
  return p;
}

function begin(t: Track, fromStart: boolean): void {
  window.clearTimeout(pause);
  if (current && current !== t) left.set(current, performance.now());
  current = t;
  const p = player(t);
  if (!p) return;
  if (fromStart || p.ended) p.currentTime = 0;
  resume();
  fade();
}

/** Stößt das laufende Stück an. Vor dem ersten Klick lehnt der Browser ab – dann beim nächsten. */
function resume(): void {
  if (!current || isMuted() || document.hidden || musicVolume() === 0) return;
  const p = player(current);
  if (p?.paused && !p.ended) p.play().catch(() => undefined);
}

function fade(): void {
  if (fader) return;
  lastStep = performance.now();
  fader = window.setInterval(step, 40);
}

function step(): void {
  let busy = false;
  const now = performance.now();
  const d = Math.min(0.25, (now - lastStep) / 1000) / fadeSeconds;
  lastStep = now;
  const top = isMuted() ? 0 : musicVolume() ** 2;
  for (const [t, p] of players) {
    const goal = t === current && !isMuted() ? 1 : 0;
    let x = level.get(t) ?? 0;
    if (x !== goal) {
      x = goal > x ? Math.min(goal, x + d) : Math.max(goal, x - d);
      level.set(t, x);
      busy = true;
    }
    p.volume = Math.min(1, x * top);
    if (x === 0 && t !== current && !p.paused) p.pause();
  }
  if (!busy) {
    window.clearInterval(fader);
    fader = 0;
    if (isMuted() || musicVolume() === 0) for (const p of players.values()) p.pause();
  }
}

/**
 * Legt fest, welche Stücke zum Ort passen. Läuft schon eines davon, spielt es einfach weiter.
 * `now`: sofort und von vorn, für die Filme.
 */
export function setMusic(next: Track[], now = false): void {
  score = next;
  window.clearTimeout(change);
  if (current && next.includes(current)) return;
  const go = () => {
    fadeSeconds = now ? 0.8 : 2.2;
    if (!next.length) {
      current = undefined;
      window.clearTimeout(pause);
      return fade();
    }
    // Lieber ein angefangenes Stück fortsetzen als immer dasselbe von vorn
    const begun = next.filter((t) => { const p = players.get(t); return p && !p.ended && p.currentTime > 1; })
      .sort((a, b) => (left.get(b) ?? 0) - (left.get(a) ?? 0))[0];
    begin(now ? next[0] : begun ?? next[0], now);
  };
  if (now || !current) go();
  else change = window.setTimeout(go, LINGER * 1000);
}

/** nach Änderungen an Ton oder Lautstärke, beim Zurückkehren ins Fenster und nach dem ersten Klick */
export function refreshMusic(): void {
  resume();
  fade();
}

/** Für Prüfungen: das gerade gewählte Stück */
export function nowPlaying(): { track?: Track; playing: boolean; volume: number } {
  const p = current && players.get(current);
  return { track: current, playing: !!p && !p.paused, volume: p ? p.volume : 0 };
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) for (const p of players.values()) p.pause();
    else refreshMusic();
  });
  for (const ev of ["pointerup", "keyup"]) document.addEventListener(ev, () => resume());
}
