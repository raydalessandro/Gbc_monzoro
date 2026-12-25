// luoghi/ciclabile.ts — la ciclabile che attraversa Monzoro e va verso Cusago, di sera. Puro.
//
// È una strada, non un fondale: chi cammina va verso −x (da destra a sinistra per chi guarda dalla strada). Alla sua destra il cordolo, il
// marciapiede, il muretto col cancello e la siepe; alla sua sinistra il parcheggio vuoto e la via, da dove guarda la camera.
// Si ripete ogni GIRO metri e ai due capi ce n'è abbastanza da non vedere mai la fine: fra x = 60 e x = −60 si gira dove si vuole. Per una
// scena più lunga, a uno stacco si ricomincia GIRO metri più indietro: il posto è identico.
// Viene da una fotografia. Inventati: i lampioni, il cartello CUSAGO, il palazzo e la cascina in fondo, che cosa c'è oltre il muretto.

import { clamp, dado, lerp } from "../motore/numeri";
import { type Colore, type Maglia, mescola } from "../motore/solido/maglia";
import { chioma, ciuffo } from "../motore/solido/natura";
import type { Lume, Ora, Ripresa } from "../motore/solido/quadro";
import { type M3, giroY, unita } from "../motore/solido/vet";
import { BERLINA, FAMILIARE, FURGONE, UTILITARIA, auto } from "./auto";
import { LAMPADA, type Tinta, biciDipinta, cartelli, cusago, foglia, lampione, palo, panettone, ringhiera, spoglio } from "./ciclabile_pezzi";
import type { Luogo } from "./luogo";
import { NERO } from "./panchina";

/** Ogni quanti metri il mondo si ripete, e fin dove è costruito. */
export const GIRO = 120;
const FINE = 116;
/** La sezione della strada (z): la pista rossa, il cordolo, il marciapiede, il muretto; dall'altra parte il parcheggio e la via. */
export const SEZIONE = { pista: [-1.25, 1.25], cordolo: [-1.42, -1.25], marciapiede: [-3.45, -1.42], muretto: [-3.75, -3.45], sosta: [1.25, 3.4], via: [3.4, 10] } as const;
const ALTO = 0.12;
/** I lampioni: uno ogni quindici metri, dietro la pista. */
const [FRA, PRIMO, LZ] = [15, 7.5, -3.1];
const LAMPIONI = Array.from({ length: 16 }, (_, i) => PRIMO + FRA * (i - 8));
/** Lo slargo di mattoni: dove comincia e dove finisce. */
const SLARGO = [-27, -14] as const;

/** Quanta luce arriva in un punto: un tondo sotto ogni lampione, e fra uno e l'altro la penombra. */
function arriva(x: number, z: number): number {
  const fra = Math.abs(((((x - PRIMO) % FRA) + FRA * 1.5) % FRA) - FRA / 2);
  const d = Math.hypot(fra, (z + 0.4) * 1.08);
  return 0.17 + 0.83 * clamp(1 - (d - 1.7) / 6.8) ** 1.35;
}
const tinta = (x: number, z: number, buio: Colore = NERO): Tinta => (c) => mescola(buio, c, arriva(x, z));
const RUMORE = (x: number, z: number) => Math.sin(x * 1.7 + 2.3 * Math.sin(z * 1.1)) * Math.sin(z * 2.3 + 1.3 * Math.sin(x * 0.7 + 1));

/** Ogni cosa del giro sta in un punto fra 0 e GIRO: qui si mette dovunque ricapiti. Il caso è lo stesso ogni volta. */
function ripeti(x0: number, fai: (x: number) => void): void { for (const k of [-2, -1, 0, 1]) { const x = x0 + k * GIRO; if (x > -FINE && x < FINE) fai(x); } }
/** Una striscia di suolo lungo tutta la strada, divisa in quadretti da mezzo metro perché prenda la luce dei lampioni. */
function striscia(m: Maglia, z0: number, z1: number, y: number, con: "liscio" | "terra" | "erba" | "pietra", col: (x: number, z: number) => Colore, nz: number, id = 0, passo = 0.5): void {
  const pezzo = 29;
  for (let a = -FINE; a < FINE; a += pezzo) m.foglio(Math.round(pezzo / passo), nz, (u, v) => [a + u * pezzo, y, lerp(z1, z0, v)], { con, id, col: (u, v) => { const [x, z] = [a + u * pezzo, lerp(z1, z0, v)]; return mescola(NERO, col(x, z), arriva(x, z)); } });
}
const nelloSlargo = (x: number, piu = 0): boolean => { const q = ((x % GIRO) + GIRO) % GIRO; return q > GIRO + SLARGO[0] - piu && q < GIRO + SLARGO[1] + piu; };

