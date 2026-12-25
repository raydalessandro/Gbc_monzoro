# scene/dall_alto_suono.py — musica e suoni della discesa su Monzoro. Uso: python3 dall_alto_suono.py uscita.wav
# Un'orchestra da kolossal per un paese minuscolo; sotto, l'unico motorino in giro. All'arrivo la musica si chiude, restano i grilli,
# un cane lontano, e lo scatto dell'interruttore. I tempi sono quelli di TEMPI (discesa.ts) e di MOTORINO (dall_alto.ts).
import sys, wave
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

R = 48000; D = 15.0; n = int(R * D); t = np.arange(n) / R; g = np.random.default_rng(8)
ACCORDO, TAGLIO, BUIO = 10.5, 12.1, 13.4
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
filtro = lambda x, f, tipo='low', o=2: sosfilt(butter(o, f, tipo, fs=R, output='sos'), x)

def tieni(a, b, su, giu):
    """Un inviluppo: sale in `su` secondi da a, scende in `giu` dopo b."""
    x = np.clip((t - a) / su, 0, 1) * np.clip(1 - (t - b) / giu, 0, 1)
    return x * x * (3 - 2 * x)

def voce(m, env, parti, scuro, quante=1, stona=0.0, vib=0.0):
    """Una sezione: `quante` esecutori appena stonati, armoniche che si spengono salendo e s'accendono col volume."""
    out = np.zeros((2, n)); f0 = nota(m); attivi = env > 0
    if not attivi.any(): return out
    s = slice(np.argmax(attivi), n - np.argmax(attivi[::-1])); tt = t[s]; e = env[s]
    for q in range(quante):
        f = f0 * 2 ** (stona * g.normal() / 1200)
        fase = 2 * np.pi * f * tt + vib * f0 / 100 * np.sin(2 * np.pi * (5.1 + .5 * g.random()) * tt + 6 * g.random()) / 5
        x = np.zeros(len(tt))
        for k in range(1, parti + 1):
            if k * f > 9000: break
            x += np.sin(k * fase + 6.28 * g.random()) / k * np.exp(-k * f / scuro) ** (1.7 - .9 * e)
        pan = .5 + (.33 * (2 * q / (quante - 1) - 1) if quante > 1 else 0)
        out[0, s] += x * e * np.sqrt(1 - pan); out[1, s] += x * e * np.sqrt(pan)
    return out / np.sqrt(quante)

# l'armonia: re minore, si bemolle, fa, do, sol minore, la, e alla fine re maggiore
giro = [(.3, 2.6, [38, 45, 50, 57, 62, 65]), (2.6, 4.5, [34, 46, 53, 58, 62, 65]), (4.5, 6.1, [41, 48, 53, 60, 65, 69]), (6.1, 7.6, [36, 48, 55, 60, 64, 72]),
        (7.6, 9.1, [43, 50, 55, 62, 67, 70]), (9.1, ACCORDO, [45, 52, 57, 61, 69, 73]), (ACCORDO, TAGLIO, [38, 45, 50, 57, 62, 66, 69, 74])]
archi = np.zeros((2, n)); coro = np.zeros((2, n)); ottoni = np.zeros((2, n))
for i, (a, b, A) in enumerate(giro):
    forza = [.32, .45, .55, .66, .78, .92, 1.0][i]
    su, giu = (1.6, .5) if i == 0 else (.28, .35)
    if i == 6: su, giu = .05, .12
    for m in A: archi += voce(m, forza * tieni(a - su * .4, b, su, giu), 18, 2600, 5, 7, .35) * (1.15 if m < 48 else .62)
    if i >= 2:
        for m in A[-3:]: coro += voce(m, .8 * forza * tieni(a - .1, b, .45, giu), 10, 1300, 6, 11, .5) * .55
    if i >= 5:
        for m in A[1:5]: ottoni += voce(m, forza * tieni(a, b, .07, giu), 16, 3000, 2, 4, .1) * .5
# il coro ha la bocca aperta: due formanti di «a»
coro = np.stack([filtro(c, [600, 950], 'band') * 1.3 + filtro(c, [1000, 1500], 'band') * .8 for c in coro])
# il tema ai corni: cinque note che salgono, come se arrivasse un impero
for a, b, m, f in [(1.5, 2.55, 50, .5), (2.6, 3.5, 57, .62), (3.5, 4.45, 58, .62), (4.5, 5.4, 65, .75), (5.4, 6.05, 64, .7), (6.1, 7.55, 67, .85), (7.6, 8.4, 70, .9), (8.4, 9.05, 69, .85), (9.1, 9.8, 73, .95), (9.8, 10.45, 76, 1), (ACCORDO, TAGLIO, 74, 1), (ACCORDO, TAGLIO, 62, 1)]:
    ottoni += voce(m, f * tieni(a, b, .09, .14), 14, 1900, 4, 5, .18) * 1.15

def colpo(s, f, v, d):
    x = np.zeros(n); i = int(s * R); m = min(n - i, int(3 * d * R)); q = np.arange(m) / R
    x[i:i + m] = v * (np.sin(2 * np.pi * (f * q + 5 * (1 - np.exp(-q / .03)) * .6)) * np.exp(-q / d) + .5 * np.sin(2 * np.pi * f * 1.5 * q) * np.exp(-q / (d * .6)) + .35 * g.standard_normal(m) * np.exp(-q / .008))
    return x
