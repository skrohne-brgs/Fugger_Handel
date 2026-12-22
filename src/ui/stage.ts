// Bühne: zeigt ein Gemälde und erweckt es zum Leben – Wellen, Feuer, Kerzenlicht,
// Wetter und Kamerafahrten. Filmsequenzen und Räume benutzen dieselbe Bühne.
import { PICTURES, pictureUrl, type Picture, type PictureId, type Weather } from "./pictures";

/** Kameraeinstellung: Bildmitte x/y (0..1) und Vergrößerung (1 = ganzes Bild) */
export type Camera = [x: number, y: number, zoom: number];

const VERTEX = `
attribute vec2 a;
varying vec2 v;
void main() { v = a * 0.5 + 0.5; v.y = 1.0 - v.y; gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
varying vec2 v;
uniform sampler2D img;
uniform float t, waves, flash;
uniform vec2 center, span, rot;
uniform vec4 water[2];
uniform vec4 fire[3];
uniform vec4 light[4];

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 q = (v - 0.5) * span;
  q.x *= 1.7778;
  q = vec2(q.x * rot.x - q.y * rot.y, q.x * rot.y + q.y * rot.x);
  q.x /= 1.7778;
  vec2 p = center + q;
  vec2 d = vec2(0.0);
  float glint = 0.0;

  for (int i = 0; i < 2; i++) {
    vec4 w = water[i];
    if (w.z <= w.x) continue;
    float m = smoothstep(w.x, w.x + 0.06, p.x) * (1.0 - smoothstep(w.z - 0.06, w.z, p.x))
            * smoothstep(w.y, w.y + 0.08, p.y) * (1.0 - smoothstep(w.w - 0.03, w.w, p.y));
    float depth = clamp((p.y - w.y) / 0.5, 0.05, 1.0);
    float freq = mix(150.0, 34.0, depth);
    float a = noise(vec2(p.x * freq * 0.35 + t * 0.35, p.y * freq - t * 1.1)) - 0.5;
    float b = noise(vec2(p.x * freq * 0.2 - t * 0.25, p.y * freq * 0.6 + t * 0.7)) - 0.5;
    d += m * depth * waves * vec2(a * 0.010 + b * 0.006, b * 0.0055);
    glint += m * a * b * 0.55;
  }
  for (int i = 0; i < 3; i++) {
    vec4 f = fire[i];
    if (f.z <= 0.0) continue;
    vec2 r = (p - f.xy) / f.zw;
    float m = 1.0 - smoothstep(0.35, 1.0, length(r));
    // Flammen züngeln in fester Größe, und nur Glühendes bewegt sich – Balken und Mauern stehen still
    vec2 size = min(f.zw, vec2(0.055, 0.10));
    vec3 o = texture2D(img, p).rgb;
    m *= smoothstep(0.30, 0.65, o.r - o.b * 0.6);
    vec2 s = p / size;
    float a = noise(vec2(s.x * 2.6, s.y * 2.2 + t * 3.2)) - 0.5;
    float b = noise(vec2(s.x * 5.0 + 7.0, s.y * 4.0 + t * 5.0)) - 0.5;
    d += m * vec2(a * 0.26 + b * 0.14, a * 0.24) * size;
  }

  vec3 c = texture2D(img, clamp(p + d, 0.001, 0.999)).rgb;
  c *= 1.0 + glint;
  for (int i = 0; i < 4; i++) {
    vec4 l = light[i];
    if (l.z <= 0.0) continue;
    vec2 r = p - l.xy;
    r.y *= 0.5625;
    float m = pow(1.0 - clamp(length(r) / l.z, 0.0, 1.0), 1.6);
    float fl = noise(vec2(t * 2.3 + float(i) * 17.0, 1.5)) * 0.65 + noise(vec2(t * 7.5, float(i) * 9.0)) * 0.35 - 0.45;
    c *= 1.0 + m * l.w * fl * 2.4;
    c += m * l.w * vec3(0.10, 0.055, 0.015) * (0.6 + fl);
  }
  c += flash * vec3(0.30, 0.34, 0.42) * (1.0 - p.y * 0.7) * (0.35 + c);
  gl_FragColor = vec4(c, 1.0);
}`;