const ROSSA: Colore = [0.43, 0.15, 0.15];
const GRIGIO: Colore = [0.33, 0.33, 0.35];
const CORDOLO: Colore = [0.5, 0.49, 0.47];
const VERNICE: Colore = [0.76, 0.75, 0.7];
const OCRA: Colore = [0.56, 0.4, 0.26];
const VERSO: M3 = [[0, 0, -1], [-1, 0, 0], [0, 1, 0]];
const CONTRO: M3 = [[0, 0, 1], [1, 0, 0], [0, 1, 0]];

function suolo(m: Maglia): void {
  // la pista: rosso scuro, più consumata in mezzo dove passano tutti
  striscia(m, -1.25, 1.25, 0, "terra", (x, z) => mescola(mescola(ROSSA, [0.33, 0.16, 0.16], 0.35 + 0.35 * RUMORE(x, z)), [0.46, 0.24, 0.23], 0.55 * clamp(1 - Math.abs(z) / 0.8)), 10);
  striscia(m, -3.45, -1.42, ALTO, "terra", (x, z) => mescola(GRIGIO, [0.25, 0.25, 0.27], 0.5 + 0.5 * RUMORE(x * 0.6, z)), 6);
  striscia(m, 1.25, 3.4, 0, "terra", (x, z) => mescola(GRIGIO, [0.27, 0.27, 0.29], 0.5 + 0.5 * RUMORE(x * 0.8, z)), 6);
  striscia(m, 3.4, 10, 0, "liscio", (x, z) => mescola([0.36, 0.33, 0.34], [0.28, 0.27, 0.3], 0.5 + 0.5 * RUMORE(x * 0.5, z * 0.6)), 10);
  striscia(m, 10.2, 60, 0.1, "liscio", () => [0.13, 0.17, 0.1], 10, 0, 2.9);
  striscia(m, -60, -3.75, 0.35, "liscio", () => [0.12, 0.15, 0.1], 10, 0, 2.9);
  // il cordolo, a blocchi da un metro; allo slargo si interrompe
  const r = dado(7);
  for (let x0 = 0.5; x0 < GIRO; x0++) {
    const [w, sporco] = [0.985, 0.35 * r()];
    if (!nelloSlargo(x0)) ripeti(x0, (x) => m.scatola([x, -0.02, -1.335], [w, ALTO + 0.022, 0.17], { con: "pietra", id: 0, col: tinta(x, -1.3)(mescola(CORDOLO, [0.33, 0.31, 0.29], sporco)) }, 2));
    ripeti(x0, (x) => m.scatola([x, -0.02, 10.1], [w, 0.14, 0.2], { con: "liscio", id: 0, col: tinta(x, 10)(CORDOLO) }));
  }
  // la riga bianca fra la pista e il parcheggio, mangiata a pezzi
  for (let x0 = 0.5; x0 < GIRO; x0++) { const v = 0.55 + 0.45 * r(); if (!nelloSlargo(x0)) ripeti(x0, (x) => m.foglio(2, 1, (u, w) => [x - 0.5 + u, 0.004, lerp(1.47, 1.33, w)], { con: "liscio", id: 0, col: (u) => tinta(x - 0.5 + u, 1.4)(mescola([0.36, 0.32, 0.32], VERNICE, v)) })); }
  // i posti del parcheggio e la mezzeria della via
  for (let x0 = 3; x0 < GIRO; x0 += 5) if (!nelloSlargo(x0, 1)) ripeti(x0, (x) => m.foglio(1, 6, (u, v) => [x + u * 0.1, 0.004, lerp(3.3, 1.5, v)], { con: "liscio", id: 0, col: (_u, v) => tinta(x, lerp(3.3, 1.5, v))(mescola(GRIGIO, VERNICE, 0.75)) }));
  for (let x0 = 2; x0 < GIRO; x0 += 6) if (!nelloSlargo(x0, 2)) ripeti(x0, (x) => m.foglio(4, 1, (u, v) => [x + u * 3, 0.004, lerp(6.78, 6.65, v)], { con: "liscio", id: 0, col: (u) => tinta(x + u * 3, 6.7)(VERNICE) }));
  // le bici dipinte: una per chi va e, a testa in giù, una per chi torna
  for (const x0 of [6, 30, 54, 78, 99]) ripeti(x0, (x) => {
    const c = tinta(x, 0)([0.8, 0.79, 0.75]);
    m.dove([x, 0.006, 0], VERSO, () => biciDipinta(m, 0, c, 0.062));
    m.dove([x - 2.6, 0.006, 0.02], CONTRO, () => biciDipinta(m, 0, c, 0.062));
  });
}

