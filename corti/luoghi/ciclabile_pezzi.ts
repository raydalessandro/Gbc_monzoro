// luoghi/ciclabile_pezzi.ts — i pezzi della ciclabile: lampione, cartelli, panettoni, ringhiera, alberi spogli, la bici dipinta per terra. Ognuno attorno al proprio zero. Puro.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, type Modo, mescola } from "../motore/solido/maglia";
import { type M3, type V3, dopo, giroX, giroY, piu } from "../motore/solido/vet";
import { type Punto, arco, nastro } from "./bar_insegne";

/** Che tinta prende un colore in quel punto: ci pensa il luogo, che sa dove arrivano i lampioni. */
export type Tinta = (c: Colore) => Colore;
const ZINCO: Colore = [0.44, 0.46, 0.47];
const BIANCO: Colore = [0.84, 0.85, 0.83];
const BLU: Colore = [0.05, 0.2, 0.56];
const ROSSO: Colore = [0.68, 0.08, 0.07];

/** Il lampione stradale: palo di cemento, braccio sopra la pista (verso +z), la lampada piatta. */
export const LAMPADA = { alta: 5.35, sporge: 2.35 } as const;
export function lampione(m: Maglia, acceso: boolean, tinta: Tinta): void {
  const { alta: H, sporge: Z } = LAMPADA;
  const palo: Colore = [0.42, 0.41, 0.4];
  m.tubo([[0, 0, 0, 0.115], [0, 1.6, 0, 0.105], [0, H + 0.1, 0, 0.075]], { con: "pietra", id: 165, col: (_u, v) => mescola(tinta(palo), [0.1, 0.1, 0.13], 0.5 * v) }, { giro: 14, fitto: 6 });
  m.scatola([0, 0.55, 0.1], [0.13, 0.42, 0.03], { con: "liscio", id: 166, col: tinta([0.3, 0.31, 0.31]) });
  const ferro: Modo = { con: "liscio", id: 167, col: [0.2, 0.21, 0.23] };
  m.tubo([[0, H - 0.15, 0, 0.034], [0, H + 0.12, 0.7, 0.03], [0, H + 0.13, Z - 0.3, 0.028]], ferro, { giro: 9, fitto: 8 });
  m.tubo([[0, H - 0.75, 0.04, 0.016], [0, H + 0.02, 0.8, 0.016]], ferro, { giro: 7 });
  m.tubo([[0, H + 0.1, Z - 0.42, 0.07, 0.04], [0, H + 0.1, Z - 0.1, 0.15, 0.06], [0, H + 0.07, Z + 0.3, 0.12, 0.04]], ferro, { giro: 14, fitto: 4, avanti: [0, 1, 0] });
  m.palla([0, H + 0.045, Z + 0.02], [0.115, 0.05, 0.25], { con: "luce", id: 168, col: acceso ? [1, 0.87, 0.55] : [0.1, 0.11, 0.15] }, 18, 8);
}

/** Il palo della luce e dei fili: più alto, senza lampada, coi suoi scatolotti. */
export function palo(m: Maglia, alto: number, tinta: Tinta): void {
  m.tubo([[0, 0, 0, 0.15], [0, 2, 0, 0.14], [0, alto, 0, 0.09]], { con: "pietra", id: 169, col: (_u, v) => mescola(tinta([0.4, 0.39, 0.38]), [0.055, 0.06, 0.1], clamp(v * 1.7)) }, { giro: 14, fitto: 6 });
  m.scatola([0, 3.1, 0.16], [0.24, 0.42, 0.14], { con: "liscio", id: 166, col: mescola(tinta(ZINCO), [0.08, 0.09, 0.13], 0.5) });
  m.scatola([0, 3.75, 0.15], [0.18, 0.26, 0.12], { con: "liscio", id: 166, col: mescola(tinta(ZINCO), [0.08, 0.09, 0.13], 0.6) });
}

