# Die Musik zu „Kogge & Kontor“: eigene Stücke im Stil des 14. Jahrhunderts.
# Aufruf: python3 stuecke.py            (alle)   oder   python3 stuecke.py karte trauer
import sys
from klang import *

# ------------------------------------------------------------ Das Thema des Hauses (d-dorisch)
THEMA = """D4:2 A4:1 | ^A4:1.5 G4:.5 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1 A4:2 |
D4:2 A4:1 | C5:1.5 D5:.5 C5:1 | A4:1 G4:.5 F4:.5 E4:1 | D4:3 |
^D5:2 C5:1 | E5:1.5 D5:.5 C5:1 | B4:1 C5:.5 B4:.5 A4:1 | G4:1 A4:2 |
F5:1.5 E5:.5 D5:1 | C5:1.5 B4:.5 A4:1 | F4:1 E4:1 C4:1 | D4:3"""
HARMONIE = ["Dm","Dm","F","C Am","Dm","F","Am C","D5","Dm","C","G","C Am","Dm","Am","F C","D5"]
CHORD = {"Dm":("D","A","F"), "F":("F","C","A"), "C":("C","G","E"), "Am":("A","E","C"), "G":("G","D","B"), "D5":("D","A","D"),
         "D":("D","A","F#"), "Em":("E","B","G"), "Gm":("G","D","Bb"), "Bb":("Bb","F","D")}

def up(note, octv, above):
    """Tonname in der ersten Lage oberhalb von `above`"""
    p = pitch(f"{note}{octv}")
    while p <= above: p += 12
    return p

def voicing(ch, low):
    r, q, z = CHORD[ch]
    a = pitch(f"{r}2")
    while a < low: a += 12
    b = up(q, 1, a); c = a + 12; d = up(z, 1, c)
    return a, b, c, d

def split(h):
    c = h.split()
    return [(0, 3, c[0])] if len(c) == 1 else ([(0, 1, c[0]), (1, 2, c[1])] if h != "Am C" else [(0, 1, c[0]), (1, 2, c[1])])

def harp(harm, start):
    out = []
    for i, h in enumerate(harm):
        for off, dur, ch in split(h):
            a, b, c, d = voicing(ch, 43)
            pat = [a, b, c, d, c, b] if dur == 3 else ([a, c] if dur == 1 else [a, b, c, d])
            for k, p in enumerate(pat):
                out.append((start + i * 3 + off + k * 0.5, min(1.4, dur - k * 0.5), [p], False))
    return out

def ausfahrt():
    end = 4*3 + 16*3 + 16*3 + 8*3
    v1, v2, coda = 12, 60, 108
    T = Time([(0,88),(10,94),(12,96),(v1+22,96),(v1+24,90),(v1+26,97),(v2-3,96),(v2-1,86),(v2+1,99),(v2+22,99),(v2+24,93),(v2+26,100),(coda-3,98),(coda-1,86),(coda+1,92),(end-8,86),(end-3,68),(end,60)], end)
    L = T(end) + 5
    bow = phrase(4, 3)
    P = dict(
        harfe=Part(46, 0.62, -0.35, 0.40, jitter=0.010, seed=1),
        blockfloete=Part(74, 0.80, 0.12, 0.42, legato=0.97, lowcut=180, highcut=8000, seed=2),
        fidel=Part(41, 0.88, -0.10, 0.38, legato=1.02, lowcut=150, highcut=7000, seed=3),
        laute=Part(24, 0.60, 0.42, 0.28, jitter=0.010, highcut=7000, seed=4),
        bass=Part(42, 0.60, 0.05, 0.35, legato=1.0, highcut=4000, seed=5),
        chor=Part(53, 0.50, 0.0, 0.75, legato=1.0, lowcut=140, highcut=6000, seed=6),
        trommel=Part(116, 0.30, 0.0, 0.45, jitter=0.006, highcut=2500, seed=7),
    )
    P["harfe"].play(harp(["D5","Dm","C","D5"], 0) + harp(HARMONIE, v1) + harp(HARMONIE, v2) + harp(["Dm","Am","F C","Dm","Dm","Am","F C"], coda), T, 66, phrase(4,3,0.8,1.05))
    P["harfe"].play(line("D2+A2+D3+A3+D4:3", coda+21)[0], T, 62, roll=0.11)
    P["blockfloete"].play(line(THEMA, v1)[0], T, 84, bow, swell=0.18)
    gegen = """r:3 | D5:1 E5:1 F5:1 | A5:2 G5:1 | E5:3 | F5:2 E5:1 | F5:2 A5:1 | E5:1 G5:2 | F5:1 E5:.5 F5:.5 D5:1 |
    A5:2 F5:1 | G5:3 | G5:1 D5:2 | E5:3 | A5:1.5 G5:.5 F5:1 | E5:3 | A5:1 G5:2 | A5:3"""
    P["blockfloete"].play(line(gegen, v2)[0], T, 62, bow, swell=0.25)
    P["fidel"].play(line(THEMA, v2)[0], T, 88, bow, swell=0.22)
    P["fidel"].play(line("A3:12 | D4:3 E4:3 | C4:3 | D4:3", v1+24)[0], T, 46, swell=0.3)
    roots = lambda harm, s: [(s + i*3 + o, d, [voicing(c, 36)[0]], False) for i, h in enumerate(harm) for o, d, c in split(h)]
    P["bass"].play(line("D2:12", 0)[0], T, 50, swell=0.35)
    P["bass"].play(line("D2:12 | D2:12", v1)[0] + roots(HARMONIE[8:], v1+24), T, 58, swell=0.2)
    P["bass"].play(roots(HARMONIE, v2), T, 72, bow, swell=0.18)
    P["bass"].play(line("D2:3 A2:3 F2:1 C2:2 D2:3 | D2:3 A2:3 F2:1 C2:2 D2:3", coda)[0], T, 58, swell=0.25)
    # Laute: gebrochener Akkord auf 1, Einzeltöne auf 2 und 3
    lute = []
    for i, h in enumerate(HARMONIE):
        for o, d, ch in split(h):
            a, b, c, e = voicing(ch, 48)
            lute.append((v2 + i*3 + o, d, [a, b, c, e] if d > 1 else [a, c], False))
            if d == 3: lute += [(v2+i*3+1, 1, [c], False), (v2+i*3+2, .5, [b], False), (v2+i*3+2.5, .5, [c], False)]
    P["laute"].play(lute, T, 70, bow, roll=0.028)
    P["trommel"].play([(v2+i*3+o, .5, [p], False) for i in range(16) for o, p in ((0,45),(2,50)) if not (o == 2 and i % 4 == 3)], T, 58, lambda b: 1.0 if (b-v2) % 3 < .1 else 0.55)
    # Ausklang: der Chor nimmt den Schluss des Themas auf
    schluss = "F5:1.5 E5:.5 D5:1 | C5:1.5 B4:.5 A4:1 | F4:1 E4:1 C4:1 | D4:3"
    P["chor"].play(line(schluss + " | " + schluss.replace("D4:3", "D4:6").replace("F5","F4").replace("E5","E4").replace("D5","D4").replace("C5:1.5 B4:.5 A4:1", "C4:1.5 B3:.5 A3:1").replace("F4:1 E4:1 C4:1", "F4:1 E4:1 C4:1"), coda)[0], T, 72, phrase(4,3,.85,1.0), swell=0.25)
    P["chor"].play(line("D4:3 | E4:3 | C4:1 G3:2 | A3:3 | A3:3 | E3:3 | C4:1 G3:2 | A3:6", coda)[0], T, 58, swell=0.25)
    P["chor"].play(line("r:12 | D3:6 A3:3 G3:3 A3:12", v2+24)[0], T, 40, swell=0.4)
    mix(P, L, hall(2.8, 1.1, 1.0), "ausfahrt", wet=0.95, lufs=-20, fade=3)

