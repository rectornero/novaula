"""Musica (BGM), ambienti (BGS), voci a tasti ed effetti di Netmasters 1, sintetizzati da zero.
Nessun campione esterno. Uso: python3 strumenti/suoni.py  (scrive in audio/, serve ffmpeg per gli .ogg)."""
import numpy as np, wave, subprocess, os, sys

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "audio")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(4)

def nota(n):  # numero MIDI -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)

def t(d):
    return np.arange(int(SR * d)) / SR

def inv(x, a=0.005, r=0.08, d=None):
    n = len(x); e = np.ones(n)
    na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    nr = min(n, int(r * SR)); e[n - nr:] *= np.linspace(1, 0, nr)
    if d: e *= np.exp(-np.arange(n) / (d * SR))
    return x * e

def lp(x, a):  # passa-basso a un polo
    y = np.zeros_like(x); s = 0.0
    for i in range(len(x)):
        s += a * (x[i] - s); y[i] = s
    return y

def lp_fast(x, cutoff):
    # passa-basso con FFT (veloce sulle tracce lunghe)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))

def saw(f, d):
    ph = (t(d) * f) % 1.0
    return 2 * ph - 1

def sq(f, d, duty=0.5):
    return np.where((t(d) * f) % 1.0 < duty, 1.0, -1.0)

def tri(f, d):
    return 2 * np.abs(2 * ((t(d) * f) % 1.0) - 1) - 1

def mix_in(buf, x, pos):
    p = int(pos * SR); end = min(len(buf), p + len(x))
    if p < len(buf):
        buf[p:end] += x[: end - p]
    if p + len(x) > len(buf):  # avvolge: il loop resta continuo
        rest = x[len(buf) - p:]
        buf[: len(rest)] += rest

def salva_wav(nome, x, gain=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * gain
    st = np.stack([x, x], axis=1) if x.ndim == 1 else x
    data = (st * 32767).astype(np.int16)
    p = os.path.join(OUT, nome + ".wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
    return p

def salva_ogg(nome, x, gain=0.85):
    p = salva_wav(nome, x, gain)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", p, "-c:a", "libvorbis", "-q:a", "4", p[:-4] + ".ogg"], check=True)
    os.remove(p)

def kick(): x = np.sin(2 * np.pi * np.cumsum(np.linspace(120, 45, int(.25 * SR))) / SR); return inv(x, .001, .05, .09)
def hat(): return inv(np.diff(rng.standard_normal(int(.05 * SR)), prepend=0), .001, .02, .012) * .5
def snare(): return inv(rng.standard_normal(int(.18 * SR)) * .6 + np.sin(2 * np.pi * 190 * t(.18)) * .4, .001, .05, .05)

# ---------------- BGM: la piazza di notte (lo-fi, calda, curiosa) ----------------
def piazza():
    bpm = 84; beat = 60 / bpm; bars = 8; L = bars * 4 * beat
    buf = np.zeros(int(L * SR))
    chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]]  # Am7 Fmaj7 Cmaj7 G6
    for b in range(bars):
        ch = chords[(b // 2) % 4]; t0 = b * 4 * beat
        if b % 2 == 0:
            pad = sum(saw(nota(n), 8 * beat) * .5 + saw(nota(n) * 1.003, 8 * beat) * .5 for n in ch)
            mix_in(buf, inv(lp_fast(pad, 900), 0.6, 0.6) * .10, t0)
            mix_in(buf, inv(tri(nota(ch[0] - 12), 8 * beat), .02, .3) * .35, t0)
        arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12, ch[2] + 24]
        for i, n in enumerate(arp):
            mix_in(buf, inv(sq(nota(n), .3, .25), .002, .05, .09) * .06, t0 + i * beat / 2)
        for k in range(4):
            if k in (0, 2): mix_in(buf, kick() * .5, t0 + k * beat)
            mix_in(buf, hat() * .25, t0 + k * beat + beat / 2)
            if k in (1, 3): mix_in(buf, snare() * .12, t0 + k * beat)
    # melodia leggera nelle ultime quattro battute
    mel = [(76, 0, 1), (74, 1, .5), (72, 1.5, 1.5), (71, 3, 1), (72, 4, .5), (74, 4.5, .5), (76, 5, 2), (79, 7, 1),
           (77, 8, 1), (76, 9, .5), (74, 9.5, 1.5), (72, 11, 1), (71, 12, 2), (72, 14, 2)]
    for n, s, d in mel:
        x = tri(nota(n), d * beat) * .6 + np.sin(2 * np.pi * nota(n) * 2 * t(d * beat)) * .1
        mix_in(buf, inv(x, .01, .12) * .10, 16 * beat + s * beat)
    salva_ogg("bgm_piazza", buf)

# ---------------- BGM: il Confronto (teso, veloce) ----------------
def confronto():
    bpm = 132; beat = 60 / bpm; bars = 8; L = bars * 4 * beat
    buf = np.zeros(int(L * SR))
    roots = [50, 46, 48, 45]  # Dm Bb C A
    for b in range(bars):
        r = roots[b % 4]; t0 = b * 4 * beat
        for i in range(16):
            n = r - 12 + (12 if i % 4 == 2 else 0)
            mix_in(buf, inv(lp_fast(saw(nota(n), beat / 4), 1400), .002, .02, .08) * .25, t0 + i * beat / 4)
        chord = [r + 12, r + 15 if r in (50, 45) else r + 16, r + 19]
        if r == 45: chord = [57, 61, 64]
        for i in range(8):
            n = chord[i % 3] + (12 if i >= 4 else 0)
            mix_in(buf, inv(sq(nota(n), .2, .5), .002, .03, .06) * .05, t0 + i * beat / 2)
        for k in range(4):
            mix_in(buf, kick() * .6, t0 + k * beat)
            if k in (1, 3): mix_in(buf, snare() * .25, t0 + k * beat)
            mix_in(buf, hat() * .3, t0 + k * beat + beat / 2)
    salva_ogg("bgm_confronto", buf)

# ---------------- BGM: il tema (titolo e finale) ----------------
def tema():
    bpm = 96; beat = 60 / bpm; L = 16 * beat
    buf = np.zeros(int(L * SR))
    seq = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]]
    for b in range(4):
        pad = sum(saw(nota(n), 4 * beat) + saw(nota(n) * 1.004, 4 * beat) for n in seq[b])
        mix_in(buf, inv(lp_fast(pad, 1200), .4, .4) * .08, b * 4 * beat)
        for i in range(8):
            n = seq[b][i % 3] + 12 + (12 if i % 4 == 3 else 0)
            mix_in(buf, inv(sq(nota(n), .4, .125), .002, .1, .2) * .05, b * 4 * beat + i * beat / 2)
    salva_ogg("bgm_tema", buf)