/** Il dissuasore giallo: un panettone di cemento verniciato, scheggiato in basso. */
export function panettone(m: Maglia, tinta: Tinta, seme: number): void {
  const r = dado(seme);
  const [k, q] = [r() * TAU, 0.05 + 0.1 * r()];
  m.foglio(30, 14, (u, v) => {
    const a = u * TAU;
    // un cilindro basso che finisce a cupola
    const [R, y] = v < 0.35 ? [0.225 + 0.012 * (1 - v / 0.35), (v / 0.35) * 0.17] : [0.225 * Math.cos(((v - 0.35) / 0.65) * (Math.PI / 2)), 0.17 + 0.235 * Math.sin(((v - 0.35) / 0.65) * (Math.PI / 2))];
    return [Math.sin(a) * R, y, Math.cos(a) * R];
  }, { con: "pietra", id: 170, col: (u, v) => {
    const sporco = clamp(1 - v / 0.14) * 0.6 + (Math.sin(u * TAU + k) > 0.8 - q && v < 0.4 ? 0.55 : 0);
    return tinta(mescola([0.86, 0.6, 0.05], [0.34, 0.31, 0.27], clamp(sporco)));
  } }, { tondo: true });
}

/** La ringhiera nera a due correnti, lunga `lungo` lungo x: i montanti si piegano ad arco nel corrente di sopra. */
export function ringhiera(m: Maglia, lungo: number, y: number, tinta: Tinta): void {
  const ferro: Modo = { con: "liscio", id: 171, col: tinta([0.085, 0.09, 0.105]) };
  const L = lungo / 2;
  m.tubo([[-L, y, 0, 0.026], [-L, y + 0.86, 0, 0.026], [-L + 0.03, y + 0.93, 0, 0.026], [-L + 0.1, y + 0.96, 0, 0.026], [L - 0.1, y + 0.96, 0, 0.026], [L - 0.03, y + 0.93, 0, 0.026], [L, y + 0.86, 0, 0.026], [L, y, 0, 0.026]], ferro, { giro: 9, fitto: 4 });
  m.tubo([[-L, y + 0.5, 0, 0.019], [L, y + 0.5, 0, 0.019]], ferro, { giro: 8 });
}

const tondo = (cx: number, cy: number, r: number, n = 26): Punto[] => arco(cx, cy, r, r, 0, 1, n);
/** Una bici fatta di righe, larga 1: le ruote a ±0.29. Per terra e sui cartelli è la stessa. */
export function biciDipinta(m: Maglia, z: number, col: Colore, largo = 0.055, id = 0): void {
  const riga = (P: readonly Punto[], w = largo) => nastro(m, P, w, z, col, id);
  for (const s of [-1, 1]) riga(tondo(s * 0.29, 0.19, 0.17));
  riga([[-0.29, 0.19], [-0.13, 0.46], [0.17, 0.46], [-0.02, 0.17], [-0.29, 0.19]]);
  riga([[-0.02, 0.17], [-0.15, 0.53]]);
  riga([[-0.24, 0.54], [-0.06, 0.54]], largo * 1.2);
  riga([[0.29, 0.19], [0.165, 0.58], [0.27, 0.61]]);
}
/** L'omino dei cartelli, alto 1, che cammina. */
function omino(m: Maglia, z: number, col: Colore, id: number): void {
  const riga = (P: readonly Punto[], w: number) => nastro(m, P, w, z, col, id);
  riga(arco(0.02, 0.89, 0.045, 0.045, 0, 1, 16), 0.09);
  riga([[0, 0.76], [-0.01, 0.44]], 0.17);
  riga([[-0.03, 0.46], [-0.09, 0.25], [-0.2, 0.02]], 0.085);
  riga([[0.02, 0.46], [0.1, 0.24], [0.17, 0.02]], 0.085);
  riga([[0.03, 0.73], [0.14, 0.56], [0.23, 0.5]], 0.06);
  riga([[-0.04, 0.73], [-0.15, 0.58], [-0.17, 0.44]], 0.06);
}
/** Le lettere di CUSAGO, a bastoncino come sui cartelli stradali: alte 1. */
const LETTERE: Readonly<Record<string, { largo: number; righe: readonly (readonly Punto[])[] }>> = {
  C: { largo: 0.68, righe: [arco(0.34, 0.5, 0.27, 0.43, 0.13, -0.63, 26)] },
  U: { largo: 0.68, righe: [[[0.08, 1], [0.08, 0.33], ...arco(0.34, 0.33, 0.26, 0.26, 0.75, 0.25, 16), [0.6, 0.33], [0.6, 1]]] },
  S: { largo: 0.62, righe: [[[0.54, 0.79], [0.45, 0.9], [0.3, 0.93], [0.14, 0.87], [0.09, 0.74], [0.15, 0.61], [0.31, 0.52], [0.47, 0.42], [0.53, 0.28], [0.46, 0.13], [0.31, 0.07], [0.16, 0.1], [0.07, 0.22]]] },
  A: { largo: 0.72, righe: [[[0.05, 0], [0.36, 1], [0.67, 0]], [[0.16, 0.3], [0.56, 0.3]]] },
  G: { largo: 0.72, righe: [[...arco(0.35, 0.5, 0.28, 0.43, 0.13, -0.76, 24), [0.63, 0.44], [0.4, 0.44]]] },
  O: { largo: 0.72, righe: [arco(0.36, 0.5, 0.28, 0.43, 0, 1, 32)] },
};
export function scritta(m: Maglia, testo: string, x: number, y: number, alta: number, z: number, col: Colore, id: number): void {
  const tutto = [...testo].reduce((s, c) => { if (!LETTERE[c]) throw new Error(`La lettera ${c} non c'è: va disegnata in ciclabile_pezzi.ts`); return s + (LETTERE[c].largo + 0.12) * alta; }, -0.12 * alta);
  let q = x - tutto / 2;
  for (const c of testo) { for (const R of LETTERE[c].righe) nastro(m, R.map(([a, b]): Punto => [q + a * alta, y + b * alta]), 0.15 * alta, z, col, id); q += (LETTERE[c].largo + 0.12) * alta; }
}