/** Lo slargo: i mattoni rossi uno per uno, le strisce che attraversano la via, i panettoni ai bordi. */
function slargo(m: Maglia): void {
  const r = dado(31);
  const [L, W] = [0.25, 0.125];
  const [a, b] = SLARGO;
  const file = Math.round((3.4 + 3.45) / W);
  // tre colori di mattone, e qualcuno rifatto dopo che non c'entra niente
  const mattoni = Array.from({ length: Math.round((b - a) / L) * file }, () => ({ c: mescola([0.5, 0.22, 0.14], r() < 0.5 ? [0.36, 0.15, 0.11] : [0.6, 0.32, 0.2], r()), su: r() }));
  ripeti(GIRO + a, (x0) => {
    m.foglio(26, 14, (u, v) => [x0 + u * (b - a), 0.003, lerp(3.4, -3.45, v)], { con: "terra", id: 0, col: (u, v) => tinta(x0 + u * (b - a), lerp(3.4, -3.45, v))([0.17, 0.12, 0.1]) });
    mattoni.forEach(({ c, su }, i) => {
      const f = i % file;
      const x = x0 + Math.floor(i / file) * L + (f % 2 ? L / 2 : 0);
      const z = -3.45 + f * W;
      const y = 0.007 + 0.003 * su;
      if (x + L <= x0 + (b - a) + 0.13) m.quadro([x + 0.006, y, z + W - 0.005], [x + L - 0.006, y, z + W - 0.005], [x + L - 0.006, y, z + 0.005], [x + 0.006, y, z + 0.005], { con: "terra", id: 0, col: tinta(x, z)(c) });
    });
    // le strisce
    for (let i = 0; i < 8; i++) m.foglio(8, 1, (u, v) => [x0 + 3 + u * 5, 0.005, lerp(0.42, 0, v) + 3.75 + i * 0.8], { con: "liscio", id: 0, col: (u) => tinta(x0 + 3 + u * 5, 3.9 + i * 0.8)(mescola(VERNICE, [0.4, 0.38, 0.38], 0.2 + 0.2 * Math.sin(u * 20 + i * 3))) });
    const giallo = (x: number, z: number, seme: number, y = 0) => m.dove([x0 + x, y, z], giroY(seme), () => panettone(m, tinta(x0 + x, z), seme));
    for (const [i, x] of [0.5, 2.3, 8.7, 10.6, 12.5].entries()) giallo(x, 3.05, i + 1);
    giallo(12.7, -1.9, 7);
    giallo(12.75, -2.9, 8);
    giallo(0.3, -2.4, 9);
    // il tombino
    m.scatola([x0 + 5, 0, -0.9], [0.62, 0.014, 0.42], { con: "liscio", id: 0, col: tinta(x0 + 5, -0.9)([0.2, 0.2, 0.21]) });
  });
  // i cartelli li vede chi va verso Cusago
  ripeti(GIRO + b + 0.7, (x) => {
    m.dove([x, 0, 1.95], giroY(Math.PI / 2), () => cartelli(m, (c) => mescola(c, tinta(x, 1.95)(c), 0.45)));
    // l'aiuola di terra smossa attorno al palo
    for (const [cx, cz, w, d] of [[0.15, 1.62, 3, 0.14], [0.15, 3.2, 3, 0.14], [-1.3, 2.41, 0.14, 1.5], [1.6, 2.41, 0.14, 1.5]]) m.scatola([x + cx, 0, cz], [w, 0.13, d], { con: "pietra", id: 0, col: tinta(x, cz)(CORDOLO) }, 2);
    m.foglio(24, 12, (u, v) => [x - 1.25 + u * 2.8, 0.05 + 0.07 * (0.5 + 0.5 * Math.sin(u * 17 + 3 * Math.sin(v * 9))) * Math.sin(Math.PI * u) * Math.sin(Math.PI * v), lerp(3.13, 1.69, v)], { con: "terra", id: 0, col: (u, v) => tinta(x, 2.4)(mescola([0.24, 0.17, 0.12], [0.36, 0.27, 0.19], 0.5 + 0.5 * Math.sin(u * 31 + v * 13))) });
  });
  ripeti(GIRO + a - 1.4, (x) => m.dove([x, ALTO, -2.15], giroY(Math.PI / 2 - 0.12), () => cusago(m, (c) => mescola(c, tinta(x, -2)(c), 0.45))));
}

