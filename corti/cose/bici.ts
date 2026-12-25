// cose/bici.ts — la bici elettrica di illpolli: nera, gomme larghe, manubrio alto, sella lunga e cuscino sul portapacchi. Senza marche. Puro.
//
// Lo zero è a terra fra le due ruote, z è davanti, x la sinistra di chi guida.

import { clamp, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, type Modo, mescola } from "../motore/solido/maglia";
import { type V3, dopo, gira, giroX, giroY, giroZ, lungoY, meno, piu, tra, trasposta, unita } from "../motore/solido/vet";

const [GOMMA, CERCHIO, RAGGI_, MOZZO, TELAIO, PARAFANGO, SELLA_, BATTERIA, MANOPOLE, FARO, VETRO, ARANCIO, ROSSO, CAVI, CAVALLETTO] = Array.from({ length: 15 }, (_, i) => 190 + i);

/** Le misure che servono a chi ci sale (metri). */
export const BICI = { /** quanto pende verso il piede a terra */ pende: 0.05, sella: 0.775, siede: -0.2, manopole: [0.315, 1.075, 0.125] as V3, pedale: [0.14, 0.2, -0.02] as V3 };
export interface StatoBici {
  /** giù il cavalletto: la bici pende dalla sua parte */
  cavalletto?: boolean;
  /** il manubrio girato (radianti, + a sinistra), quanto pende (+ a destra), quanto hanno girato le ruote */
  sterzo?: number;
  pende?: number;
  ruote?: number;
  /** quanto hanno girato i pedali (radianti): 0 il sinistro in alto e il destro in basso; crescendo, chi è in alto va avanti */
  pedivelle?: number;
}
/** Dove stanno i perni dei due pedali, [sinistro, destro], quando le pedivelle hanno girato di `a`. */
export const pedali = (a = PEDALI_FERMI): readonly [V3, V3] => [1, -1].map((s): V3 => [s * 0.142, PERNO[1] + s * Math.cos(a) * PEDIVELLA, PERNO[2] + s * Math.sin(a) * PEDIVELLA]) as unknown as [V3, V3];
const PERNO: V3 = [0, 0.33, -0.05];
const PEDIVELLA = 0.143;
/** Com'è quando è ferma: il destro giù, un filo avanti. */
const PEDALI_FERMI = -0.211;
/** Le misure che servono a chi la fa andare: quanto rotola la ruota (raggio), e dove poggiano dietro e davanti. */
export const PASSO_BICI = { raggio: 0.259, dietro: -0.55, davanti: 0.57 } as const;

/** Il manubrio gira attorno al canotto, che è inclinato: il perno, e l'asse. */
const STERZO: V3 = [0, 0.73, 0.3725];
const CANOTTO = lungoY(unita(meno([0, 0.83, 0.335], [0, 0.63, 0.41])), [0, 0, 1]);
/** Dove stanno le manopole [sinistra, destra] col manubrio girato di `sterzo`. */
export const manopole = (sterzo = 0): readonly [V3, V3] => [1, -1].map((s): V3 => piu(STERZO, gira(dopo(CANOTTO, dopo(giroY(sterzo), trasposta(CANOTTO))), meno([s * BICI.manopole[0], BICI.manopole[1], BICI.manopole[2]], STERZO)))) as unknown as [V3, V3];

const NERO: Colore = [0.105, 0.105, 0.12];
const OPACO: Colore = [0.15, 0.15, 0.165];
const GOMMOSO: Colore = [0.075, 0.075, 0.085];
const FERRO: Colore = [0.46, 0.47, 0.5];
const RUOTA = 0.262;
const [DAVANTI, DIETRO]: [V3, V3] = [[0, RUOTA, 0.57], [0, RUOTA, -0.55]];

