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
  if (muted) {
    stopMood();
    silence();
  } else {
    const wanted = ambience;
    ambience = "stille";
    setAmbience(wanted);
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

// Im Hintergrund schweigt das Spiel
document.addEventListener("visibilitychange", () => {
  if (!ctx) return;
  if (document.hidden) void ctx.suspend();
  else if (!muted) void ctx.resume();
});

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
  const a = navigator.userActivation?.hasBeenActive === false ? undefined : audio();
  if (!a || !LAYERS[next].length) {
    if (!a) ambience = "stille";
    return before;
  }
  const out = a.createGain();
  out.gain.value = 0;
  out.gain.setTargetAtTime(1, a.currentTime, 0.8);
  out.connect(a.destination);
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

// ---------------------------------------------------------------- Musik zu den Filmsequenzen

export type Mood = "weit" | "festlich" | "zart" | "trauer" | "duester";

/** Tonleiter (Halbtöne über dem Grundton), Schlagdauer und Melodie in Stufen; null = Pause */
interface Tune { root: number; scale: number[]; beat: number; melody: (number | null)[]; pluck: number; drone: number }

const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10];
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];

const TUNES: Record<Mood, Tune> = {
  weit: { root: 146.8, scale: DORIAN, beat: 0.62, melody: [0, 4, 3, 4, 6, null, 5, 4, 3, 2, 3, 4, 0, null, null, null], pluck: 0.06, drone: 0.03 },
  festlich: { root: 196, scale: MIXOLYDIAN, beat: 0.27, melody: [0, 2, 4, 4, 5, 4, 7, null, 6, 5, 4, 2, 3, 4, 2, null, 0, 2, 4, 5, 6, 7, 4, null, 3, 2, 1, 2, 0, null, 0, null], pluck: 0.06, drone: 0.022 },
  zart: { root: 220, scale: MIXOLYDIAN, beat: 0.55, melody: [4, 2, 0, null, 2, 4, 5, null, 4, 2, 1, null, 0, null, null, null], pluck: 0.045, drone: 0.014 },
  trauer: { root: 130.8, scale: AEOLIAN, beat: 0.95, melody: [4, null, 3, 2, 1, null, 2, 0, null, 0, -1, 0, null, null], pluck: 0.055, drone: 0.034 },
  duester: { root: 110, scale: AEOLIAN, beat: 0.8, melody: [0, null, null, 1, 0, null, null, null, 0, null, 5, 4, null, null, null, null], pluck: 0.05, drone: 0.045 },
};

let music: { out: GainNode; stop: () => void } | undefined;

export function playMood(mood: Mood): void {
  stopMood();
  const a = audio();
  if (!a) return;
  const tune = TUNES[mood];
  const out = a.createGain();
  out.gain.value = 0;
  out.gain.setTargetAtTime(1, a.currentTime, 0.5);
  // Nachhall wie in einer Backsteinhalle
  const hall = a.createConvolver();
  const len = Math.round(a.sampleRate * 2.4);
  const ir = a.createBuffer(2, len, a.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  hall.buffer = ir;
  const wet = a.createGain();
  wet.gain.value = 0.5;
  out.connect(a.destination);
  out.connect(hall).connect(wet).connect(a.destination);

  // Bordun: Grundton und Quinte wie von einer Drehleier
  const drones = [1, 1.498, 0.5].map((r, i) => {
    const o = a.createOscillator();
    const f = a.createBiquadFilter();
    const g = a.createGain();
    o.type = "sawtooth";
    o.frequency.value = tune.root * r;
    o.detune.value = i * 4 - 4;
    f.type = "lowpass";
    f.frequency.value = 520;
    g.gain.value = tune.drone * (i === 2 ? 0.8 : 0.5);
    o.connect(f).connect(g).connect(out);
    o.start();
    return o;
  });

  let step = 0;
  let at = a.currentTime + 0.9;
  const schedule = () => {
    while (at < a.currentTime + 0.6) {
      const n = tune.melody[step % tune.melody.length];
      if (n !== null) {
        const octave = Math.floor(n / 7);
        const f = tune.root * 2 * Math.pow(2, octave + tune.scale[((n % 7) + 7) % 7] / 12);
        lute(a, out, f, at, tune.beat * 3 + 0.8, tune.pluck);
        if (step % 8 === 0) lute(a, out, f / 2, at + 0.02, 2.2, tune.pluck * 0.6);
      }
      at += tune.beat;
      step++;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 200);
  music = {
    out,
    stop: () => {
      window.clearInterval(timer);
      for (const o of drones) o.stop();
      out.disconnect();
      wet.disconnect();
    },
  };
}

export function stopMood(): void {
  if (!music || !ctx) return;
  const old = music;
  music = undefined;
  old.out.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  window.setTimeout(() => old.stop(), 3000);
}

/** Gezupfte Saite: Grundton mit rasch verklingenden Obertönen */
function lute(a: AudioContext, out: AudioNode, freq: number, t: number, dur: number, gain: number): void {
  for (const [mult, part, decay] of [[1, 1, 1], [2, 0.5, 0.6], [3, 0.28, 0.4], [4, 0.14, 0.25]]) {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = mult === 1 ? "triangle" : "sine";
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * part, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * decay);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur * decay + 0.05);
  }
}