const tavola = (m: Maglia, P: readonly Punto[], z: number, col: Colore, id: number): void => {
  // un piano pieno: a ventaglio dal centro
  const [cx, cy] = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
  m.foglio(P.length - 1, 1, (u, v) => { const p = P[Math.round(u * (P.length - 1))]; return [lerp(p[0], cx, v), lerp(p[1], cy, v), z]; }, { con: "liscio", id, col });
};
/** Il palo coi due cartelli della foto: attraversamento e fine della pista. Le facce guardano +z; dietro sono di zinco. */
export function cartelli(m: Maglia, tinta: Tinta): void {
  const ferro: Modo = { con: "liscio", id: 172, col: tinta(ZINCO) };
  m.tubo([[0.27, 0, 0, 0.03], [0.27, 3.32, 0, 0.03]], ferro, { giro: 10 });
  m.tubo([[0.27, 3.28, 0, 0.022], [-0.4, 3.28, 0, 0.022]], ferro, { giro: 8 });
  const [b, w, g] = [tinta(BLU), tinta(BIANCO), tinta([0.36, 0.38, 0.4])];
  // il quadrato: triangolo bianco, l'omino sulle strisce
  const Q = (l: number, y: number): Punto[] => [[-0.42 - l, y - l], [-0.42 + l, y - l], [-0.42 + l, y + l], [-0.42 - l, y + l], [-0.42 - l, y - l]];
  tavola(m, Q(0.32, 2.9), 0.035, w, 173);
  tavola(m, Q(0.3, 2.9), 0.04, b, 173);
  tavola(m, Q(0.32, 2.9).reverse(), 0.03, g, 173);
  tavola(m, [[-0.66, 2.67], [-0.18, 2.67], [-0.42, 3.13], [-0.66, 2.67]], 0.044, w, 0);
  m.dove([-0.42, 2.715, 0], [[0.27, 0, 0], [0, 0.27, 0], [0, 0, 1]], () => omino(m, 0.048, [0.03, 0.03, 0.04], 0));
  for (let i = 0; i < 4; i++) nastro(m, [[-0.58 + i * 0.105, 2.69], [-0.565 + i * 0.1, 2.73]], 0.045, 0.048, [0.03, 0.03, 0.04], 0);
  // il tondo: persona e bici, sbarrato di rosso
  const O = (r: number) => tondo(0.27, 2.86, r, 36);
  tavola(m, O(0.32).reverse(), 0.035, w, 174);
  tavola(m, O(0.3).reverse(), 0.04, b, 174);
  tavola(m, O(0.32), 0.03, g, 174);
  m.dove([0.23, 2.88, 0], [[0.23, 0, 0], [0, 0.23, 0], [0, 0, 1]], () => omino(m, 0.045, w, 0));
  m.dove([0.31, 2.64, 0], [[0.29, 0, 0], [0, 0.29, 0], [0, 0, 1]], () => biciDipinta(m, 0.045, w, 0.07));
  nastro(m, [[0.06, 3.07], [0.48, 2.65]], 0.06, 0.05, tinta(ROSSO), 0);
}
/** Il cartello di direzione: CUSAGO, bianco su blu, la freccia in su (sempre dritto). La faccia guarda +z. */
export function cusago(m: Maglia, tinta: Tinta): void {
  const ferro: Modo = { con: "liscio", id: 175, col: tinta(ZINCO) };
  for (const s of [-0.42, 0.42]) m.tubo([[s, 0, 0, 0.028], [s, 2.62, 0, 0.028]], ferro, { giro: 9 });
  const R = (w: number, h: number): Punto[] => [[-w, 2.32 - h], [w, 2.32 - h], [w, 2.32 + h], [-w, 2.32 + h], [-w, 2.32 - h]];
  tavola(m, R(0.72, 0.21), 0.034, tinta(BIANCO), 176);
  tavola(m, R(0.7, 0.19), 0.039, tinta(BLU), 176);
  tavola(m, R(0.72, 0.21).reverse(), 0.029, tinta([0.36, 0.38, 0.4]), 176);
  const b = tinta(BIANCO);
  scritta(m, "CUSAGO", 0.12, 2.225, 0.19, 0.044, b, 0);
  nastro(m, [[-0.55, 2.2], [-0.55, 2.42]], 0.035, 0.044, b, 0);
  nastro(m, [[-0.62, 2.35], [-0.55, 2.44], [-0.48, 2.35]], 0.035, 0.044, b, 0);
}

