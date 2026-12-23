// Geräusche: kurze Klänge für die Bedienung und die Geräuschkulissen der Orte (WebAudio).
import { audioContext, loadSound, mayPlay } from "./audio";
import { refreshMusic, soundUrl } from "./music";
import { isMuted, noiseVolume, setMusicVolume, setMuted, setNoiseVolume } from "./volume";

export type Cue = "coin" | "bell" | "error" | "page";

let ctx: AudioContext | undefined;
/** Summe aller Kulissen; hier greift der Regler für die Geräusche */
let master: GainNode | undefined;

export function toggleMute(): void {
  setMuted(!isMuted());
  if (isMuted()) {
    silence();
  } else {
    const wanted = ambience;
    ambience = "stille";
    setAmbience(wanted);
  }
  refreshMusic();
}

export function changeVolume(which: "musik" | "geraeusche", value: number): void {
  if (which === "musik") {
    setMusicVolume(value);
    refreshMusic();
  } else {
    setNoiseVolume(value);
    if (ctx && master) master.gain.setTargetAtTime(noiseGain(), ctx.currentTime, 0.05);
  }
}

// Der voreingestellte Wert 0,8 entspricht der ursprünglichen Abmischung
const noiseGain = () => (noiseVolume() / 0.8) ** 2;

function audio(): AudioContext | undefined {
  if (isMuted()) return undefined;
  const a = audioContext();
  if (a && !master) {
    ctx = a;
    master = a.createGain();
    master.gain.value = noiseGain();
    master.connect(a.destination);
    for (const cue of Object.keys(CUES) as Cue[]) void clip(a, cue);
  }
  return a;
}

const CUES: Record<Cue, string> = { coin: "k-muenze", bell: "k-glocke", error: "k-fehler", page: "k-zupf" };
const clips = new Map<Cue, AudioBuffer>();

async function clip(a: AudioContext, cue: Cue): Promise<AudioBuffer | undefined> {
  const url = soundUrl(CUES[cue]);
  if (!clips.has(cue) && url) {
    try {
      clips.set(cue, await loadSound(a, url));
    } catch {
      /* ohne diesen Klang geht es auch */
    }
  }
  return clips.get(cue);
}

const ringing = new Map<Cue, AudioBufferSourceNode>();

/** Kurzer Klang zur Bedienung: Münzen, Schiffsglocke, Klopfen, angezupfte Saite */
export function play(cue: Cue): void {
  const a = audio();
  if (!a) return;
  const ring = (buffer: AudioBuffer | undefined) => {
    if (!buffer || isMuted()) return;
    ringing.get(cue)?.stop();
    const src = a.createBufferSource();
    const g = a.createGain();
    src.buffer = buffer;
    g.gain.value = noiseVolume() ** 2;
    src.connect(g).connect(a.destination);
    src.onended = () => { g.disconnect(); if (ringing.get(cue) === src) ringing.delete(cue); };
    src.start();
    ringing.set(cue, src);
  };
  const ready = clips.get(cue);
  if (ready) ring(ready);
  else void clip(a, cue).then(ring);
}

// ---------------------------------------------------------------- Stimmung: Geräuschkulissen

export type Ambience = "stille" | "meer" | "hafen" | "feuer" | "brand" | "regen" | "sturm" | "wind" | "kirche" | "saal" | "menge";

interface Layer {
  /** Klangfarbe des Rauschens: Filterfrequenz und Güte */
  freq: number;
  q: number;
  type: BiquadFilterType;
  gain: number;
  /** langsames An- und Abschwellen: Dauer in Sekunden, Tiefe 0..1 */
  swell?: [number, number];
}

