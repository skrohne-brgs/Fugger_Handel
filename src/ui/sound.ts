// Kleine, selbst erzeugte Klänge (WebAudio) – keine Audiodateien nötig.
export type Cue = "coin" | "bell" | "error" | "fanfare" | "page";

const KEY = "kogge-und-kontor.ton";
let ctx: AudioContext | undefined;
let muted = readMuted();

function readMuted(): boolean {
  try {
    return localStorage.getItem(KEY) === "aus";
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function toggleMute(): boolean {
  muted = !muted;
  try {
    localStorage.setItem(KEY, muted ? "aus" : "an");
  } catch {
    /* ignorieren */
  }
  return muted;
}

function audio(): AudioContext | undefined {
  if (muted) return undefined;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return undefined;
  }
}

/** ein einzelner, abklingender Ton */
function tone(a: AudioContext, freq: number, start: number, dur: number, type: OscillatorType, gain: number): void {
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(a.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

export function play(cue: Cue): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.01;
  switch (cue) {
    case "coin":
      tone(a, 1568, t, 0.12, "triangle", 0.05);
      tone(a, 2093, t + 0.05, 0.18, "triangle", 0.04);
      break;
    case "bell":
      // Schiffsglocke: Grundton mit unharmonischen Obertönen
      for (const [f, g] of [[440, 0.07], [1108, 0.035], [1760, 0.02]] as const) tone(a, f, t, 1.4, "sine", g);
      tone(a, 440, t + 0.35, 1.2, "sine", 0.05);
      break;
    case "error":
      tone(a, 150, t, 0.18, "square", 0.025);
      break;
    case "page":
      tone(a, 660, t, 0.08, "sine", 0.02);
      break;
    case "fanfare":
      [523, 659, 784, 1046].forEach((f, i) => tone(a, f, t + i * 0.16, 0.5, "triangle", 0.06));
      break;
  }
}