/** Il muretto d'intonaco stanco, il cancello di ferro sopra, e quello che c'è dietro. */
function recinto(m: Maglia): void {
  const [Z0, H] = [-3.6, 0.62];
  for (let a = -FINE; a < FINE; a += 29) {
    const faccia = (y0: number, y1: number, z0: number, z1: number, nz: number, scuro: number) => m.foglio(58, nz, (u, v) => [a + u * 29, lerp(y0, y1, v), lerp(z0, z1, v)], { con: "intonaco", id: 160, col: (u, v) => {
      const x = a + u * 29;
      const y = lerp(y0, y1, v);
      // dove l'intonaco è caduto si vede il grigio; in basso l'umido
      const via = clamp((Math.sin(x * 0.9 + 1.7 * Math.sin(x * 0.37)) * Math.sin(y * 7 + x * 1.9) - 0.35) * 2.2);
      return tinta(x, -3.3)(mescola(mescola(mescola(OCRA, [0.44, 0.33, 0.24], 0.5 + 0.5 * Math.sin(x * 2.1)), [0.42, 0.39, 0.35], via * 0.8), [0.17, 0.14, 0.12], clamp(0.75 - (y - 0.1) * 3.4) * 0.7 + scuro));
    } });
    faccia(0, H, -3.45, -3.45, 5, 0);
    faccia(H, H + 0.001, -3.42, -3.78, 1, 0.12);
  }
  const ferro = (x: number): Colore => mescola([0.035, 0.035, 0.05], [0.1, 0.075, 0.07], arriva(x, -3.3));
  for (let x0 = 1; x0 < GIRO; x0 += 2) ripeti(x0, (x) => {
    m.scatola([x, H, Z0], [0.05, 1.12, 0.05], { con: "liscio", id: 161, col: ferro(x) });
    for (const y of [H + 0.09, H + 0.98]) m.scatola([x + 1, y, Z0], [1.96, 0.035, 0.03], { con: "liscio", id: 161, col: ferro(x + 1) }, 2);
    for (let i = 1; i < 14; i++) m.tubo([[x + (i * 2) / 14, H + 0.1, Z0, 0.0095], [x + (i * 2) / 14, H + 1.06, Z0, 0.0095]], { con: "liscio", id: 0, col: ferro(x + 1) }, { giro: 4, capi: false });
  });
  // la siepe che sborda: folta per un tratto, poi un buco dove si vede il prato
  const r = dado(19);
  for (let x0 = 0.6; x0 < GIRO; x0 += 1.15) {
    const [g, su, s, z] = [0.75 + 0.35 * r(), r(), Math.floor(r() * 1e6), r()];
    if ((x0 > 34 && x0 < 47) || (x0 > 66 && x0 < 72) || (x0 > 88 && x0 < 96)) continue;
    ripeti(x0, (x) => chioma(m, [x, 1.05 + 0.3 * su, -4.35 - 0.3 * z], [g, 0.85 + 0.35 * su, 0.55], mescola([0.05, 0.07, 0.07], [0.13, 0.21, 0.11], arriva(x, -3.4)), dado(s), { foglie: 90, grande: 0.13, sotto: 1 }));
  }
}

