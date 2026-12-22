# Spielt Noten mit aufgenommenen Instrumenten (SoundFont über FluidSynth) und mischt sie mit Raumhall.
import json, os, random, re, struct, subprocess, tempfile, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np

SR = 48000
HIER = os.path.dirname(os.path.abspath(__file__))
BANK = os.path.join(HIER, "klaenge")          # entpacktes npm-Paket @jean-is/sounds (siehe README)
AUSGABE = os.path.join(HIER, "ausgabe")
ZIEL = os.path.join(HIER, "../../src/assets/musik")
SOUNDS = json.load(open(f"{BANK}/sounds.json"))
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)

def pitch(n):
    i = 1
    p = STEP[n[0]]
    while n[i] in "#b":
        p += 1 if n[i] == "#" else -1
        i += 1
    return p + 12 * (int(n[i:]) + 1)

def line(text, start=0.0):
    """'D4:2 A4:1 r:3 D3+A3:3 ^F4:1' -> [(Beginn, Dauer, [Tonhöhen], Verzierung)]; | nur zur Lesbarkeit"""
    out, t = [], start
    for tok in text.replace("|", " ").split():
        name, dur = tok.split(":")
        dur = float(dur)
        orn = name.startswith("^")
        if name != "r":
            out.append((t, dur, [pitch(x) for x in name.lstrip("^").split("+")], orn))
        t += dur
    return out, t

class Time:
    """Schläge -> Sekunden mit atmendem Tempo: Liste (Schlag, bpm), dazwischen linear"""
    def __init__(self, points, end):
        n = int(end * 48) + 2
        b = np.arange(n) / 48
        bpm = np.interp(b, [p[0] for p in points], [p[1] for p in points])
        self.b, self.s = b, np.concatenate([[0], np.cumsum(60 / bpm[:-1] / 48)])
    def __call__(self, beat):
        return float(np.interp(beat, self.b, self.s))

# Gestrichenes und Gesungenes setzt langsam ein: um so viele Sekunden früher anfangen
LEAD = {40: 0.055, 41: 0.06, 42: 0.085, 43: 0.06, 48: 0.06, 53: 0.05, 52: 0.06, 56: 0.03, 57: 0.04, 60: 0.05, 68: 0.03, 69: 0.045}

class Part:
    def __init__(self, program, gain=1.0, pan=0.0, send=0.3, sustained=False, jitter=0.008, legato=1.0, lowcut=60, highcut=12000, drums=False, seed=1):
        self.__dict__.update(locals())
        self.events = []  # (Sekunde, Bytes)
        self.rng = random.Random(seed)
    def note(self, t, d, p, v):
        v = max(1, min(127, int(v)))
        ch = 9 if self.drums else 0
        self.events.append((max(0, t), 1, bytes([0x90 | ch, p, v])))
        self.events.append((max(0, t) + max(0.03, d), 0, bytes([0x80 | ch, p, 0])))
    def cc(self, t, num, val):
        self.events.append((max(0, t), 0, bytes([0xB0, num, max(0, min(127, int(val)))])))
    def play(self, notes, time, vel=80, shape=None, roll=0.0, swell=0.0):
        """shape(beat) -> Faktor für die Lautstärke; roll = Sekunden zwischen Akkordtönen; swell = An- und Abschwellen je Ton"""
        for beat, dur, ps, orn in notes:
            k = shape(beat) if shape else 1
            lead = LEAD.get(self.program, 0)
            t0 = time(beat) + self.rng.gauss(0, self.jitter) - lead
            t1 = time(beat + dur)
            d = (t1 - time(beat)) * self.legato
            v = vel * k * self.rng.uniform(0.93, 1.05)
            if orn and d > 0.25:  # Pralltriller: Ton, Obernote, Ton
                p = ps[0]
                up = 2 if (p % 12) not in (4, 11, 9) else 1
                self.note(t0, 0.085, p, v * 0.9)
                self.note(t0 + 0.08, 0.08, p + up, v * 0.8)
                self.note(t0 + 0.155, d - 0.155, p, v)
            else:
                for i, p in enumerate(ps):
                    self.note(t0 + i * roll, d - i * roll, p, v * (1 - 0.05 * i))
            if swell and d > 0.5:
                for x in np.linspace(0, 1, max(4, int(d / 0.06))):
                    self.cc(t0 + 0.01 + x * (d - 0.03), 11, 127 * k ** 0.3 * (1 - swell * (1 - np.sin(np.pi * min(1, x * 0.9 + 0.08)))))
    def render(self, length):
        ev = sorted(self.events, key=lambda e: (e[0], e[1]))
        data, last = bytearray(), 0
        def var(n):
            out = [n & 127]
            while n > 127:
                n >>= 7
                out.append((n & 127) | 128)
            return bytes(reversed(out))
        ch = 9 if self.drums else 0
        if not self.drums:
            data += b"\0" + bytes([0xC0, self.program])
        data += b"\0" + bytes([0xB0 | ch, 7, 110]) + b"\0" + bytes([0xB0 | ch, 11, 127])
        for t, _, b in ev:
            tick = int(t * 1000)
            data += var(tick - last) + b
            last = tick
        data += var(4000) + b"\xff\x2f\x00"
        mid = b"MThd" + struct.pack(">IHHH", 6, 0, 1, 500) + b"MTrk" + struct.pack(">I", len(data)) + data
        font = f"{BANK}/{SOUNDS['files'][SOUNDS['drums'] if self.drums else SOUNDS['programs'][self.program]]['path']}"
        with tempfile.TemporaryDirectory() as tmp:
            open(f"{tmp}/a.mid", "wb").write(mid)
            r = subprocess.run(["fluidsynth", "-ni", "-q", "-R0", "-C0", "-g", "0.7", "-r", str(SR), "-O", "float", "-T", "raw", "-F", f"{tmp}/a.raw", font, f"{tmp}/a.mid"], capture_output=True, text=True)
            x = np.fromfile(f"{tmp}/a.raw", dtype=np.float32).reshape(-1, 2).mean(1)
        n = int(length * SR)
        x = np.pad(x, (0, max(0, n - len(x))))[:n].astype(np.float64)
        assert np.abs(x).max() > 1e-4, (self.program, "stumm", r.stderr[-300:])
        f = np.fft.rfftfreq(n, 1 / SR)
        X = np.fft.rfft(x) / np.sqrt(1 + (self.lowcut / np.maximum(f, 1)) ** 4) / np.sqrt(1 + (f / self.highcut) ** 4)
        return np.fft.irfft(X, n)