timpani = colpo(2.6, nota(34), .5, .5) + colpo(4.5, nota(41), .6, .5) + colpo(7.6, nota(43), .75, .5) + colpo(ACCORDO, nota(38), 1.5, .5) + colpo(ACCORDO, nota(26), 1.1, .5)
for k in range(24): s = 9.1 + 1.38 * (k / 24); timpani += colpo(s, nota(33), .1 + .5 * (k / 24) ** 1.6, .16)
timpani += colpo(11.3, nota(38), .6, .2) + colpo(11.7, nota(38), .9, .2)
# i piatti si aprono verso l'accordo
rumore = filtro(g.standard_normal(n), 4500, 'high')
piatti = rumore * (.13 * np.clip((t - 8.9) / 1.6, 0, 1) ** 2.5 * (t < ACCORDO) + .3 * np.exp(-np.clip(t - ACCORDO, 0, None) / .55) * (t >= ACCORDO) * (t < TAGLIO + .02))

orch = .055 * archi + .10 * coro + .062 * ottoni + .12 * timpani + .5 * piatti * np.array([[1.], [.9]])
# una sala grande
q = np.arange(int(2.6 * R)) / R
sala = np.stack([filtro(g.standard_normal(len(q)), 5200) * np.exp(-q / .42) * np.minimum(1, q / .015) for _ in range(2)]); sala /= np.sqrt((sala ** 2).sum(1, keepdims=True))
orch = orch * .8 + .55 * np.stack([fftconvolve(orch[c], sala[c])[:n] for c in range(2)])
orch *= np.interp(t, [0, 12.1, 13.1, 13.3], [1, 1, .35, 0])

# il motorino: un due tempi asmatico. Rallenta alla svolta, dà gas, passa davanti alla panchina (8,2 s) e se ne va, il tono che cala
dist = np.hypot(14 * (t - 8.2), 10)
giri = 100 + 6 * np.sin(2 * np.pi * .31 * t) - 26 * np.exp(-((t - 5.5) / .45) ** 2) + 10 * np.clip((t - 5.9) / 1.2, 0, 1)
giri = giri / (1 + 14 * 14 * (t - 8.2) / dist / 343)
fase = np.cumsum(giri) / R
moto = sum(np.sin(2 * np.pi * k * fase + k * k) / k ** .75 for k in range(1, 22))
moto = filtro(moto * (1 + .25 * np.sin(np.pi * fase)) + .5 * g.standard_normal(n) * (np.sin(2 * np.pi * fase) > .6), [380, 2600], 'band')
moto *= .085 * (10 / dist) ** .75 * np.interp(t, [3.4, 5, 11, 12.4], [0, 1, 1, 0])
pan = np.interp(t, [3.4, 7, 8.2, 9.2, 12], [.62, .72, .5, .15, .1])

# la sera, quando l'orchestra tace
sera = .7 * np.interp(t, [0, 5, 10, 12.2, 13], [0, .12, .35, .8, 1])
grilli = np.zeros((2, n))
for f, per, fa, v, p in [(4300, .92, .1, .022, .25), (4720, 1.27, .5, .015, .8), (3950, 1.71, .9, .010, .55)]:
    q = (t + fa) % per; imp = np.where(q < .33, np.clip(np.sin(2 * np.pi * q * 27), 0, 1) ** 1.5, 0) * np.minimum(1, q / .05)
    s = v * imp * np.sin(2 * np.pi * f * t); grilli[0] += s * (1 - p); grilli[1] += s * p
aria = filtro(g.standard_normal(n), 260); aria *= .011 / aria.std()
ronzio = .014 * (np.sin(2 * np.pi * 100 * t) + .6 * np.sin(2 * np.pi * 200 * t) + .3 * np.sin(2 * np.pi * 300 * t)) * np.clip((t - 9) / 3, 0, 1)
# un cane, due cortili più in là
cane = np.zeros(n)
for s, v in [(12.62, .8), (12.86, 1.)]:
    i = int(s * R); m = int(.15 * R); q = np.arange(m) / R; f = 430 + 260 * np.sin(np.pi * np.clip(q / .15, 0, 1))
    cane[i:i + m] += v * np.sin(np.pi * q / .15) ** .7 * (sum(np.sin(2 * np.pi * k * np.cumsum(f) / R) / k for k in range(1, 8)) + .5 * g.standard_normal(m))
cane = filtro(cane, [350, 1500], 'band'); cane = .035 * (.4 * cane + 1.4 * fftconvolve(cane, sala[0])[:n])
tac = np.zeros(n)
for s, v in [(BUIO - .012, .09), (BUIO, .18)]:
    i = int(s * R); m = int(.09 * R); q = np.arange(m) / R
    tac[i:i + m] += v * np.exp(-q / .010) * (.6 * g.standard_normal(m) + np.sin(2 * np.pi * 1250 * q) * .5 + np.sin(2 * np.pi * 210 * q))
fuori = np.stack([(aria + ronzio) * sera + cane * .75 + tac * .8 + moto * np.sqrt(1 - pan) * 1.4, (np.roll(aria, 900) + ronzio) * sera + cane * .5 + tac + moto * np.sqrt(pan) * 1.4]) + grilli * sera

orch = .72 * np.tanh(2.6 * orch / np.abs(orch).max())
out = np.tanh(1.05 * (orch + 1.5 * fuori)) * np.minimum(1, np.minimum(t / .3, (D - t) / .4))
if __name__ == '__main__':
    for nome, x in [('orchestra', orch), ('motorino', 1.5 * np.stack([moto, moto])), ('sera', 1.5 * fuori), ('tutto', out)]:
        print(f'{nome:10}', ' '.join(f'{20 * np.log10(np.sqrt((x[:, i * R:(i + 1) * R] ** 2).mean()) + 1e-6):4.0f}' for i in range(15)), 'picco %.2f' % np.abs(x).max())
    w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(out.T, -1, 1) * 32767).astype('<i2').tobytes())