function alberi(m: Maglia): void {
  for (const [x0, z, alto, seme] of [[11, -5.6, 8.5, 3], [27, -7, 10, 5], [38, -5.4, 7.5, 9], [43.5, -8.5, 9, 13], [57, -6.2, 9.5, 21], [70, -5.6, 8, 34], [84, -7.5, 10.5, 8], [91.5, -5.5, 7.5, 17], [107, -6.4, 9, 26]])
    ripeti(x0, (x) => m.dove([x, 0.3, z], giroY(seme), () => spoglio(m, alto, seme, tinta(x, z * 0.8))));
  // dall'altra parte della via, più lontani
  for (const [x0, z, alto, seme] of [[4, 12.5, 7, 41], [19, 13, 8, 42], [35, 12.2, 7, 43], [50, 13.4, 8.5, 44], [66, 12.6, 7, 45], [82, 13, 8, 46], [112, 12.4, 7.5, 47]])
    ripeti(x0, (x) => m.dove([x, 0.1, z], giroY(seme), () => spoglio(m, alto, seme, tinta(x, 7), 4)));
  for (const x0 of [22, 62, 109]) ripeti(x0, (x) => m.dove([x, 0.35, -4.15], giroY(0), () => palo(m, 8.6, tinta(x, -3.4))));
  const r = dado(5);
  // l'erba ai piedi del muretto e nelle crepe del cordolo
  for (let i = 0; i < 260; i++) { const [x0, dove, h, s] = [r() * GIRO, r(), 0.05 + 0.1 * r(), Math.floor(r() * 1e6)]; if (!nelloSlargo(x0, 0.5)) ripeti(x0, (x) => ciuffo(m, [x, dove < 0.7 ? ALTO : 0, dove < 0.7 ? -3.4 : -1.22], h * (dove < 0.7 ? 1.3 : 0.7), tinta(x, -2.5)([0.27, 0.3, 0.15]), dado(s), 4)); }
}

/** Le foglie secche: contro il cordolo e il muretto, dove le porta il vento; in mezzo alla pista poche. */
function foglie(m: Maglia): void {
  const r = dado(77);
  for (let i = 0; i < 2300; i++) {
    const [x0, q, d, yaw, l, c, k] = [r() * GIRO, r(), r(), r() * 6.28, 0.05 + 0.055 * r(), r(), r()];
    // a mucchi: dove il caso ne ha messe tante ne arrivano altre
    if (0.5 + 0.5 * Math.sin(x0 * 0.41 + 2 * Math.sin(x0 * 0.13)) < k * 0.85) continue;
    const [z, y] = q < 0.42 ? [-1.23 + 0.62 * d ** 2.4, 0.004] : q < 0.7 ? [-3.42 + 0.7 * d ** 2, ALTO + 0.004] : q < 0.8 ? [-1.45 - 1.6 * d, ALTO + 0.004] : q < 0.93 ? [-0.6 + 1.9 * d, 0.004] : [1.3 + 2 * d, 0.004];
    const col = mescola([0.5, 0.3, 0.12], c < 0.5 ? [0.3, 0.17, 0.09] : [0.62, 0.45, 0.17], r());
    ripeti(x0, (x) => foglia(m, [x, nelloSlargo(x) ? 0.012 : y, z], yaw, l, tinta(x, z)(col), 0.1 + 0.25 * k));
  }
}