# ---------------- BGS: il porto di notte ----------------
def porto():
    L = 24.0; n = int(L * SR)
    noise = np.cumsum(rng.standard_normal(n)); noise -= lp_fast(noise, 2)  # rumore marrone senza deriva
    onde = lp_fast(noise, 500)
    tt = np.arange(n) / SR
    lfo = 0.55 + 0.45 * np.sin(2 * np.pi * tt / 8.0) * np.sin(2 * np.pi * tt / 12.0 + 1)
    x = onde / np.max(np.abs(onde)) * lfo * .6
    x += np.sin(2 * np.pi * 50 * tt) * .015 + np.sin(2 * np.pi * 100 * tt) * .008  # ronzio dei cavi
    fade = int(2 * SR); x[:fade] = x[:fade] * np.linspace(0, 1, fade) + x[-fade:] * np.linspace(1, 0, fade); x = x[:-fade]
    salva_ogg("bgs_porto", x, .6)

# ---------------- Voci a tasti ----------------
VOCI = {"leo": (523, "sq"), "giada": (659, "tri"), "samir": (330, "tri"), "bea": (784, "sin"), "ottavio": (220, "saw"),
        "ombra": (147, "crush"), "radio": (440, "radio"), "narratore": (0, "click"), "sindaca": (392, "sin")}

def voce(nome, f, kind):
    for v in range(3):
        d = .045
        click = inv(np.diff(rng.standard_normal(int(.006 * SR)), prepend=0), .0005, .003) * .5
        ff = f * [1, 1.06, .95][v]
        if kind == "click" or f == 0:
            body = np.zeros(int(d * SR))
        elif kind == "sq": body = sq(ff, d, .3) * .35
        elif kind == "tri": body = tri(ff, d) * .6
        elif kind == "sin": body = np.sin(2 * np.pi * ff * t(d)) * .6
        elif kind == "saw": body = lp_fast(saw(ff, d), 1200) * .5
        elif kind == "crush": body = np.round(saw(ff, d) * 3) / 3 * .4 + sq(ff * 1.5, d) * .15
        else: body = np.sin(2 * np.pi * ff * t(d)) * .4 * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 60 * t(d))))
        x = np.zeros(int(d * SR)); x[:len(click)] += click; x += inv(body, .002, .02, .02)
        salva_wav("voce_%s_%d" % (nome, v + 1), x, .7)

# ---------------- Effetti ----------------
def effetti():
    g = sum(inv(np.sin(2 * np.pi * nota(n) * t(.5)), .005, .3, .25) for n in (72, 76, 79))
    g2 = np.zeros(int(.7 * SR)); g2[:len(g)] += g; g2[int(.08 * SR):int(.08 * SR) + len(g)] += g * .5
    salva_wav("sfx_giusto", g2, .6)
    salva_wav("sfx_sbagliato", inv(sq(110, .25, .5) * .5 + sq(116, .25, .5) * .5, .002, .08), .45)
    salva_wav("sfx_lampione", inv(np.sin(2 * np.pi * 880 * t(.35)) + rng.standard_normal(int(.35 * SR)) * .1, .001, .2, .12), .5)
    salva_wav("sfx_colpo", inv(saw(nota(45), .3) + rng.standard_normal(int(.3 * SR)) * .4, .001, .1, .08), .6)
    salva_wav("sfx_tasto", inv(np.diff(rng.standard_normal(int(.02 * SR)), prepend=0), .0005, .01, .004), .4)

if __name__ == "__main__":
    for k, (f, kind) in VOCI.items(): voce(k, f, kind)
    effetti(); porto(); tema(); piazza(); confronto()
    print("ok", sorted(os.listdir(OUT)))