def hall(rt_low, rt_high, size, seed=7, pre=0.018):
    """Raumantwort: verrauschter Abklang, hohe Töne verhallen schneller"""
    rng = np.random.default_rng(seed)
    n = int(rt_low * 1.2 * SR)
    t = np.arange(n) / SR
    f = np.fft.rfftfreq(n, 1 / SR)
    out = []
    for c in range(2):
        noise = np.fft.rfft(rng.standard_normal(n))
        ir = np.zeros(n)
        edges = [0, 200, 500, 1200, 2800, 6000, 24000]
        for i in range(6):
            band = np.fft.irfft(noise * ((f >= edges[i]) & (f < edges[i + 1])), n)
            rt = rt_low + (rt_high - rt_low) * (i / 5) ** 0.8
            ir += band * 10 ** (-3 * t / rt) * [0.7, 1, 1, 0.8, 0.5, 0.22][i]
        ir *= np.minimum(1, t / (0.02 * size))
        for k in range(9):
            j = int((0.006 + rng.random() * 0.05 * size) * SR)
            ir[j] += rng.choice([-1, 1]) * 6 * (0.75 ** k)
        ir = np.pad(ir, (int(pre * SR), 0))[:n]
        out.append(ir / np.sqrt((ir ** 2).sum()))
    return np.array(out)

def mix(parts, length, room, name, wet=1.0, lufs=-18, fade=2.5, kbit=80):
    n = int(length * SR)
    with ThreadPoolExecutor(4) as ex:
        stems = list(ex.map(lambda p: p.render(length), parts.values()))
    dry, send, rep = np.zeros((2, n)), np.zeros((2, n)), []
    for (label, p), x in zip(parts.items(), stems):
        a = np.abs(x)
        loud = np.sqrt((x[a > a.max() * 0.02] ** 2).mean())
        x = x / loud * 0.05 * p.gain          # alle Stimmen auf gleiche Lautheit, dann bewusst gewichten
        ang = (p.pan + 1) * np.pi / 4
        st = np.array([np.cos(ang), np.sin(ang)])[:, None] * x * np.sqrt(2)
        dry += st * (1 - p.send * 0.35)
        send += (0.55 * st + 0.45 * st[::-1]) * p.send
        rep.append(f"{label}: {20*np.log10(np.sqrt((x**2).mean())+1e-9):.1f} dB")
    m = 1 << int(np.ceil(np.log2(n + room.shape[1])))
    rev = np.array([np.fft.irfft(np.fft.rfft(send[c], m) * np.fft.rfft(room[c], m), m)[:n] for c in range(2)])
    y = dry + rev * wet
    e = int(fade * SR)
    y[:, -e:] *= np.cos(np.linspace(0, np.pi / 2, e)) ** 2
    y = np.tanh(y / np.abs(y).max() * 1.05)
    os.makedirs(AUSGABE, exist_ok=True); os.makedirs(ZIEL, exist_ok=True)
    raw = f"{AUSGABE}/{name}.wav"
    with wave.open(raw, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y.T, -1, 1) * 32000).astype("<i2").tobytes())
    probe = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", raw, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    val = lambda k: float(re.findall(k + r":\s+(-?[\d.]+)", probe)[-1])
    db = min(lufs - val("I"), -1.5 - val("Peak"))   # gleichmäßig verstärken, die Dynamik bleibt erhalten
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", f"volume={db:.2f}dB", "-ar", str(SR), "-c:a", "libopus", "-b:a", f"{kbit}k", "-metadata", f"title={name}", f"{ZIEL}/{name}.ogg"], check=True)
    print(os.path.basename(name), f"{length:.0f} s, {val('I') + db:.1f} LUFS, Spitze {val('Peak') + db:.1f} dB |", ", ".join(rep))

def phrase(bars, beats, lo=0.82, hi=1.08):
    """Bogen über `bars` Takte: anschwellen, abklingen; Taktanfang leicht betont"""
    span = bars * beats
    def f(b):
        x = (b % span) / span
        return lo + (hi - lo) * np.sin(np.pi * min(1, x * 0.85 + 0.1)) + (0.05 if b % beats < 0.01 else 0)
    return f