/** Quello che sta lontano: un palazzo basso con due finestre accese oltre il prato, la cascina lunga dall'altra parte, le auto. */
function lontano(m: Maglia, acceso: boolean): void {
  const viva: Colore = [0.8, 0.58, 0.3];
  const spenta: Colore = [0.12, 0.14, 0.21];
  ripeti(41, (x) => {
    m.scatola([x, 0, -31], [34, 7.6, 8], { con: "liscio", id: 182, col: [0.1, 0.115, 0.165] }, 4);
    for (const s of [-1, 1]) m.scatola([x + s * 17.6, 0, -30.6], [3.4, 8, 8.4], { con: "liscio", id: 183, col: [0.15, 0.09, 0.08] }, 2);
    for (let i = 0; i < 15; i++) for (let j = 0; j < 2; j++) m.scatola([x - 15.4 + i * 2.2, 1.5 + j * 3.3, -26.98], [1.6, 1.5, 0.04], { con: "luce", id: 184, col: (i === 3 && j) || (i === 4 && j) || (i === 11 && !j) ? viva : spenta });
  });
  ripeti(96, (x) => {
    m.scatola([x, 0, -38], [16, 11, 9], { con: "liscio", id: 182, col: [0.085, 0.09, 0.14] }, 4);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) m.scatola([x - 6.3 + i * 2.5, 1.7 + j * 3, -33.48], [1, 1.4, 0.04], { con: "luce", id: 184, col: [[1, 2], [4, 0], [4, 1]].some(([a, b]) => a === i && b === j) ? viva : [0.1, 0.115, 0.18] });
  });
  // la cascina: lunga, bassa, il tetto di coppi
  ripeti(58, (x) => {
    m.scatola([x, 0, 34], [44, 5.6, 9], { con: "liscio", id: 185, col: [0.15, 0.115, 0.11] }, 4);
    for (const s of [1, -1]) m.quadro([x - s * 23, 5.4, 34 - s * 5.4], [x + s * 23, 5.4, 34 - s * 5.4], [x + s * 23, 8.2, 34], [x - s * 23, 8.2, 34], { con: "liscio", id: 186, col: [0.12, 0.07, 0.07] }, 6);
    for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) m.scatola([x - 19.8 + i * 3.3, 0.9 + j * 2.5, 29.48], [0.95, 1.25, 0.04], { con: "luce", id: 187, col: (i === 2 && !j) || (i === 9 && j) ? viva : [0.08, 0.08, 0.12] });
  });
  // le auto dei residenti, lungo il cordolo di là
  for (const [x0, A, giro] of [[14, UTILITARIA, 1], [47, BERLINA, -1], [52.5, FURGONE, -1], [86, FAMILIARE, 1]] as const)
    ripeti(x0, (x) => m.dove([x, 0, 8.95], giroY((giro * Math.PI) / 2), () => auto(m, { ...A, col: mescola([0.05, 0.055, 0.08], A.col, 0.45) })));
  if (acceso) return;
}

export function ciclabile(m: Maglia, acceso: boolean): void {
  suolo(m);
  slargo(m);
  recinto(m);
  for (const x of LAMPIONI) m.dove([x, nelloSlargo(x) ? 0 : ALTO, LZ], giroY(0), () => lampione(m, acceso, tinta(x, LZ)));
  for (const x0 of [2.2, 24, 48, 72, 95]) ripeti(x0, (x) => m.dove([x, 0, -1.72], giroY(0), () => ringhiera(m, 1.9, ALTO, tinta(x, -1.7))));
  alberi(m);
  foglie(m);
  lontano(m, acceso);
}

/** La luce di chiave è quella della panchina, solo un po' più bassa: il resto lo mettono i lampioni, uno per volta, passandoci sotto. */
export const SERA_CICLABILE: Ora = {
  sole: unita([-0.3, 0.72, 0.72]),
  luce: [0.98, 0.79, 0.52],
  ombra: [0.27, 0.29, 0.44],
  terra: [0.24, 0.2, 0.24],
  cielo: { alto: [0.03, 0.042, 0.1], basso: [0.13, 0.115, 0.18], nuvole: [0.12, 0.11, 0.17], quante: 0.35 },
  aria: { colore: [0.075, 0.08, 0.145], metri: 62 },
  alone: 0,
};
const BUIO: Ora = { ...SERA_CICLABILE, luce: [0.1, 0.14, 0.27], ombra: [0.13, 0.16, 0.29], terra: [0.09, 0.1, 0.18] };