function ruota(m: Maglia, giro: number, motore: boolean): void {
  // la gomma: larga, coi tasselli
  m.foglio(120, 18, (u, v) => {
    // i tasselli girano con la ruota
    const [a, b] = [u * TAU + giro, v * TAU];
    const fuori = Math.max(0, Math.cos(b));
    const tassello = 0.0055 * fuori ** 2 * (Math.sin(u * TAU * 60 + (Math.sin(b) > 0 ? 0 : Math.PI)) > 0 ? 1 : -0.4);
    const R = 0.212 + 0.047 * Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** 0.85 + tassello;
    return [Math.sin(b) * 0.05, Math.cos(a) * R, Math.sin(a) * R];
  }, { con: "liscio", id: GOMMA, col: (_u, v) => mescola(GOMMOSO, [0.2, 0.2, 0.21], 0.6 * clamp(Math.abs(Math.sin(v * TAU)) - 0.55)) }, { tondo: true, specchio: true, riposo: (u, v) => [Math.sin(v * TAU) * 0.05, Math.cos(u * TAU) * 0.25, Math.sin(u * TAU) * 0.25] });
  m.foglio(64, 8, (u, v) => { const [a, b] = [u * TAU, v * TAU]; const R = 0.166 + 0.011 * Math.cos(b); return [Math.sin(b) * 0.04, Math.cos(a) * R, Math.sin(a) * R]; }, { con: "liscio", id: CERCHIO, col: [0.2, 0.2, 0.22] }, { tondo: true, specchio: true });
  const g = motore ? 0.075 : 0.034;
  for (let i = 0; i < 24; i++) {
    const [a, s] = [giro + (i / 24) * TAU, i % 2 ? 1 : -1];
    const b = a + (i % 4 < 2 ? 0.35 : -0.35);
    m.tubo([[s * 0.03, Math.cos(b) * g, Math.sin(b) * g, 0.0021], [s * 0.012, Math.cos(a) * 0.162, Math.sin(a) * 0.162, 0.0021]], { con: "liscio", id: RAGGI_, col: [0.3, 0.3, 0.32] }, { giro: 5, capi: false });
  }
  m.dove([0, 0, 0], giroZ(Math.PI / 2), () => {
    m.tubo([[0, -0.045, 0, g], [0, 0.045, 0, g]], { con: "liscio", id: MOZZO, col: motore ? OPACO : [0.22, 0.22, 0.24] }, { giro: 28 });
    m.tubo([[0, -0.085, 0, 0.012], [0, 0.085, 0, 0.012]], { con: "liscio", id: MOZZO, col: FERRO }, { giro: 10 });
  });
  // il disco del freno, sul lato sinistro
  m.foglio(40, 2, (u, v) => { const a = u * TAU + giro; const R = lerp(0.082, 0.05, v); return [0.057, Math.cos(a) * R, Math.sin(a) * R]; }, { con: "liscio", id: CERCHIO, col: (u) => mescola(FERRO, [0.25, 0.25, 0.27], Math.sin(u * TAU * 16) > 0.2 ? 0.7 : 0) }, { tondo: true });
  // i catarifrangenti arancioni, fra i raggi
  for (const k of [0.6, 0.6 + Math.PI]) for (const s of [1, -1]) {
    const p = (q: number): number[] => { const a = giro + k + q; return [s * 0.026, Math.cos(a) * 0.128, Math.sin(a) * 0.128, 0.005, 0.0155]; };
    m.tubo([-0.32, -0.11, 0.11, 0.32].map(p), { con: "luce", id: ARANCIO, col: [1, 0.7, 0.16] }, { giro: 10, avanti: [0, Math.cos(giro + k), Math.sin(giro + k)] });
  }
}
/** Il parafango: un arco largo sopra la ruota, da `a0` ad `a1` (0 in cima, + avanti). */
function parafango(m: Maglia, o: V3, a0: number, a1: number): void {
  const f = (su: number) => (u: number, v: number): V3 => { const [x, a] = [lerp(-1, 1, u), lerp(a0, a1, v)]; const R = 0.292 - 0.02 * x * x + su; return piu(o, [x * 0.062, Math.cos(a) * R, Math.sin(a) * R]); };
  m.foglio(10, 30, f(0), { con: "liscio", id: PARAFANGO, col: OPACO });
  m.foglio(10, 30, f(-0.004), { con: "liscio", id: PARAFANGO, col: NERO }, { specchio: true });
}