const LAYERS: Record<Ambience, Layer[]> = {
  stille: [],
  meer: [{ freq: 420, q: 0.4, type: "lowpass", gain: 0.05, swell: [7, 0.7] }, { freq: 1400, q: 0.5, type: "bandpass", gain: 0.012, swell: [5, 0.9] }],
  hafen: [{ freq: 380, q: 0.4, type: "lowpass", gain: 0.032, swell: [6, 0.6] }, { freq: 520, q: 1.2, type: "bandpass", gain: 0.012, swell: [3.1, 0.5] }],
  feuer: [{ freq: 260, q: 0.5, type: "lowpass", gain: 0.035, swell: [2.3, 0.35] }],
  brand: [{ freq: 480, q: 0.4, type: "lowpass", gain: 0.13, swell: [1.7, 0.4] }, { freq: 1900, q: 0.6, type: "bandpass", gain: 0.025, swell: [1.1, 0.6] }],
  regen: [{ freq: 2600, q: 0.3, type: "highpass", gain: 0.014 }, { freq: 500, q: 0.4, type: "lowpass", gain: 0.02, swell: [9, 0.4] }],
  sturm: [{ freq: 360, q: 0.5, type: "lowpass", gain: 0.17, swell: [4, 0.6] }, { freq: 700, q: 3, type: "bandpass", gain: 0.06, swell: [5.3, 0.9] }, { freq: 2600, q: 0.3, type: "highpass", gain: 0.016 }],
  wind: [{ freq: 520, q: 3.5, type: "bandpass", gain: 0.06, swell: [6, 0.85] }, { freq: 240, q: 0.6, type: "lowpass", gain: 0.03, swell: [8, 0.6] }],
  kirche: [{ freq: 200, q: 0.8, type: "lowpass", gain: 0.022 }],
  saal: [{ freq: 330, q: 1.4, type: "bandpass", gain: 0.018, swell: [2.6, 0.5] }],
  menge: [{ freq: 430, q: 1.1, type: "bandpass", gain: 0.055, swell: [1.9, 0.5] }, { freq: 900, q: 1.6, type: "bandpass", gain: 0.02, swell: [1.3, 0.7] }],
};

let ambience: Ambience = "stille";
let bed: { out: GainNode; stop: () => void } | undefined;
let noiseBuffer: AudioBuffer | undefined;

function noise(a: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    noiseBuffer = a.createBuffer(1, a.sampleRate * 4, a.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function silence(): void {
  if (!bed || !ctx) return;
  const old = bed;
  bed = undefined;
  old.out.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
  window.setTimeout(() => old.stop(), 1800);
}

/** Wechselt die Geräuschkulisse; liefert die vorige zurück. */
export function setAmbience(next: Ambience): Ambience {
  const before = ambience;
  if (next === before) return before;
  ambience = next;
  silence();
  // Vor dem ersten Klick darf der Browser noch nichts abspielen
  const a = mayPlay() ? audio() : undefined;
  if (!a || !LAYERS[next].length) {
    if (!a) ambience = "stille";
    return before;
  }
  const out = a.createGain();
  out.gain.value = 0;
  out.gain.setTargetAtTime(1, a.currentTime, 0.8);
  out.connect(master!);
  const nodes: AudioScheduledSourceNode[] = [];
  for (const l of LAYERS[next]) {
    const src = a.createBufferSource();
    src.buffer = noise(a);
    src.loop = true;
    const f = a.createBiquadFilter();
    f.type = l.type;
    f.frequency.value = l.freq;
    f.Q.value = l.q;
    const g = a.createGain();
    g.gain.value = l.gain;
    src.connect(f).connect(g).connect(out);
    src.start(0, Math.random() * 3);
    nodes.push(src);
    if (l.swell) {
      const lfo = a.createOscillator();
      const depth = a.createGain();
      lfo.frequency.value = 1 / l.swell[0];
      depth.gain.value = l.gain * l.swell[1];
      lfo.connect(depth).connect(g.gain);
      lfo.start();
      nodes.push(lfo);
    }
  }
  // Einzelne Laute: Knistern, Möwen, Tropfen
  const timer = window.setInterval(() => accent(a, out, next), 260);
  bed = {
    out,
    stop: () => {
      window.clearInterval(timer);
      for (const n of nodes) n.stop();
      out.disconnect();
    },
  };
  return before;
}

function accent(a: AudioContext, out: AudioNode, kind: Ambience): void {
  if (bed?.out !== out) return;
  const t = a.currentTime + Math.random() * 0.25;
  if (kind === "feuer" || kind === "brand") {
    if (Math.random() < (kind === "brand" ? 0.9 : 0.45)) burst(a, out, t, 900 + Math.random() * 2600, 0.012 + Math.random() * 0.03, 0.09);
  } else if ((kind === "meer" || kind === "hafen") && Math.random() < 0.022) {
    // Möwe: zwei bis drei fallende Rufe
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) gull(a, out, t + i * 0.32);
  } else if (kind === "hafen" && Math.random() < 0.02) {
    burst(a, out, t, 240, 0.09, 0.09);
  } else if (kind === "sturm" && Math.random() < 0.014) {
    burst(a, out, t, 110, 1.9, 0.5);
  }
}

function burst(a: AudioContext, out: AudioNode, t: number, freq: number, dur: number, gain: number): void {
  const src = a.createBufferSource();
  src.buffer = noise(a);
  const f = a.createBiquadFilter();
  f.type = freq < 300 ? "lowpass" : "bandpass";
  f.frequency.value = freq;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 2, dur + 0.05);
}

function gull(a: AudioContext, out: AudioNode, t: number): void {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(1500, t);
  o.frequency.exponentialRampToValueAtTime(950, t + 0.24);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.009, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.3);
}