/** I quattro lampioni più vicini a chi si segue. Quello che esce si spegne piano prima di uscire: non si vede il cambio. */
function vicini(qui: number): { x: number; quanto: number }[] {
  const i = Math.floor((qui - PRIMO) / FRA);
  return [-1, 0, 1, 2].map((k) => { const x = PRIMO + (i + k) * FRA; return { x, quanto: clamp(1 - (Math.abs(x - qui) / (FRA * 2)) ** 2) }; });
}

export const CICLABILE: Luogo = {
  disegna: ciclabile,
  acceso: SERA_CICLABILE,
  spento: BUIO,
  ombre: { attorno: [0, 0.9, 0], raggio: 3 },
  lumi: (_t, acceso, qui) => (acceso ? vicini(qui?.[0] ?? 0).map(({ x, quanto }): Lume => ({ dove: [x, LAMPADA.alta - 0.5, LZ + LAMPADA.sporge + 0.6], colore: [0.95 * quanto, 0.72 * quanto, 0.4 * quanto], raggio: 8.5 })) : []),
  /** il verso della luce segue il lampione più vicino: passandoci sotto le ombre girano, da dietro a davanti */
  ora: (qui, acceso) => {
    const L = vicini(qui[0]);
    const w = L.reduce((s, l) => s + l.quanto ** 3, 0);
    const x = L.reduce((s, l) => s + (l.x - qui[0]) * l.quanto ** 3, 0) / w;
    return { ...(acceso ? SERA_CICLABILE : BUIO), sole: unita([clamp(x / 14, -0.42, 0.42), 0.74, 0.72]) };
  },
  posti: {
    // lungo la pista, da Monzoro verso Cusago
    inizio: { x: 60, z: 0, yaw: -Math.PI / 2 },
    alberi: { x: 38, z: 0, yaw: -Math.PI / 2 },
    lampione: { x: 7.5, z: 0, yaw: -Math.PI / 2 },
    cartelli: { x: -12, z: 0, yaw: -Math.PI / 2 },
    slargo: { x: -20, z: 0, yaw: -Math.PI / 2 },
    cusago: { x: -60, z: 0, yaw: -Math.PI / 2 },
    // fuori dalla pista: chi aspetta, chi guarda passare
    muretto: { x: 5, z: -3.1, yaw: 0 },
    parcheggio: { x: 4, z: 2.4, yaw: Math.PI },
  },
};

/** Le riprese, nello spazio del gruppo (x la loro sinistra, cioè la strada; z avanti, verso Cusago): si passano a `segue`. */
export const RIPRESE = {
  /** di fianco dalla strada, tutti interi: il muretto e i lampioni gli scorrono dietro */
  fianco: { da: [6.6, 1.35, 0.1], a: [0, 0.98, 0.1], apre: 0.215 },
  /** davanti a loro, di tre quarti, andando indietro: dietro si vede la strada già fatta */
  davanti: { da: [2.1, 1.42, 6.4], a: [0.1, 0.98, 0], apre: 0.22 },
  /** a mezza figura, di fianco: per chi parla */
  mezzo: { da: [4.4, 1.52, 1.0], a: [0, 1.385, -0.05], apre: 0.134 },
  /** bassa, sui piedi e sulle ruote */
  piedi: { da: [3.3, 0.34, 1.1], a: [0, 0.36, 0], apre: 0.2 },
  /** all'altezza del gallo, di fianco: di chi sta in piedi si vedono le gambe */
  basso: { da: [4.4, 0.62, 0.75], a: [0, 0.72, 0.6], apre: 0.2 },
  /** il gallo in faccia, dal basso: dietro di lui la strada vuota */
  muso: { da: [0.75, 0.42, 1.75], a: [0, 0.47, 0], apre: 0.165 },
  /** da dietro, ferma, bassa: uno resta e gli altri se ne vanno */
  restaSolo: { da: [0.75, 0.62, -2.7], a: [-0.1, 0.85, 3], apre: 0.23 },
  /** di spalle: se ne vanno verso Cusago */
  dietro: { da: [1.2, 1.5, -6.2], a: [0, 1.0, 1.5], apre: 0.24 },
} as const satisfies Record<string, Ripresa>;
