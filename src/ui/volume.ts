// Ton an/aus und die Lautstärken für Musik und Geräusche (0..1), je Rechner gemerkt.
const MUTE = "kogge-und-kontor.ton";
const MUSIC = "kogge-und-kontor.musik";
const NOISE = "kogge-und-kontor.geraeusche";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ohne Speicher gilt die Einstellung nur bis zum Schließen */
  }
}

function level(key: string, normal: number): number {
  const v = read(key);
  const x = v === null || v === "" ? NaN : Number(v);
  return x >= 0 && x <= 1 ? x : normal;
}

let muted = read(MUTE) === "aus";
let music = level(MUSIC, 0.8);
let noise = level(NOISE, 0.8);

export const isMuted = (): boolean => muted;
export const musicVolume = (): number => music;
export const noiseVolume = (): number => noise;

export function setMuted(on: boolean): void {
  muted = on;
  write(MUTE, on ? "aus" : "an");
}

export function setMusicVolume(v: number): void {
  music = Math.min(1, Math.max(0, v));
  write(MUSIC, String(music));
}

export function setNoiseVolume(v: number): void {
  noise = Math.min(1, Math.max(0, v));
  write(NOISE, String(noise));
}