# ------------------------------------------------------------ Hinterzimmer (e-phrygisch)
def hinterzimmer():
    a, b, end = 0, 32, 68
    T = Time([(0,54),(12,56),(15,50),(17,57),(29,54),(31,46),(33,60),(47,58),(63,54),(66,40),(end,38)], end)
    L = T(end) + 5
    P = dict(
        laute=Part(24, 1.0, -0.12, 0.30, jitter=0.014, highcut=5500, seed=11),
        bordun=Part(43, 0.50, 0.15, 0.45, highcut=1800, lowcut=35, seed=12),
        cello=Part(42, 0.42, 0.30, 0.45, highcut=2600, seed=13),
        floete=Part(69, 0.52, 0.25, 0.60, highcut=4500, lowcut=150, legato=0.99, seed=14),
        schritte=Part(116, 0.20, -0.30, 0.55, highcut=900, seed=15),
        glocke=Part(14, 0.16, 0.65, 0.95, highcut=2200, seed=16),
    )
    P["laute"].play(line("""r:4 | E3:1 B3:.5 C4:.5 B3:2 | A3:.5 G3:.5 F3:1 E3:2 | E3:1 B3:.5 C4:.5 D4:1 C4:1 | B3:3 r:1 |
      E4:1 D4:.5 C4:.5 B3:1 A3:1 | C4:.5 B3:.5 A3:1 G3:1 F3:1 | A3:1 G3:.5 F3:.5 F3:1 D3:1""")[0], T, 78, phrase(2,4,.85,1.06))
    P["laute"].play(line("r:4 | E2:4 | r:4 | E2:4 | E2+B2:4 | A2:4 | F2:4 | D2:4")[0], T, 66, roll=0.05)
    P["laute"].play(line("E2+B2+E3+G3+B3:4 | " + "E2:1 B2:.5 E3:.5 F3:1 E3:.5 B2:.5 | "*3 + "F2:1 C3:.5 F3:.5 A3:1 F3:.5 C3:.5 | A2:1 E3:.5 A3:.5 C4:1 A3:.5 E3:.5 | F2:1 C3:.5 F3:.5 E3:1 D3:1 | E2+B2+E3:4 | r:2 F3:.5 G3:.5 F3:1 | E2+B2+E3:4", b)[0], T, 60, phrase(2,4,.85,1.05), roll=0.05)
    # Das Thema des Hauses, ins Dunkle gewendet
    P["floete"].play(line("E4:2 B4:2 | B4:1.5 A4:.5 B4:2 | D5:1.5 C5:.5 B4:2 | A4:1.5 G4:.5 F4:2 | E4:2 A4:1 C5:1 | A4:1 G4:.5 F4:.5 G4:1 F4:1 | E4:4", b+4)[0], T, 72, phrase(4,4,.8,1.06), swell=0.3)
    P["bordun"].play(line("E2:8 E2:8 E2:4 A1:4 F1:4 D2:4 | E1:16 F1:4 A1:4 F1:4 E1:8")[0], T, 56, swell=0.4)
    P["cello"].play(line("r:8 B2:8 G2:4 E3:4 C3:4 A2:4 | B2:8 G2:4 B2:4 C3:4 E3:4 A2:4 B2:4 B2:4")[0], T, 46, swell=0.45)
    P["schritte"].play([(b+4+i*2+o, .5, [p], False) for i in range(14) for o, p in ((0, 40), (.75, 36))], T, 46, lambda x: 1 if (x-b) % 2 < .1 else .6)
    P["glocke"].play(line("E4:8 r:24 | E4:8 r:20 E4:4")[0], T, 44)
    mix(P, L, hall(1.7, 0.7, 0.6, seed=9), "hinterzimmer", wet=0.9, lufs=-21, fade=3)