export function bici(m: Maglia, { cavalletto = false, sterzo = 0, pende = cavalletto ? 0.12 : 0, ruote = 0.4, pedivelle }: StatoBici = {}): void {
  const tubo = (P: readonly (readonly number[])[], modo: Partial<Modo> = {}, giro = 12) => m.tubo(P, { con: "liscio", id: TELAIO, col: NERO, ...modo }, { giro, fitto: 4 });
  // pende a sinistra, dove c'è il cavalletto (o il piede)
  m.dove([0, 0, 0], giroZ(-pende), () => {
    m.dove(DIETRO, giroY(0), () => ruota(m, ruote, true));
    parafango(m, DIETRO, 0.5, -1.45);
    // il telaio: canotto, tubo sopra che diventa sella, tubo sotto fino ai pedali, forcellone
    tubo([[0, 0.83, 0.335, 0.03], [0, 0.63, 0.41, 0.031]]);
    tubo([[0, 0.775, 0.36, 0.024], [0, 0.71, 0.14, 0.024], [0, 0.69, -0.06, 0.022]]);
    tubo([[0, 0.665, 0.39, 0.026], [0, 0.47, 0.22, 0.028], [0, 0.34, 0.06, 0.028], [0, 0.32, -0.06, 0.028]]);
    for (const s of [1, -1]) {
      tubo([[s * 0.02, 0.69, -0.04, 0.014], [s * 0.066, 0.7, -0.18, 0.014], [s * 0.07, 0.715, -0.42, 0.014], [s * 0.066, 0.78, -0.76, 0.012]]);
      tubo([[s * 0.03, 0.33, -0.08, 0.017], [s * 0.082, 0.3, -0.24, 0.016], [s * 0.084, RUOTA, -0.55, 0.016]]);
      tubo([[s * 0.06, 0.7, -0.14, 0.015], [s * 0.083, 0.48, -0.36, 0.013], [s * 0.084, RUOTA, -0.55, 0.013]]);
      tubo([[s * 0.03, 0.34, -0.08, 0.015], [s * 0.05, 0.52, -0.09, 0.015], [s * 0.058, 0.69, -0.12, 0.015]]);
      // il portapacchi
      tubo([[s * 0.084, 0.3, -0.56, 0.007], [s * 0.074, 0.56, -0.62, 0.007], [s * 0.066, 0.77, -0.71, 0.007]]);
    }
    tubo([[-0.066, 0.78, -0.76, 0.012], [0, 0.785, -0.785, 0.012], [0.066, 0.78, -0.76, 0.012]]);
    // la batteria nel triangolo, e la borsa sul tubo
    const giu = unita([0, -0.2, -0.19]);
    m.dove([0, 0.575, 0.2], lungoY(giu, [0, 1, 0]), () => m.tubo([[0, -0.02, 0.0, 0.047, 0.05], [0, 0.0, 0.0, 0.052, 0.06], [0, 0.2, 0.0, 0.052, 0.06], [0, 0.22, 0, 0.047, 0.05]], { con: "liscio", id: BATTERIA, col: [0.13, 0.13, 0.15] }, { giro: 20, quadro: 0.5, fitto: 3 }));
    m.tubo([[0, 0.785, 0.29, 0.035, 0.022], [0, 0.785, 0.25, 0.046, 0.04], [0, 0.765, 0.08, 0.046, 0.042], [0, 0.755, 0.045, 0.036, 0.024]], { con: "stoffa", id: BATTERIA + 1 + 0, col: [0.17, 0.17, 0.19] }, { giro: 20, quadro: 0.55, avanti: [0, 1, 0] });
    // la sella lunga e il cuscino di chi si fa portare
    m.tubo([[0, 0.735, 0.03, 0.045, 0.02], [0, 0.745, -0.03, 0.075, 0.03], [0, 0.742, -0.2, 0.095, 0.034], [0, 0.752, -0.36, 0.092, 0.034], [0, 0.765, -0.41, 0.075, 0.024]], { con: "liscio", id: SELLA_, col: (u) => mescola([0.16, 0.155, 0.165], [0.09, 0.09, 0.1], Math.abs(Math.sin(u * TAU)) > 0.93 ? 1 : 0) }, { giro: 26, quadro: 0.65, avanti: [0, 1, 0] });
    m.tubo([[0, 0.79, -0.43, 0.08, 0.03], [0, 0.797, -0.47, 0.1, 0.046], [0, 0.832, -0.72, 0.1, 0.046], [0, 0.837, -0.765, 0.08, 0.03]], { con: "liscio", id: SELLA_ + 0, col: (u) => mescola([0.18, 0.175, 0.185], [0.09, 0.09, 0.1], Math.abs(Math.sin(u * TAU)) > 0.95 ? 1 : 0) }, { giro: 26, quadro: 0.5, avanti: [0, 1, 0] });
    // la staffa che regge la luce dietro, sotto il cuscino
    m.tubo([[0, 0.8, -0.735, 0.022, 0.006], [0, 0.765, -0.768, 0.022, 0.006], [0, 0.735, -0.782, 0.03, 0.008]], { con: "liscio", id: PARAFANGO, col: OPACO }, { giro: 10, quadro: 0.6, avanti: [0, 1, 0] });
    m.palla([0, 0.735, -0.79], [0.05, 0.02, 0.013], { con: "luce", id: ROSSO, col: [0.62, 0.06, 0.05] }, 16, 8);
    // i pedali: il destro è giù
    m.dove([0, 0.33, -0.05], giroZ(Math.PI / 2), () => m.tubo([[0, -0.05, 0, 0.045], [0, 0.05, 0, 0.045]], { con: "liscio", id: MOZZO, col: OPACO }, { giro: 20 }));
    for (const [i, s] of [1, -1].entries()) {
      const p: V3 = [s * 0.082, ...(pedali(pedivelle)[i].slice(1) as [number, number])];
      tubo([[s * 0.075, 0.33, -0.05, 0.011], [...p, 0.009]], { id: MOZZO, col: FERRO });
      m.scatola([s * 0.142, p[1] - 0.01, p[2]], [0.095, 0.02, 0.07], { con: "liscio", id: MANOPOLE, col: [0.12, 0.12, 0.13] });
    }
    tubo(cavalletto ? [[0.07, 0.29, -0.3, 0.011], [0.17, 0.12, -0.33, 0.01], [0.235, 0.036, -0.345, 0.012]] : [[0.085, 0.28, -0.3, 0.011], [0.1, 0.2, -0.44, 0.01], [0.1, 0.18, -0.52, 0.012]], { id: CAVALLETTO, col: [0.2, 0.2, 0.22] });

    // davanti: gira tutto attorno al canotto
    const asse = unita(meno([0, 0.83, 0.335], [0, 0.63, 0.41]));
    const B = lungoY(asse, [0, 0, 1]);
    const [ox, oy, oz] = [0, 0.73, 0.3725];
    const dentro = (p: V3): V3 => { const d = meno(p, [ox, oy, oz]); return [d[0] * B[0][0] + d[1] * B[0][1] + d[2] * B[0][2], d[0] * B[1][0] + d[1] * B[1][1] + d[2] * B[1][2], d[0] * B[2][0] + d[1] * B[2][1] + d[2] * B[2][2]]; };
    m.dove([ox, oy, oz], B, () => m.dove([0, 0, 0], giroY(sterzo), () => m.dove(dentro([0, 0, 0]), [[1, 0, 0], [0, B[1][1], B[2][1]], [0, B[1][2], B[2][2]]], () => {
      m.dove(DAVANTI, giroY(0), () => ruota(m, ruote + 0.7, false));
      parafango(m, DAVANTI, -1.5, 0.75);
      for (const s of [1, -1]) {
        // la forcella: grossa sotto, lucida in mezzo
        const [alto, basso]: [V3, V3] = [[s * 0.088, 0.86, 0.335], [s * 0.088, RUOTA - 0.01, 0.558]];
        const q = (u: number, r: number) => [...tra(alto, basso, u), r];
        tubo([q(0, 0.021), q(0.4, 0.021)]);
        tubo([q(0.38, 0.0165), q(0.58, 0.0165)], { id: CERCHIO, col: FERRO });
        tubo([q(0.56, 0.025), q(1, 0.023)]);
        // il manubrio alto, tirato indietro
        tubo([[s * 0.045, 0.86, 0.33, 0.013], [s * 0.055, 0.96, 0.295, 0.013], [s * 0.1, 1.06, 0.255, 0.013], [s * 0.2, 1.085, 0.21, 0.0125], [s * 0.36, 1.075, 0.115, 0.012]]);
        tubo([[s * 0.255, 1.081, 0.176, 0.019], [s * 0.37, 1.074, 0.11, 0.0195]], { id: MANOPOLE, col: [0.1, 0.1, 0.11] });
        tubo([[s * 0.235, 1.082, 0.2, 0.008], [s * 0.27, 1.075, 0.235, 0.007], [s * 0.37, 1.06, 0.175, 0.006]], { id: CAVI, col: [0.24, 0.24, 0.26] }, 8);
        tubo([[s * 0.225, 1.08, 0.21, 0.004], [s * 0.15, 1.03, 0.36, 0.004], [s * 0.05, 0.86, 0.42, 0.004], [s * 0.03, 0.7, 0.4, 0.004]], { id: CAVI, col: NERO }, 6);
      }
      for (const u of [0.02, 0.36]) { const c = tra([0, 0.86, 0.335], [0, RUOTA - 0.01, 0.558], u); m.tubo([[-0.1, c[1], c[2], 0.02], [0, c[1], c[2], 0.03], [0.1, c[1], c[2], 0.02]], { con: "liscio", id: TELAIO, col: NERO }, { giro: 12 }); }
      tubo([[-0.1, 1.06, 0.255, 0.01], [0.1, 1.06, 0.255, 0.01]]);
      m.scatola([0, 1.065, 0.25], [0.07, 0.035, 0.05], { con: "liscio", id: BATTERIA, col: OPACO });
      // il faro tondo
      m.dove([0, 0.8, 0.47], giroX(Math.PI / 2 + 0.04), () => {
        m.foglio(30, 8, (u, v) => { const a = u * TAU; const R = 0.076 * Math.sin((Math.PI / 2) * clamp(v * 1.15)) ** 0.7; return [Math.sin(a) * R, lerp(-0.09, 0.02, v), Math.cos(a) * R]; }, { con: "liscio", id: FARO, col: NERO }, { tondo: true });
        m.palla([0, 0.018, 0], [0.066, 0.016, 0.066], { con: "liscio", id: VETRO, col: [0.8, 0.79, 0.72] }, 24, 8);
      });
      tubo([[0, 0.8, 0.4, 0.014], [0, 0.8, 0.36, 0.014]]);
    })));
  });
}