/** Un albero spoglio: il tronco si divide e si ridivide, i rami tirano su. `finezza` è quante volte si divide. */
export function spoglio(m: Maglia, alto: number, seme: number, tinta: Tinta, finezza = 5): void {
  const r = dado(seme);
  const buio: Colore = [0.06, 0.06, 0.085];
  const ramo = (o: V3, R: M3, l: number, g: number, n: number): void => {
    const storto = (r() - 0.5) * 0.24 * l;
    const punta: V3 = [storto * 0.4, l, 0];
    const P: V3[] = [[0, 0, 0], [storto, l * 0.55, storto * 0.6], punta];
    const k = clamp((o[1] - 1) / 3.5);
    m.dove(o, R, () => m.tubo(P.map((p, i) => [...p, lerp(g, g * 0.66, i / 2)]), { con: "legno", id: n > finezza - 2 ? 180 : 0, col: mescola(tinta([0.3, 0.25, 0.21]), buio, k) }, { giro: n > 2 ? 9 : 4, fitto: n > 2 ? 4 : 2, capi: n > 2 }));
    if (!n) return;
    const cima = piu(o, [R[0][0] * punta[0] + R[1][0] * l, R[0][1] * punta[0] + R[1][1] * l, R[0][2] * punta[0] + R[1][2] * l]);
    const quanti = n === finezza ? 3 + Math.floor(r() * 2) : 2 + Math.floor(r() * 1.5);
    const da = r() * TAU;
    for (let i = 0; i < quanti; i++) {
      const giro = da + ((i + 0.3 * r()) / quanti) * TAU;
      ramo(cima, dopo(R, dopo(giroY(giro), dopo(giroX(lerp(0.2, 0.62, r())), giroY(-giro)))), l * lerp(0.62, 0.84, r()), g * lerp(0.52, 0.66, r()), n - 1);
    }
  };
  ramo([0, -0.1, 0], giroX((r() - 0.5) * 0.08), alto * 0.29, alto * 0.02, finezza);
}

/** Una foglia secca per terra: quattro punti, un po' accartocciata. */
export function foglia(m: Maglia, c: V3, yaw: number, lunga: number, col: Colore, curva: number): void {
  const [s, q] = [Math.sin(yaw), Math.cos(yaw)];
  const p = (a: number, b: number, y: number): V3 => [c[0] + (s * a + q * b) * lunga, c[1] + y * lunga, c[2] + (q * a - s * b) * lunga];
  m.quadro(p(-0.5, 0, 0.05), p(0, 0.3, curva), p(0.55, 0, 0.05), p(0, -0.3, curva * 0.7), { con: "liscio", id: 0, col });
}