# ------------------------------------------------------------ Hochzeitstanz: Estampie (g-mixolydisch, 6 Achtel)
def tanz():
    o, z = "G4:1 F4:1 G4:1 A4:3", "A4:2 F4:1 G4:3"
    A = "G4:2 A4:1 B4:2 C5:1 | D5:3 D5:2 C5:1 | B4:2 C5:1 A4:2 B4:1 | "
    B = "D5:2 E5:1 F5:2 E5:1 | D5:2 C5:1 B4:2 G4:1 | C5:2 B4:1 A4:2 B4:1 | "
    C = "^G5:3 F5:2 E5:1 | D5:1 E5:1 F5:1 E5:2 D5:1 | C5:2 D5:1 B4:2 C5:1 | "
    reigen = " | ".join(x + e for x in (A, B, C) for e in (o, z))
    intro, rd = 24, 144
    r1, r2 = intro, intro + rd
    end = r2 + rd + 6
    T = Time([(0,330),(r1,342),(r2-6,344),(r2,352),(end-24,360),(end-9,345),(end-5,250),(end,240)], end)
    L = T(end) + 3.5
    P = dict(
        blockfloete=Part(74, 0.80, 0.22, 0.30, legato=0.86, lowcut=200, highcut=9000, jitter=.006, seed=21),
        schalmei=Part(68, 0.72, -0.22, 0.32, legato=0.90, lowcut=200, highcut=7500, jitter=.007, seed=22),
        fidel=Part(40, 0.62, 0.05, 0.30, legato=0.92, lowcut=180, highcut=7500, jitter=.009, seed=23),
        bordun=Part(41, 0.42, -0.05, 0.32, highcut=3500, seed=24),
        laute=Part(24, 0.66, 0.48, 0.22, highcut=7500, jitter=.007, seed=25),
        bass=Part(42, 0.50, 0.0, 0.25, legato=0.7, highcut=3000, seed=26),
        trommel=Part(116, 0.62, -0.08, 0.28, jitter=.004, highcut=4000, seed=27),
        tamburin=Part(0, 0.20, 0.40, 0.30, jitter=.005, lowcut=900, highcut=11000, drums=True, seed=28),
    )
    acc = lambda x: 1.08 if x % 6 < .01 else (1.0 if x % 3 < .01 else .88)
    P["blockfloete"].play(line(reigen, r1)[0], T, 88, acc)
    hoch = lambda ns, k: [(t, d, [p + k for p in ps], orn) for t, d, ps, orn in ns]
    P["schalmei"].play(line(reigen, r2)[0], T, 90, acc)
    P["blockfloete"].play([n for n in hoch(line(reigen, r2)[0], 12) if n[0] < r2 + 96], T, 62, acc)
    P["fidel"].play(hoch(line(reigen, r1)[0], -12)[len(line(A+o+"|"+A+z)[0]):], T, 60, acc)
    # Zweiter Durchgang: Fidel eine Quinte tiefer in Parallelen – so sang und spielte man es damals
    par = {pitch(n): pitch(m) for n, m in zip("F4 G4 A4 B4 C5 D5 E5 F5 G5".split(), "B3 C4 D4 E4 F4 G4 A4 B4 C5".split())}
    par[pitch("F4")] = pitch("C4"); par[pitch("F5")] = pitch("C5"); par[pitch("G4")] = pitch("D4"); par[pitch("G5")] = pitch("D5"); par[pitch("B4")] = par[pitch("C5")] = pitch("G4")
    P["fidel"].play([(t, d, [par[p] for p in ps], False) for t, d, ps, _ in line(reigen, r2)[0]], T, 66, acc)
    n8 = (end - 6) // 24
    P["bordun"].play([(i*24, 23.7, [55, 62], False) for i in range(n8)], T, 60, swell=0.1)
    lute, bass = [], []
    for bar in range(4, (end - 6) // 6):
        t, k = bar * 6, (bar - 4) % 8
        ch = {3: (50, 57, 62, 69), 7: (53, 60, 65, 69)}.get(k, (55, 62, 67, 71 if k in (0, 2, 4, 6) else 74))
        g = (55, 62, 67, 74)
        reib = k in (2, 6) and ((bar - 4) % 24) // 8 > 0   # hier liegt c in der Melodie
        if reib: ch = (55, 60, 67, 72)
        zwei = g if k == 7 or k % 4 != 3 else ch
        if reib: zwei = (50, 57, 62, 69)
        lute += [(t, 2, list(ch), False), (t+2, 1, [ch[2]], False), (t+3, 2, list(zwei)[1:], False), (t+5, 1, [zwei[2]], False)]
        lo = 48 if reib else {3: 38, 7: 41}.get(k, 43)
        bass += [(t, 2.4, [lo], False), (t+3, 2.4, [43 if k == 7 else 38 if reib else lo], False)]
    P["laute"].play(lute, T, 72, acc, roll=0.012)
    P["bass"].play(bass, T, 74, acc)
    dr = []
    for bar in range((end - 6) // 6):
        t = bar * 6
        dr += [(t, 1, [43], 0), (t+2, 1, [55], 0), (t+3, 1, [50], 0), (t+5, 1, [55], 0)]
        if bar % 4 == 3: dr += [(t+4, 1, [55], 0)]
    w = {0: 1.1, 2: .5, 3: .85, 4: .55, 5: .62}
    P["trommel"].play([(t, d, p, False) for t, d, p, _ in dr], T, 84, lambda x: w[int(round(x % 6))] * (0.75 if x < r1 else 1))
    P["tamburin"].play([(r2 + i*3 + k, .5, [54], False) for i in range(rd // 3) for k in (0, 2)], T, 70, lambda x: 1 if x % 3 < .1 else .55)
    s = end - 6
    for n, notes, v in (("schalmei", "G4:6", 92), ("blockfloete", "G5:6", 78), ("fidel", "D4:6", 80), ("bass", "G2:6", 84)):
        P[n].play(line(notes, s)[0], T, v)
    P["laute"].play(line("G2+D3+G3+B3+D4+G4:6", s)[0], T, 88, roll=0.03)
    P["trommel"].play(line("G2:3", s)[0], T, 105)
    mix(P, L, hall(1.6, 0.8, 0.7, seed=5), "tanz", wet=0.7, lufs=-18, fade=2)

# ------------------------------------------------------------ Werkzeug für die folgenden Stücke
def teile(harm, start, bar, teil=None):
    """('F C', ...) -> (Beginn, Dauer, Akkord); zwei Akkorde teilen sich den Takt (im Dreier 1+2)"""
    for i, h in enumerate(harm):
        c = h.split()
        ds = [bar] if len(c) == 1 else ([1, 2] if bar == 3 else [bar / 2] * 2)
        t = start + i * bar
        for d, ch in zip(ds, c):
            yield t, d, ch
            t += d

def zupfen(harm, start, bar, low, pat, step=0.5, ring=1.6):
    """gebrochene Akkorde: pat = Folge von Akkordtönen 0..3; gedämpft, sobald die Harmonie wechselt"""
    out = []
    for t, d, ch in teile(harm, start, bar):
        v = voicing(ch, low)
        for k in range(int(d / step)):
            x = pat[k % len(pat)]
            if x is not None: out.append((t + k * step, min(ring, d - k * step), [v[x]], False))
    return out

def liegen(harm, start, bar, low, tones=(0,)):
    return [(t, d, [voicing(ch, low)[x] for x in tones], False) for t, d, ch in teile(harm, start, bar)]

def noten(text, start=0.0, um=0):
    return [(t, d, [p + um for p in ps], o) for t, d, ps, o in line(text, start)[0]]

# ------------------------------------------------------------ Karte 2: Kauffahrt (c-ionisch, gemächlich)
def kauffahrt():
    A = """G4:1.5 A4:.5 C5:1 D5:1 | ^E5:1.5 D5:.5 C5:2 | D5:1 C5:.5 A4:.5 C5:1 A4:1 | G4:3 r:1 |
           G4:1.5 A4:.5 C5:1 D5:1 | E5:1 G5:1 E5:1 D5:1 | C5:1 A4:1 G4:1 A4:.5 B4:.5 | C5:4"""
    B = """A4:1.5 B4:.5 C5:1 A4:1 | B4:1 G4:3 | F4:1.5 G4:.5 A4:1 F4:1 | G4:3 A4:.5 B4:.5 |
           ^C5:1.5 D5:.5 E5:1 C5:1 | D5:1 C5:.5 B4:.5 A4:2 | G4:1 A4:.5 B4:.5 D5:1 B4:1 | C5:4"""
    HA = ["C","C","F","G","C","C","F G","C"]; HB = ["Am","G","F","G","Am","Dm","G","C"]
    a, b, c, z = 8, 40, 72, 104
    end = 114
    T = Time([(0,88),(8,93),(38,93),(40,86),(42,94),(70,93),(72,86),(74,96),(100,95),(104,84),(110,66),(end,56)], end)
    bow = phrase(4, 4)
    P = dict(
        laute=Part(24, 0.70, 0.35, 0.28, highcut=7000, jitter=.010, seed=31),
        harfe=Part(46, 0.42, -0.42, 0.42, seed=32),
        fidel=Part(41, 0.80, -0.12, 0.38, legato=1.02, lowcut=150, highcut=7000, seed=33),
        blockfloete=Part(74, 0.74, 0.15, 0.42, legato=0.96, lowcut=200, highcut=8000, seed=34),
        bass=Part(42, 0.55, 0.05, 0.32, highcut=3500, seed=35),
        trommel=Part(116, 0.20, 0.0, 0.42, highcut=2200, seed=36))
    H = ["C","G"] + HA + HB + HA
    P["laute"].play(zupfen(H, 0, 4, 48, [0,2,1,2,3,2,1,2]), T, 66, phrase(4,4,.85,1.05))
    P["harfe"].play(liegen(H[2:], a, 4, 43, (0,1,2,3)), T, 60, roll=0.06)
    P["fidel"].play(noten(A, a) + noten(A, c), T, 84, bow, swell=.2)
    P["fidel"].play(liegen(HB, b, 4, 55), T, 48, swell=.35)
    P["blockfloete"].play(noten(B, b), T, 82, bow, swell=.2)
    P["blockfloete"].play(noten("E5:3 G5:1 | G5:4 | F5:2 F5:1 E5:1 | D5:3 r:1 | E5:3 G5:1 | C5:4 | A5:2 G5:1 F5:.5 D5:.5 | E5:4", c), T, 60, bow, swell=.25)
    P["bass"].play(liegen(H, 0, 4, 36), T, 60, swell=.22)
    P["trommel"].play([(c+i*4+o, .5, [p], False) for i in range(8) for o, p in ((0,43),(2.5,50),(3,50))], T, 52, lambda x: 1 if x % 4 < .1 else .55)
    P["laute"].play(noten("C3+G3+C4+E4:4 | F3+C4+F4+A4:2 G3+D4+G4:2 | C3+G3+C4:2", z), T, 62, roll=.06)
    P["bass"].play(noten("C2:4 F2:2 G2:2 C2:2", z), T, 52, swell=.25)
    P["blockfloete"].play(noten("E5:3 G5:1 | F5:1 A5:1 G5:2 | G5:2", z), T, 58, swell=.3)
    mix(P, T(end) + 4, hall(2.2, 1.0, .8, seed=12), "kauffahrt", wet=.85, lufs=-20, fade=3)

# ------------------------------------------------------------ Karte 3: Abendhafen (d-dorisch, ruhig)
def abendhafen():
    M1 = "A4:2 D5:1 | C5:2 A4:1 | G4:1 A4:1 C5:1 | A4:3 | F4:2 G4:1 | A4:1.5 G4:.5 F4:1 | E4:2 C4:1 | D4:3"
    M2 = "F5:2 E5:1 | D5:2 C5:1 | B4:1 C5:1 D5:1 | A4:3 | C5:2 A4:1 | G4:1 F4:1 E4:1 | F4:1 E4:1 C4:1 | D4:3"
    H1 = ["Dm","F","C","Am","F","Dm","C","D5"]; H2 = ["F","Dm","G","Am","F","C","F C","D5"]
    a, b, c, z = 12, 36, 60, 84
    end = 93
    T = Time([(0,66),(12,72),(34,72),(36,66),(38,73),(58,72),(60,65),(62,73),(80,72),(84,62),(end,48)], end)
    bow = phrase(4, 3)
    P = dict(
        harfe=Part(46, 0.85, -0.28, 0.45, jitter=.012, seed=41),
        blockfloete=Part(74, 0.66, 0.18, 0.50, legato=.98, lowcut=180, highcut=6500, seed=42),
        fidel=Part(41, 0.70, -0.05, 0.48, legato=1.02, lowcut=150, highcut=5500, seed=43),
        cello=Part(42, 0.52, 0.12, 0.42, highcut=3000, seed=44),
        chor=Part(53, 0.42, 0.0, 0.85, lowcut=140, highcut=5000, seed=45))
    H = ["D5","Dm","C","D5"] + H1 + H2 + H2
    P["harfe"].play(zupfen(H, 0, 3, 43, [0,1,2,3,2,1]), T, 64, phrase(4,3,.82,1.05))
    P["harfe"].play(noten("D3+A3+D4+F4:3 | C3+G3+C4+E4:3 | D2+A2+D3+A3+D4:3", z), T, 58, roll=.13)
    P["blockfloete"].play(noten(M1, a) + noten(M2, b), T, 76, bow, swell=.25)
    P["fidel"].play(noten(M2, c), T, 78, bow, swell=.28)
    P["blockfloete"].play(noten("A4:3 | F4:3 | G4:3 | E4:3 | F4:3 | E4:3 | A4:1 G4:2 | A4:3", c), T, 48, swell=.35)
    P["cello"].play(liegen(H[4:], a, 3, 36), T, 56, swell=.3)
    P["chor"].play(liegen(H2, b, 3, 50, (0, 1)) + liegen(H2, c, 3, 50, (0, 1)), T, 54, swell=.35)
    P["chor"].play(noten("D4+A4:3 | C4+G4:3 | D4+A4:3", z), T, 50, swell=.35)
    mix(P, T(end) + 5, hall(3.0, 1.0, 1.0, seed=14), "abendhafen", wet=.95, lufs=-21, fade=3.5)

# ------------------------------------------------------------ Winter: Eis auf der See (a-äolisch, karg)
def winter():
    M1 = "A4:1 E5:2 | D5:1 C5:2 | B4:1 C5:1 D5:1 | E5:3 | F5:1 E5:2 | D5:1 C5:1 B4:1 | A4:1 B4:1 G4:1 | A4:3"
    M2 = "E5:3 | ^D5:2 C5:1 | B4:2 G4:1 | A4:3 | C5:2 D5:1 | E5:2 D5:1 | C5:1 B4:1 G4:1 | A4:3"
    H1 = ["Am","Am","G","Am","F","G","G","Am"]; H2 = ["Am","F","G","Am","F","C","C G","Am"]
    a, b, z = 6, 30, 54
    end = 72
    T = Time([(0,58),(6,64),(28,64),(30,58),(32,65),(52,64),(54,57),(56,63),(66,60),(69,50),(end,40)], end)
    P = dict(
        hackbrett=Part(15, 0.75, -0.25, 0.55, jitter=.012, highcut=7500, seed=51),
        harfe=Part(46, 0.45, 0.35, 0.50, seed=52),
        fidel=Part(40, 0.26, 0.20, 0.70, lowcut=300, highcut=5000, seed=53),
        blockfloete=Part(74, 0.62, 0.08, 0.60, legato=.98, lowcut=200, highcut=6000, seed=54),
        chor=Part(53, 0.40, 0.0, 0.90, lowcut=130, highcut=4000, seed=55),
        cello=Part(43, 0.42, 0.05, 0.45, highcut=1500, seed=56))
    P["hackbrett"].play(noten("A3+E4:3 | A3+E4:3", 0) + noten(M1, a), T, 64, phrase(4,3), roll=.09)
    P["hackbrett"].play(noten("A3:1 E4:1 A4:1 | F3:1 C4:1 A4:1 | G3:1 D4:1 G4:1 | A3:1 E4:1 A4:1 | F3:1 C4:1 F4:1 | C4:1 G4:1 E4:1 | C4:1 G3:2 | A3:1 E4:1 A4:1", b), T, 48)
    P["hackbrett"].play(noten("A4:1 E5:2 | D5:1 C5:2 | B4:1 C5:1 G4:1 | A4:3 | r:3 | A3+E4+A4:3", z), T, 58, roll=.10)
    P["blockfloete"].play(noten(M2, b), T, 76, phrase(4,3), swell=.28)
    P["fidel"].play(noten("E5:12 | r:3 E5:9 | r:18", a) + noten("E5:6 r:3 E5:6", z), T, 50, swell=.5)
    P["chor"].play(liegen(H2, b, 3, 45, (0, 1)) + noten("A3+E4:6 | G3+D4:3 | A3+E4:9", z), T, 50, swell=.4)
    P["cello"].play(liegen(H1, a, 3, 28) + liegen(H2, b, 3, 28) + noten("A1:6 G1:3 A1:9", z), T, 48, swell=.4)
    P["harfe"].play(zupfen(H1 + H2, a, 3, 55, [None,None,None,2,None,3], ring=2), T, 46)
    mix(P, T(end) + 5, hall(3.4, 1.5, 1.2, seed=15), "winter", wet=1.05, lufs=-22, fade=4)

# ------------------------------------------------------------ Haus: am Kamin (g, Laute und Flöte)
def haus():
    M = """B4:2 C5:1 | D5:2 B4:1 | C5:1 B4:1 A4:1 | G4:3 | A4:2 B4:1 | ^C5:1.5 B4:.5 A4:1 | A4:1 G4:1 F#4:1 | G4:3 |
           D5:2 E5:1 | D5:1 C5:1 B4:1 | C5:2 D5:1 | C5:1 B4:1 A4:1 | ^B4:2 C5:1 | D5:1 B4:1 G4:1 | A4:1.5 B4:.5 F#4:1 | G4:3"""
    H = ["G","G","Am","Em","Am","Am","D","G","G","G","C","Am","G","G","D","G"]
    a, b, z = 6, 54, 102
    end = 108
    T = Time([(0,80),(6,88),(28,88),(30,80),(32,89),(52,87),(54,80),(56,90),(100,88),(102,78),(105,62),(end,50)], end)
    P = dict(
        laute=Part(24, 1.0, -0.10, 0.24, jitter=.013, highcut=7500, seed=61),
        begleitung=Part(24, 0.55, 0.15, 0.24, jitter=.013, highcut=5000, seed=62),
        blockfloete=Part(74, 0.62, 0.20, 0.32, legato=.96, lowcut=200, highcut=7500, seed=63),
        fidel=Part(41, 0.36, -0.30, 0.38, lowcut=150, highcut=4500, seed=64))
    P["laute"].play(noten("G3+D4+G4+B4:3 | D3+A3+D4+F#4:3", 0), T, 62, roll=.07)
    P["laute"].play(noten(M, a), T, 78, phrase(4,3))
    P["begleitung"].play(zupfen(H + H, a, 3, 43, [0,1,2,1,2,1]), T, 58, phrase(4,3,.85,1.03))
    P["blockfloete"].play(noten(M, b), T, 72, phrase(4,3), swell=.22)
    P["laute"].play(liegen(H, b, 3, 55, (0, 1, 2)), T, 50, roll=.05)
    P["fidel"].play(liegen(H[8:], b + 24, 3, 55), T, 48, swell=.35)
    P["laute"].play(noten("C3+G3+C4+E4:3 | G2+D3+G3+B3+G4:3", z), T, 60, roll=.09)
    mix(P, T(end) + 4, hall(1.3, .7, .5, seed=16), "haus", wet=.7, lufs=-21, fade=3)

# ------------------------------------------------------------ Kontobuch: Soll und Haben (d-dorisch, wie ein Uhrwerk)
def kontobuch():
    A1 = "A4:1 D5:1 C5:.5 B4:.5 A4:1 | G4:1 C5:1 B4:.5 A4:.5 G4:1 | F4:1 A4:1 G4:.5 F4:.5 E4:1 | D4:1 E4:1 A4:2"
    A2 = "A4:1 D5:1 E5:.5 D5:.5 C5:1 | B4:1 G4:1 A4:.5 B4:.5 C5:1 | A4:1 F4:1 G4:1 E4:1 | D4:4"
    B = "F5:1.5 E5:.5 D5:2 | E5:1.5 D5:.5 C5:2 | D5:1.5 C5:.5 B4:2 | A4:4"
    H1 = ["Dm","C","F","Dm Am"]; H2 = ["Dm","G","F C","D5"]; HB = ["Dm","C","G","Am"]
    H = ["D5","D5"] + H1 + H2 + HB + H2 + H1 + H2
    a = 8
    end = a + 24 * 4 + 4
    T = Time([(0,90),(8,94),(38,94),(40,88),(42,95),(70,94),(72,88),(74,95),(end-12,92),(end-5,76),(end,52)], end)
    P = dict(
        harfe=Part(46, 0.92, -0.18, 0.32, jitter=.009, seed=71),
        laute=Part(24, 0.46, 0.35, 0.22, legato=.5, jitter=.006, highcut=5000, seed=72),
        cello=Part(42, 0.38, 0.10, 0.35, highcut=2200, seed=73),
        blockfloete=Part(74, 0.42, 0.25, 0.42, lowcut=200, highcut=6000, seed=74))
    P["harfe"].play(noten(" | ".join([A1, A2, B, A2, A1, A2]), a), T, 70, phrase(4,4))
    P["harfe"].play(liegen(H[2:], a, 4, 38), T, 50)
    P["laute"].play(zupfen(H, 0, 4, 45, [0,2,1,2], ring=.5), T, 56, lambda x: 1 if x % 2 < .1 else .75)
    P["cello"].play(liegen(H[10:], a + 32, 4, 38), T, 48, swell=.35)
    P["blockfloete"].play(noten("A5:2 F5:2 | G5:2 E5:2 | G5:2 D5:2 | E5:4", a + 32) + noten("F5:4 | E5:4 | C5:4 | D5:2 C5:2 | F5:4 | D5:4 | F5:2 E5:2 | A4:4", a + 64), T, 54, swell=.3)
    P["harfe"].play(noten("D2+A2+D3+A3+D4:4", end - 4), T, 58, roll=.12)
    mix(P, T(end) + 4, hall(1.4, .8, .5, seed=17), "kontobuch", wet=.7, lufs=-22, fade=3)

# ------------------------------------------------------------ Wiegenlied (c)
def wiegenlied():
    A = "E5:2 D5:1 | C5:2 G4:1 | A4:1 C5:1 A4:1 | G4:3 | A4:2 G4:1 | C5:2 E5:1 | D5:1 C5:1 B4:1 | C5:3"
    B = "^G5:2 E5:1 | F5:2 D5:1 | E5:2 C5:1 | D5:3 | A4:2 G4:1 | C5:2 E5:1 | D5:1 C5:1 B4:1 | C5:3"
    HA = ["C","C","F","C","Am","C","G","C"]; HB = ["C","Dm","C","G","Am","C","G","C"]
    H = ["C","C"] + HA + HB + HA
    a, b, c, z = 6, 30, 54, 78
    end = 84
    T = Time([(0,72),(6,78),(28,78),(30,70),(32,79),(52,77),(54,70),(56,78),(76,74),(80,60),(end,46)], end)
    P = dict(
        harfe=Part(46, 0.85, -0.20, 0.42, jitter=.011, seed=81),
        blockfloete=Part(74, 0.66, 0.14, 0.45, legato=.98, lowcut=200, highcut=6500, seed=82),
        fidel=Part(41, 0.60, -0.10, 0.45, legato=1.02, lowcut=150, highcut=5000, seed=83),
        cello=Part(42, 0.40, 0.10, 0.40, highcut=2500, seed=84))
    P["harfe"].play(zupfen(H, 0, 3, 48, [0,1,2,3,2,1]), T, 60, phrase(4,3,.85,1.04))
    P["blockfloete"].play(noten(A, a) + noten(B, b), T, 72, phrase(4,3), swell=.25)
    P["fidel"].play(noten(A, c, -12), T, 74, phrase(4,3), swell=.28)
    P["cello"].play(liegen(H[2:], a, 3, 36), T, 48, swell=.35)
    P["blockfloete"].play(noten("G5:3 | E5:3 | F5:3 | E5:3 | C5:3 | E5:3 | G5:2 F5:1 | E5:3", c), T, 46, swell=.35)
    P["harfe"].play(noten("C3+G3+C4+E4:3 | C2+G2+C3+G3+E4+C5:3", z), T, 56, roll=.12)
    mix(P, T(end) + 4, hall(1.9, .9, .7, seed=18), "wiegenlied", wet=.8, lufs=-20, fade=3)

# ------------------------------------------------------------ Trauer: Totenmesse (d-äolisch, Chor und Orgel)
def trauer():
    M = """A4:2 G4:1 A4:1 | Bb4:2 A4:2 | G4:1 F4:1 G4:1 E4:1 | D4:4 | F4:2 G4:1 A4:1 | C5:2 Bb4:1 A4:1 | G4:1 A4:1 F4:1 E4:1 | D4:4 |
           D5:2 C5:1 Bb4:1 | A4:2 F4:1 G4:1 | F4:1 E4:1 C4:1 E4:1 | D4:4"""
    H = ["Dm","Gm Dm","C","Dm","F","F","C","D5","Bb","F","C","D5"]
    a = 4
    end = a + 48 + 4
    T = Time([(0,58),(4,58),(18,58),(20,52),(22,59),(34,57),(36,50),(38,58),(48,54),(52,42),(end,36)], end)
    P = dict(
        chor=Part(52, 0.85, -0.08, 0.72, lowcut=140, highcut=6000, seed=91),
        tenor=Part(53, 0.50, 0.15, 0.80, lowcut=110, highcut=4000, seed=92),
        orgel=Part(19, 0.42, 0.0, 0.65, lowcut=45, highcut=2600, seed=93),
        cello=Part(42, 0.55, 0.20, 0.50, highcut=2800, seed=94),
        glocke=Part(14, 0.22, -0.35, 0.90, highcut=2500, seed=95))
    P["orgel"].play(noten("D2+A2+D3:4", 0) + liegen(H, a, 4, 38, (0, 1, 2)) + noten("D2+A2+D3:4", a + 48), T, 58)
    P["tenor"].play(liegen(H[4:], a + 16, 4, 48, (0, 1)), T, 56, swell=.3)
    P["chor"].play(noten(M, a), T, 74, phrase(4,4,.82,1.06), swell=.25)
    P["cello"].play(liegen(H, a, 4, 36), T, 56, swell=.3)
    P["cello"].play(noten("D2:4", a + 48), T, 48, swell=.4)
    P["glocke"].play([(t, 6, [62], False) for t in (0, a + 16, a + 32, a + 48)], T, 48)
    mix(P, T(end) + 6, hall(4.0, 1.4, 1.4, seed=19), "trauer", wet=1.1, lufs=-19, fade=4)

# ------------------------------------------------------------ Gefahr: Sturm, Seeräuber, Feuer
def gefahr():
    BLECH = "D4:4 | A4:3 Ab4:1 | G4:2 F4:1 Eb4:1 | D4:4 | D4:2 F4:2 | Bb4:3 A4:1 | G4:2 Eb4:2 | D4:4"
    WOGE = "A4:.5 Bb4:.5 A4:.5 G4:.5 F4:1 A4:1 | D5:1.5 C5:.5 Bb4:1 A4:1 | G4:.5 A4:.5 Bb4:.5 A4:.5 G4:1 Eb4:1 | F4:1 E4:1 D4:2"
    a, b, c, z = 16, 48, 80, 112
    end = 118
    T = Time([(0,108),(16,112),(48,114),(80,117),(110,118),(113,96),(end,70)], end)
    P = dict(
        celli=Part(42, 0.95, 0.12, 0.26, legato=.62, lowcut=50, highcut=4000, jitter=.007, seed=101),
        baesse=Part(43, 0.75, -0.12, 0.26, legato=.62, lowcut=38, highcut=1800, jitter=.007, seed=102),
        blech=Part(57, 0.72, -0.25, 0.45, lowcut=90, highcut=4500, seed=103),
        hoerner=Part(60, 0.50, 0.30, 0.55, lowcut=120, highcut=3500, seed=104),
        geigen=Part(40, 0.74, -0.05, 0.38, legato=.95, lowcut=180, highcut=7000, seed=105),
        beben=Part(44, 0.40, 0.25, 0.55, lowcut=200, highcut=5000, seed=106),
        trommel=Part(116, 0.72, 0.0, 0.38, jitter=.005, highcut=3000, seed=107),
        pauke=Part(47, 0.50, 0.18, 0.45, highcut=2500, seed=108))
    ost = []
    for bar in range(z // 4):
        es = bar % 4 == 2
        f = [39,39,39,39,46,39,38,39] if es else [38,38,39,38,45,38,39,38]
        ost += [(bar*4 + k*.5, .5, [p], False) for k, p in enumerate(f)]
    puls = lambda x: 1.08 if x % 2 < .1 else .84
    anlauf = lambda x: puls(x) * (0.62 + 0.38 * min(1, x / 16))
    P["celli"].play(ost, T, 86, anlauf)
    P["baesse"].play([(t, d, [p - 12], o) for t, d, (p,), o in ost if t >= 8], T, 80, puls)
    P["beben"].play(noten("A4:8 | Bb4:4 A4:4", 0) + noten("D5:8 Eb5:4 D5:4 D5:4 D5:4 Eb5:4 D5:4", c), T, 62, swell=.55)
    P["blech"].play(noten(BLECH, a, -12) + noten(BLECH, c, -12), T, 84, phrase(4,4), swell=.2)
    P["hoerner"].play(noten(BLECH, a) + noten(BLECH, c), T, 78, phrase(4,4), swell=.2)
    P["geigen"].play(noten(WOGE, b) + noten(WOGE, b + 16, 12) + noten(WOGE, c) + noten(WOGE, c + 16), T, 82, phrase(4,4,.86,1.08))
    P["trommel"].play([(bar*4 + o, .5, [p], False) for bar in range(2, z // 4) for o, p in ((0,38),(1.5,45),(2,40),(3.5,45),(3.75,47))], T, 88, lambda x: {0:1.1,1.5:.7,2:.92,3.5:.62,3.75:.7}[round((x % 4) * 4) / 4])
    P["pauke"].play([(t + k*.125, .2, [38], False) for t in (a - 2, b - 2, c - 2) for k in range(16)], T, 70, lambda x: .5 + .6 * ((x % 2) / 2))
    P["pauke"].play([(t, 2, [38], False) for t in (a, b, c)], T, 98)
    for n, x, v in (("celli", "D2+D3:6", 92), ("baesse", "D1:6", 88), ("blech", "D3:6", 88), ("hoerner", "A3:6", 80), ("pauke", "D2:6", 104), ("trommel", "D2:2", 110)):
        P[n].play(noten(x, z), T, v)
    mix(P, T(end) + 3.5, hall(2.0, 1.0, .9, seed=20), "gefahr", wet=.75, lufs=-18, fade=2.5)

# ------------------------------------------------------------ Triumph: das Thema in Dur, mit Bläsern und Glocken
def triumph():
    M = THEMA.replace("F", "F#")
    H = ["D","D","Am","C Am","D","Am","Am C","D","D","C","G","C Am","D","Am","D C","D"]
    a, b, z = 12, 60, 84
    end = 90
    T = Time([(0,112),(12,110),(34,110),(36,104),(38,111),(58,110),(60,102),(62,108),(78,104),(82,86),(z,80),(end,60)], end)
    bow = phrase(4, 3, .88, 1.06)
    P = dict(
        trompete=Part(56, 0.74, -0.18, 0.45, legato=.94, lowcut=200, highcut=8000, seed=111),
        hoerner=Part(60, 0.62, 0.28, 0.50, lowcut=100, highcut=4500, seed=112),
        posaunen=Part(57, 0.58, 0.10, 0.42, lowcut=70, highcut=4000, seed=113),
        streicher=Part(48, 0.60, -0.05, 0.45, lowcut=60, highcut=8000, seed=114),
        chor=Part(52, 0.62, 0.0, 0.70, lowcut=140, highcut=7000, seed=115),
        pauke=Part(47, 0.52, 0.0, 0.40, jitter=.005, highcut=3000, seed=116),
        glocke=Part(14, 0.26, 0.40, 0.75, highcut=5000, seed=117))
    P["trompete"].play(noten("D4:1 A4:1 D5:1 | A4:1.5 A4:.5 A4:1 | D5:.5 D5:.5 E5:1 F#5:1 | A5:3", 0), T, 86)
    P["hoerner"].play(noten("D4:3 | E4:3 | D4:3 | A3+E4:3", 0), T, 74)
    P["trompete"].play(noten(M, a), T, 82, bow, swell=.12)
    P["hoerner"].play(noten(M, a, -12) + noten(" | ".join(M.split("|")[8:]), b, -12), T, 78, bow, swell=.15)
    P["posaunen"].play(noten("D3:3 | A2:3 | D3:3 | A2:3", 0) + liegen(H, a, 3, 38, (0, 1)) + liegen(H[8:], b, 3, 38, (0, 1)), T, 72, swell=.15)
    P["streicher"].play(liegen(H, a, 3, 50, (0, 1, 2, 3)) + liegen(H[8:], b, 3, 50, (0, 1, 2, 3)), T, 64, swell=.2)
    P["chor"].play(liegen(H[8:], a + 24, 3, 55, (0, 1)), T, 58, swell=.2)
    P["chor"].play(noten(" | ".join(M.split("|")[8:]), b), T, 82, bow, swell=.18)
    P["trompete"].play(noten("A5:3 | G5:3 | D5:3 | E5:3 | F#5:3 | E5:3 | F#5:1 G5:2 | F#5:3", b), T, 72, swell=.2)
    P["pauke"].play([(t, 1, [45 if ch in ("Am", "C") else 38], False) for t, d, ch in teile(H, a, 3)] + [(t, 1, [45 if ch in ("Am", "C") else 38], False) for t, d, ch in teile(H[8:], b, 3)], T, 78)
    P["pauke"].play([(t - 1 + k * .125, .2, [38], False) for t in (a, a + 24, b, z) for k in range(8)], T, 72, lambda x: .6 + .5 * (x % 1))
    P["glocke"].play([(t, 5, [p], False) for t, p in ((a, 62), (a+12, 69), (a+24, 62), (a+36, 69), (b, 62), (b+6, 69), (b+12, 66), (b+18, 69), (z, 62), (z+1, 69), (z+2, 74))], T, 60)
    for n, x, v in (("trompete", "F#5+A5:6", 82), ("hoerner", "D4+A4:6", 78), ("posaunen", "D3+A3:6", 80), ("streicher", "D3+A3+D4+F#4+A4:6", 76), ("chor", "D4+A4+D5:6", 74), ("pauke", "D2:4", 100)):
        P[n].play(noten(x, z), T, v)
    mix(P, T(end) + 4.5, hall(2.8, 1.2, 1.1, seed=21), "triumph", wet=.85, lufs=-18, fade=3)

# ------------------------------------------------------------ kurze Klänge für die Bedienung
def klaenge():
    T = lambda b: b
    raum = hall(.7, .4, .3, seed=30)
    def kurz(name, parts, length, lufs):
        mix(parts, length, raum, name, wet=.4, lufs=lufs, fade=.25, kbit=64)
    muenze = Part(9, 1, 0, .2, jitter=0, highcut=9000); muenze.play([(.02, .1, [100], False), (.09, .2, [105], False), (.15, .15, [98], False)], T, 60)
    kurz("k-muenze", dict(m=muenze), .9, -26)
    glocke = Part(14, 1, 0, .4, jitter=0, highcut=5000); glocke.play([(.02, 1.2, [76], False), (.42, 1.8, [76], False)], T, 70)
    kurz("k-glocke", dict(g=glocke), 2.6, -24)
    klopf = Part(116, 1, 0, .2, jitter=0, highcut=1800); klopf.play([(.02, .1, [40], False), (.16, .1, [36], False)], T, 80)
    kurz("k-fehler", dict(k=klopf), .8, -24)
    zupf = Part(24, 1, 0, .3, jitter=0, highcut=4500); zupf.play([(.02, .5, [62], False), (.07, .5, [69], False)], T, 50)
    kurz("k-zupf", dict(z=zupf), .9, -30)

STUECKE = dict(ausfahrt=ausfahrt, kauffahrt=kauffahrt, abendhafen=abendhafen, winter=winter, haus=haus, kontobuch=kontobuch,
               hinterzimmer=hinterzimmer, tanz=tanz, wiegenlied=wiegenlied, trauer=trauer, gefahr=gefahr, triumph=triumph, klaenge=klaenge)

if __name__ == "__main__":
    for name in sys.argv[1:] or STUECKE:
        STUECKE[name]()