interface Particle { x: number; y: number; z: number; vx: number; vy: number; phase: number }

const COUNTS: Record<Weather, number> = { schnee: 170, regen: 240, funken: 90, nebel: 7, staub: 55 };

export function reducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const cache = new Map<PictureId, Promise<ImageBitmap | HTMLImageElement>>();

/**
 * Lädt ein Gemälde. Über fetch, weil WebGL Bilder von file:// sonst ablehnt;
 * klappt das nicht, bleibt das gewöhnliche Bildelement.
 */
function loadPicture(id: PictureId): Promise<ImageBitmap | HTMLImageElement> {
  let p = cache.get(id);
  if (!p) {
    const url = pictureUrl(id);
    p = fetch(url)
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b))
      .catch(() => new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Bild fehlt: ${id}`));
        img.src = url;
      }));
    p.catch(() => cache.delete(id));
    cache.set(id, p);
    // Nur wenige große Bilder im Speicher halten
    if (cache.size > 6) cache.delete(cache.keys().next().value!);
  }
  return p;
}

export function preload(ids: PictureId[]): void {
  for (const id of ids) loadPicture(id).catch(() => undefined);
}

interface GlKit { gl: WebGLRenderingContext; u: (name: string) => WebGLUniformLocation | null; tex: WebGLTexture }

export class Stage {
  readonly el: HTMLElement;
  private view: HTMLCanvasElement;
  private air: HTMLCanvasElement;
  private kit?: GlKit;
  private flat?: CanvasRenderingContext2D;
  private lost = false;
  private bitmap?: ImageBitmap | HTMLImageElement;
  private pic: Picture = {};
  private current?: PictureId;
  private token = 0;
  private from: Camera = [0.5, 0.5, 1];
  private to: Camera = [0.5, 0.5, 1];
  private began = 0;
  private duration = 1;
  private raf = 0;
  private last = 0;
  private particles = new Map<Weather, Particle[]>();
  private nextFlash = 0;
  private flashAt = -10;
  private minFrame: number;
  private maxWidth: number;

  constructor(host: HTMLElement, opts: { fps?: number; maxWidth?: number } = {}) {
    this.minFrame = 1000 / (opts.fps ?? 60) - 3;
    this.maxWidth = opts.maxWidth ?? 1920;
    this.el = document.createElement("div");
    this.el.className = "stage";
    this.view = document.createElement("canvas");
    this.air = document.createElement("canvas");
    this.el.append(this.view, this.air);
    host.append(this.el);
    // Nach Ruhezustand oder Wechsel der Grafikkarte geht der WebGL-Kontext verloren: neu aufbauen
    this.view.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.kit = undefined;
      this.lost = true;
    });
    this.view.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      this.kit = this.createGl();
      this.upload();
    });
    this.kit = this.createGl();
    if (!this.kit) this.flat = this.view.getContext("2d") ?? undefined;
  }

  private createGl(): GlKit | undefined {
    const gl = this.view.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) return undefined;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("Bühne ohne WebGL:", gl.getProgramInfoLog(prog));
      // Die Leinwand ist nun an WebGL gebunden – für den einfachen Weg eine neue nehmen
      const fresh = document.createElement("canvas");
      this.view.replaceWith(fresh);
      this.view = fresh;
      return undefined;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, val] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    const names = new Map<string, WebGLUniformLocation | null>();
    return { gl, tex, u: (n) => (names.has(n) ? names.get(n)! : (names.set(n, gl.getUniformLocation(prog, n)), names.get(n)!)) };
  }

  get picture(): PictureId | undefined {
    return this.current;
  }

  /** Zeigt ein Gemälde; die Kamera wandert in `seconds` von `from` nach `to`. */
  async show(id: PictureId, from: Camera = [0.5, 0.5, 1.03], to: Camera = from, seconds = 1): Promise<void> {
    const token = ++this.token;
    const bmp = await loadPicture(id);
    if (token !== this.token) return;
    this.bitmap = bmp;
    this.current = id;
    this.pic = PICTURES[id];
    this.from = from;
    this.to = reducedMotion() ? from : to;
    this.duration = Math.max(0.1, seconds);
    this.began = performance.now();
    this.particles.clear();
    this.nextFlash = 1.2 + Math.random() * 2;
    this.flashAt = -10;
    this.upload();
    this.start();
  }

  private upload(): void {
    if (!this.kit || !this.bitmap) return;
    const { gl, tex } = this.kit;
    try {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.bitmap);
    } catch {
      // Bild darf nicht in WebGL (Herkunftsregeln): einfache Leinwand benutzen
      const fresh = document.createElement("canvas");
      this.view.replaceWith(fresh);
      this.view = fresh;
      this.kit = undefined;
      this.flat = fresh.getContext("2d") ?? undefined;
    }
  }

  start(): void {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy(): void {
    this.token++;
    this.stop();
    this.kit?.gl.getExtension("WEBGL_lose_context")?.loseContext();
    this.el.remove();
  }

  private frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    if (now - this.last < this.minFrame) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const w = Math.min(this.maxWidth, Math.round(this.el.clientWidth * Math.min(2, devicePixelRatio || 1)));
    if (!w || !this.el.clientHeight || !this.bitmap || this.lost) return;
    const h = Math.round((w * this.el.clientHeight) / this.el.clientWidth);
    for (const c of [this.view, this.air]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.draw(w, h, Math.max(0, now - this.began) / 1000);
    this.drawAir(w, h, dt);
    // Wer Bewegung reduziert haben möchte, bekommt ein Standbild
    if (reducedMotion()) this.stop();
  };

  private draw(w: number, h: number, t: number): void {
    const k = Math.min(1, t / this.duration);
    const e = k * k * (3 - 2 * k);
    let [cx, cy, zoom] = this.from.map((a, i) => a + (this.to[i] - a) * e) as Camera;
    const sway = reducedMotion() ? 0 : this.pic.sway ?? 0;
    if (sway) zoom = Math.max(zoom, 1 + 0.07 * sway);
    // Bild füllt die Bühne (wie background-size: cover)
    const stage = w / h, image = 16 / 9;
    let sx = 1 / zoom, sy = 1 / zoom;
    if (stage > image) sy *= image / stage; else sx *= stage / image;
    const margin = 0.02 * sway;
    cx = Math.min(1 - sx / 2 - margin, Math.max(sx / 2 + margin, cx)) + Math.sin(t * 0.53) * 0.006 * sway;
    cy = Math.min(1 - sy / 2 - margin, Math.max(sy / 2 + margin, cy)) + Math.sin(t * 0.9) * 0.012 * sway;
    const angle = Math.sin(t * 0.7) * 0.016 * sway;

    if (!this.kit) {
      const b = this.bitmap!;
      this.flat?.drawImage(b, (cx - sx / 2) * b.width, (cy - sy / 2) * b.height, sx * b.width, sy * b.height, 0, 0, w, h);
      return;
    }
    let flash = 0;
    if (this.pic.lightning && !reducedMotion()) {
      if (t > this.nextFlash) {
        this.flashAt = t;
        this.nextFlash = t + 3.5 + Math.random() * 5;
      }
      const since = t - this.flashAt;
      if (since < 0.9) flash = Math.exp(-since * 5) * 0.8;
    }
    const { gl, u } = this.kit;
    gl.viewport(0, 0, w, h);
    gl.uniform1f(u("t"), t);
    gl.uniform1f(u("waves"), this.pic.waves ?? 1);
    gl.uniform1f(u("flash"), flash);
    gl.uniform2f(u("center"), cx, cy);
    gl.uniform2f(u("span"), sx, sy);
    gl.uniform2f(u("rot"), Math.cos(angle), Math.sin(angle));
    gl.uniform4fv(u("water[0]"), pack(this.pic.water, 2));
    gl.uniform4fv(u("fire[0]"), pack(this.pic.fire, 3));
    gl.uniform4fv(u("light[0]"), pack(this.pic.light, 4));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ------------------------------------------------------------ Luft: Schnee, Regen, Funken, Nebel, Staub

  private drawAir(w: number, h: number, dt: number): void {
    const c = this.air.getContext("2d")!;
    c.clearRect(0, 0, w, h);
    if (reducedMotion()) return;
    for (const kind of this.pic.weather ?? []) {
      let ps = this.particles.get(kind);
      if (!ps) this.particles.set(kind, (ps = Array.from({ length: COUNTS[kind] }, () => spawn(kind))));
      drawWeather(c, kind, ps, w, h, dt);
    }
  }
}

function pack(list: [number, number, number, number][] | undefined, n: number): Float32Array {
  const out = new Float32Array(n * 4);
  list?.slice(0, n).forEach((v, i) => out.set(v, i * 4));
  return out;
}

function spawn(kind: Weather): Particle {
  const z = 0.3 + Math.random() * 0.7;
  const p: Particle = { x: Math.random() * 1.2 - 0.1, y: Math.random(), z, vx: 0, vy: 0, phase: Math.random() * 6.28 };
  switch (kind) {
    case "schnee": p.vx = -0.02 * z; p.vy = 0.07 * z; break;
    case "regen": p.vx = -0.22 * z; p.vy = 1.5 * z; break;
    case "funken": p.vx = 0.03 * z; p.vy = -0.12 * z; break;
    case "nebel": p.vx = 0.012 * z; p.y = 0.45 + Math.random() * 0.5; break;
    case "staub": p.vx = 0.004; p.vy = -0.006 * z; break;
  }
  return p;
}

function drawWeather(c: CanvasRenderingContext2D, kind: Weather, ps: Particle[], w: number, h: number, dt: number): void {
  const s = h / 1080;
  if (kind === "regen") {
    c.strokeStyle = "rgba(200, 215, 230, 0.22)";
    c.lineWidth = Math.max(1, 1.3 * s);
    c.beginPath();
  }
  for (const p of ps) {
    p.phase += dt;
    p.x += (p.vx + (kind === "schnee" || kind === "funken" ? Math.sin(p.phase * 1.3) * 0.02 * p.z : 0)) * dt;
    p.y += p.vy * dt;
    if (p.y > 1.05) { p.y = -0.05; p.x = Math.random() * 1.2 - 0.1; }
    if (p.y < -0.05) { p.y = 1.02; p.x = Math.random(); }
    const edge = kind === "nebel" ? 0.45 : 0.15;
    if (p.x > 1 + edge) p.x = -edge;
    if (p.x < -edge) p.x = 1 + edge;
    const x = p.x * w, y = p.y * h;
    switch (kind) {
      case "regen":
        c.moveTo(x, y);
        c.lineTo(x + p.vx * h * 0.03, y + p.vy * h * 0.03);
        break;
      case "schnee":
        c.fillStyle = `rgba(255, 255, 255, ${0.35 + p.z * 0.5})`;
        dot(c, x, y, (1 + p.z * 3.2) * s);
        break;
      case "funken": {
        const a = (0.45 + 0.55 * Math.sin(p.phase * 9)) * Math.min(1, p.y * 1.6);
        c.fillStyle = `rgba(255, ${140 + p.z * 70}, 50, ${Math.max(0, a)})`;
        dot(c, x, y, (0.9 + p.z * 2) * s);
        break;
      }
      case "staub":
        c.fillStyle = `rgba(255, 232, 185, ${0.1 + 0.16 * (0.5 + 0.5 * Math.sin(p.phase * 0.8))})`;
        dot(c, x, y, (0.8 + p.z * 1.7) * s);
        break;
      case "nebel": {
        const r = h * (0.35 + p.z * 0.3);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        const a = 0.09 * (0.7 + 0.3 * Math.sin(p.phase * 0.3));
        g.addColorStop(0, `rgba(214, 219, 222, ${a})`);
        g.addColorStop(1, "rgba(214, 219, 222, 0)");
        c.fillStyle = g;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
        break;
      }
    }
  }
  if (kind === "regen") c.stroke();
}

function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, 6.283);
  c.fill();
}
