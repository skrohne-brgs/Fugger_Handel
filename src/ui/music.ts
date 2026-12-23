// Musik: eigene Stücke mit aufgenommenen Instrumenten (erzeugt mit scripts/musik).
// Ein Stück geht weich ins nächste über; wer einen Raum verlässt, hört die alte Musik dort weiter, wo sie aufhörte.
import { audioContext, loadSound, mayPlay } from "./audio";
import { isMuted, musicVolume } from "./volume";

export type Track =
  | "ausfahrt" | "kauffahrt" | "abendhafen" | "winter"
  | "haus" | "kontobuch" | "hinterzimmer"
  | "tanz" | "wiegenlied" | "trauer" | "gefahr" | "triumph";

const FILES = import.meta.glob<string>("../assets/musik/*.mp3", { query: "?url", import: "default", eager: true });

export function soundUrl(name: string): string | undefined {
  return FILES[`../assets/musik/${name}.mp3`];
}

/** Was auf der Karte erklingt: im Winter das karge Stück im Wechsel mit dem ruhigen, sonst die drei Fahrtenlieder */
export function mapScore(month: number): Track[] {
  return month === 12 || month <= 2 ? ["winter", "abendhafen"] : ["ausfahrt", "kauffahrt", "abendhafen"];
}

const PAUSE = 9;      // Sekunden Stille zwischen zwei Stücken
const LINGER = 0.7;   // so lange muss man in einem Raum bleiben, bis die Musik wechselt
const KEEP = 3;       // so viele Stücke bleiben entpackt im Speicher (je rund 30 MB)

/** Ein Stück mit eigenem Verstärker und seiner Stelle, an der es weitergeht */
interface Player {
  buffer?: AudioBuffer;
  gain?: GainNode;
  /** läuft gerade, sonst nicht gesetzt */
  source?: AudioBufferSourceNode;
  /** Stelle im Stück beim Start der Quelle, in Sekunden */
  at: number;
  /** Uhrzeit der Tonausgabe beim Start der Quelle */
  since: number;
  /** 0..1, für die Überblendung */
  level: number;
  /** wann das Stück zuletzt unterbrochen wurde */
  left: number;
}

const players = new Map<Track, Player>();
let score: Track[] = [];
let current: Track | undefined;
let change = 0;
let pause = 0;
let fader = 0;
let fadeSeconds = 2;
let lastStep = 0;

function player(t: Track): Player {
  let p = players.get(t);
  if (!p) players.set(t, (p = { at: 0, since: 0, level: 0, left: 0 }));
  return p;
}

function halt(p: Player, a = audioContext()): void {
  const src = p.source;
  if (!src) return;
  if (a) p.at += a.currentTime - p.since;
  p.source = undefined;
  src.stop();
  src.disconnect();
}

function begin(t: Track, fromStart: boolean): void {
  window.clearTimeout(pause);
  if (current && current !== t) player(current).left = performance.now();
  current = t;
  const p = player(t);
  if (fromStart) {
    halt(p);
    p.at = 0;
    p.level = 0;
  }
  resume();
  fade();
}

/** Stößt das laufende Stück an. Vor dem ersten Klick lehnt der Browser ab – dann beim nächsten. */
function resume(): void {
  if (!current || isMuted() || document.hidden || musicVolume() === 0 || !mayPlay()) return;
  const a = audioContext();
  const t = current;
  const p = player(t);
  const url = soundUrl(t);
  if (!a || !url || p.source || pausing) return;
  if (p.buffer) return start(a, t, p);
  loadSound(a, url).then((buffer) => {
    p.buffer = buffer;
    tidy();
    if (current === t) resume();
  }).catch(() => undefined);
}

/** zwischen zwei Stücken herrscht Stille; ein Klick soll sie nicht beenden */
let pausing = false;

function start(a: AudioContext, t: Track, p: Player): void {
  if (!p.gain) {
    p.gain = a.createGain();
    p.gain.connect(a.destination);
  }
  p.gain.gain.value = 0;
  const src = a.createBufferSource();
  src.buffer = p.buffer!;
  src.connect(p.gain);
  src.onended = () => {
    if (p.source !== src) return;
    p.source = undefined;
    p.at = 0;
    p.level = 0;
    if (current !== t) return;
    pausing = true;
    window.clearTimeout(pause);
    pause = window.setTimeout(() => {
      pausing = false;
      if (current === t) begin(score[(score.indexOf(t) + 1) % score.length] ?? t, true);
    }, PAUSE * 1000);
  };
  p.source = src;
  p.since = a.currentTime;
  src.start(0, p.at);
  fade();
}

/** Entpackte Stücke brauchen viel Speicher: nur die zuletzt gehörten behalten */
function tidy(): void {
  const idle = [...players].filter(([t, p]) => p.buffer && !p.source && t !== current).sort((x, y) => y[1].left - x[1].left);
  for (const [, p] of idle.slice(KEEP - 1)) p.buffer = undefined;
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
  const a = audioContext();
  const top = isMuted() ? 0 : musicVolume() ** 2;
  for (const [t, p] of players) {
    if (!p.source || !p.gain || !a) continue;
    const goal = t === current && !isMuted() ? 1 : 0;
    if (p.level !== goal) {
      p.level = goal > p.level ? Math.min(goal, p.level + d) : Math.max(goal, p.level - d);
      busy = true;
    }
    p.gain.gain.setTargetAtTime(Math.min(1, p.level * top), a.currentTime, 0.02);
    if (p.level === 0 && t !== current) halt(p, a);
  }
  if (!busy) {
    window.clearInterval(fader);
    fader = 0;
    if (isMuted() || musicVolume() === 0) for (const p of players.values()) halt(p, a);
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
    pausing = false;
    fadeSeconds = now ? 0.8 : 2.2;
    if (!next.length) {
      current = undefined;
      window.clearTimeout(pause);
      return fade();
    }
    // Lieber ein angefangenes Stück fortsetzen als immer dasselbe von vorn
    const begun = next.filter((t) => { const p = players.get(t); return p && (p.source || p.at > 1); })
      .sort((a, b) => player(b).left - player(a).left)[0];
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
  return { track: current, playing: !!p?.source, volume: p?.source ? p.gain!.gain.value : 0 };
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshMusic();
  });
  for (const ev of ["pointerup", "click", "keyup"]) document.addEventListener(ev, () => resume());
}
