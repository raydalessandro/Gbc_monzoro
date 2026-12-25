// luoghi/campetto_pezzi.ts — i pezzi del campetto: porta con la rete, canestro, lampioni, scivolo, alberi. Ognuno attorno al proprio zero. Puro.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, mescola, PENNELLO } from "../motore/solido/maglia";
import { type V3, croce, meno, per, piu, unita } from "../motore/solido/vet";

const BIANCO: Colore = [0.86, 0.87, 0.85];
const ZINCO: Colore = [0.56, 0.59, 0.61];
const LEGNO: Colore = [0.5, 0.35, 0.21];
const BLU: Colore = [0.04, 0.27, 0.74];

/** Uno spago: un prisma di tre lati lungo i punti. Senza riga d'inchiostro, che su una rete farebbe una macchia nera. `verso`: prende la luce come se guardasse tutto di là, così una rete è un velo chiaro e non un tritume di fili chiari e scuri. */
export function spago(m: Maglia, P: readonly V3[], raggio: number, col: Colore, verso?: V3): void {
  const da = m.nv;
  P.forEach((p, i) => {
    const d = unita(meno(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    const a = unita(croce(d, Math.abs(d[1]) > 0.8 ? [1, 0, 0.3] : [0, 1, 0.1]));
    const b = croce(d, a);
    for (let k = 0; k < 3; k++) { const n = piu(per(a, Math.cos((k * TAU) / 3)), per(b, Math.sin((k * TAU) / 3))); m.punto(piu(p, per(n, raggio)), verso ? unita(piu(verso, per(n, 0.35))) : n, p, col, PENNELLO.liscio, 0); }
  });
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < 3; k++) { const [x, y] = [da + i * 3 + k, da + i * 3 + ((k + 1) % 3)]; m.triangolo(x, y, y + 3); m.triangolo(x, y + 3, x + 3); }
}
/** Una rete stesa su una superficie: nodi larghi `maglia`, mossi a caso perché nessuno la tende. */
function rete(m: Maglia, f: (u: number, v: number) => V3, nu: number, nv: number, raggio: number, col: Colore, seme: number, molle: number): void {
  const r = dado(seme);
  const [a, b, c] = [r() * 9, r() * 9, r() * 9];
  const nodo = (u: number, v: number): V3 => {
    // ai bordi è legata, in mezzo balla
    const k = molle * Math.min(1, 5 * Math.min(u, 1 - u) + 0.15) * Math.min(1, 5 * Math.min(v, 1 - v) + 0.15);
    const [i, j] = [u * nu, v * nv];
    return piu(f(u, v), [k * (Math.sin(i * 1.1 + j * 0.45 + a) + 0.6 * Math.sin(i * 0.4 - j * 1.3 + b)), k * (Math.sin(j * 0.9 + i * 0.5 + c) + 0.7 * Math.sin(i * 1.5 + b) - 0.8), k * (Math.sin(i * 0.6 + j * 0.7 + b) + 0.5 * Math.sin(j * 1.4 + a))]);
  };
  for (let i = 0; i <= nu; i++) spago(m, Array.from({ length: nv * 2 + 1 }, (_, j) => nodo(i / nu, j / (nv * 2))), raggio, col, [0, 0.95, 0.3]);
  for (let j = 0; j <= nv; j++) spago(m, Array.from({ length: nu * 2 + 1 }, (_, i) => nodo(i / (nu * 2), j / nv)), raggio, col, [0, 0.95, 0.3]);
}

/** La porta da calcetto, tre metri per due: la bocca guarda +z, la rete sta dietro. `raggio` è mezzo spessore dello spago: chi la guarda da lontano lo vuole più grosso. */
export function porta(m: Maglia, raggio = 0.0026, tinta: Colore = BIANCO): void {
  const [L, H, q] = [1.5, 2, 0.045];
  const ferro = { con: "liscio", id: 150, col: ZINCO } as const;
  for (const s of [-1, 1]) {
    m.tubo([[s * (L + q), 0, 0, q], [s * (L + q), H + q, 0, q]], ferro, { giro: 14, capi: false });
    // la staffa: indietro, giù in curva, e il piede a terra
    m.tubo([[s * (L + q), H + 0.02, -0.04, 0.02], [s * (L + q), H + 0.03, -0.55, 0.02], [s * (L + q), H - 0.06, -0.74, 0.02], [s * (L + q), H - 0.3, -0.8, 0.02]], ferro, { giro: 9, fitto: 5 });
    m.tubo([[s * (L + q), 0.03, -0.04, 0.02], [s * (L + q), 0.03, -1.1, 0.02]], ferro, { giro: 9 });
    m.tubo([[s * (L + q), H - 0.5, -0.03, 0.016], [s * (L + q), H - 0.03, -0.5, 0.016]], ferro, { giro: 8 });
    m.tubo([[s * (L + q), 0.55, -0.03, 0.016], [s * (L + q), 0.05, -0.62, 0.016]], ferro, { giro: 8 });
  }
  m.tubo([[-L - 2 * q, H + q, 0, q], [L + 2 * q, H + q, 0, q]], ferro, { giro: 14 });
  m.tubo([[-L - q, 0.03, -1.1, 0.02], [L + q, 0.03, -1.1, 0.02]], ferro, { giro: 9 });
  // il profilo della rete: dalla traversa indietro, poi giù fino al tubo di terra
  const G: readonly (readonly [number, number])[] = [[H + 0.03, -0.02], [H - 0.02, -0.4], [H - 0.09, -0.74], [H - 0.45, -0.86], [1.0, -0.92], [0.45, -1.04], [0.03, -1.12]];
  const profilo = (v: number): readonly [number, number] => { const x = v * (G.length - 1); const i = Math.min(G.length - 2, Math.floor(x)); return [lerp(G[i][0], G[i + 1][0], x - i), lerp(G[i][1], G[i + 1][1], x - i)]; };
  rete(m, (u, v) => { const [y, z] = profilo(v); return [lerp(-L, L, u), y - 0.09 * Math.sin(u * Math.PI) * (v < 0.34 ? Math.sin((v / 0.34) * Math.PI) : 0), z - 0.05 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI)]; }, 25, 25, raggio, tinta, 3, 0.017);
  for (const s of [-1, 1]) rete(m, (u, v) => { const [y, z] = profilo(lerp(0.3, 1, v)); return [s * (L + 0.05 * Math.sin(v * Math.PI)), y, lerp(-0.03, z, u)]; }, 9, 17, raggio, tinta, 7 + s, 0.015);
}

/** Il canestro: palo blu fino a metà, poi grigio, che si piega in avanti (+z) e porta il tabellone. */
export function canestro(m: Maglia, raggio = 0.003): void {
  m.tubo([[0, 0, 0, 0.075], [0, 1.75, 0, 0.075]], { con: "liscio", id: 152, col: BLU }, { giro: 14, quadro: 0.45, capi: false });
  m.tubo([[0, 1.75, 0, 0.072], [0, 2.18, 0, 0.072]], { con: "liscio", id: 153, col: ZINCO }, { giro: 14, quadro: 0.45, capi: false });
  m.tubo([[0, 2.16, -0.02, 0.07], [0, 2.85, 0.98, 0.06]], { con: "liscio", id: 153, col: ZINCO }, { giro: 14, quadro: 0.45 });
  m.scatola([0, 2.5, 1.05], [1.2, 0.95, 0.04], { con: "liscio", id: 154, col: [0.8, 0.81, 0.78] }, 4);
  const nero: Colore = [0.1, 0.11, 0.13];
  const riga = (x: number, y: number, w: number, h: number) => m.scatola([x, y, 1.075], [w, h, 0.004], { con: "liscio", id: 0, col: nero });
  for (const [w, h, y] of [[1.16, 0.91, 2.52], [0.5, 0.38, 2.68]]) { riga(0, y, w, 0.035); riga(0, y + h - 0.035, w, 0.035); for (const s of [-1, 1]) riga((s * (w - 0.035)) / 2, y, 0.035, h); }
  const ferro = { con: "liscio", id: 155, col: [0.86, 0.26, 0.1] as Colore } as const;
  const c: V3 = [0, 2.62, 1.36];
  m.scatola([0, 2.57, 1.1], [0.16, 0.09, 0.08], ferro);
  m.tubo(Array.from({ length: 25 }, (_, i) => [c[0] + Math.sin((i / 24) * TAU) * 0.225, c[1], c[2] + Math.cos((i / 24) * TAU) * 0.225, 0.011]), ferro, { giro: 7, fitto: 1, capi: false });
  const giro = (a: number, y: number): V3 => { const q = lerp(0.222, 0.13, y ** 0.7); return [c[0] + Math.sin(a) * q, c[1] - 0.42 * y, c[2] + Math.cos(a) * q]; };
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) spago(m, Array.from({ length: 7 }, (_, k) => giro((i / 12) * TAU + (s * k * TAU) / 24, k / 6)), raggio, BIANCO);
}

const PALO: Colore = [0.33, 0.33, 0.32];
/** Il lampione a globo. */
export function globo(m: Maglia, alto: number, acceso: boolean): void {
  m.tubo([[0, 0, 0, 0.055], [0, alto - 0.24, 0, 0.045]], { con: "liscio", id: 156, col: PALO }, { giro: 12, capi: false });
  m.tubo([[0, alto - 0.28, 0, 0.075], [0, alto - 0.19, 0, 0.09]], { con: "liscio", id: 156, col: [0.2, 0.2, 0.2] }, { giro: 14 });
  m.palla([0, alto, 0], [0.21, 0.21, 0.21], { con: acceso ? "luce" : "liscio", id: 157, col: acceso ? (_u, v) => mescola([0.93, 0.62, 0.24], [1, 0.87, 0.54], clamp(v * 1.7)) : [0.62, 0.56, 0.36] }, 28, 18);
}
/** Il lampione a lanterna, scuro, accanto allo scivolo. */
export function lanterna(m: Maglia, alto: number, acceso: boolean): void {
  const ferro = { con: "liscio", id: 158, col: [0.12, 0.14, 0.14] as Colore } as const;
  m.tubo([[0, 0, 0, 0.09], [0, 0.5, 0, 0.075], [0, 0.56, 0, 0.045], [0, alto - 0.42, 0, 0.036]], ferro, { giro: 12, fitto: 2 });
  const giro = (y0: number, y1: number, r0: number, r1: number, modo: Parameters<Maglia["foglio"]>[3]) => m.foglio(6, 1, (u, v) => [Math.sin(u * TAU) * lerp(r0, r1, v), lerp(y0, y1, v), Math.cos(u * TAU) * lerp(r0, r1, v)], modo, { tondo: true });
  giro(alto - 0.44, alto - 0.38, 0.05, 0.11, ferro);
  giro(alto - 0.38, alto - 0.08, 0.1, 0.165, { con: acceso ? "luce" : "liscio", id: 159, col: acceso ? [1, 0.82, 0.46] : [0.4, 0.4, 0.34] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; m.tubo([[Math.sin(a) * 0.105, alto - 0.38, Math.cos(a) * 0.105, 0.009], [Math.sin(a) * 0.17, alto - 0.08, Math.cos(a) * 0.17, 0.009]], ferro, { giro: 6 }); }
  giro(alto - 0.08, alto + 0.1, 0.21, 0.03, ferro);
  m.palla([0, alto + 0.12, 0], [0.03, 0.04, 0.03], ferro, 10, 6);
}

/** Una panca di listelli chiari, lunga 1,8: chi si siede guarda +z. */
export const SEDUTA_PANCA = 0.45;
export function panca(m: Maglia, seme: number): void {
  const r = dado(seme);
  const ferro = { con: "liscio", id: 160, col: [0.13, 0.15, 0.14] as Colore } as const;
  for (const x of [-0.66, 0.66]) {
    m.tubo([[x, 0, 0.2, 0.02], [x, 0.4, 0.15, 0.02], [x, 0.415, -0.18, 0.02], [x, 0.84, -0.32, 0.018]], ferro, { giro: 8, fitto: 4 });
    m.tubo([[x, 0, -0.3, 0.02], [x, 0.41, -0.14, 0.02]], ferro, { giro: 8 });
  }
  const legno = () => mescola([0.66, 0.56, 0.36], [0.47, 0.38, 0.24], r());
  for (let i = 0; i < 5; i++) m.scatola([0, SEDUTA_PANCA - 0.032, 0.17 - i * 0.086], [1.8, 0.032, 0.066], { con: "legno", id: 161 + (i % 2), col: legno() }, 6);
  for (let i = 0; i < 4; i++) m.scatola([0, 0.53 + i * 0.09, -0.212 - i * 0.03], [1.8, 0.066, 0.026], { con: "legno", id: 163 + (i % 2), col: legno() }, 6);
}

/** Dove finiscono i due scivoli: ci si siede in fondo, guardando +z. */
export const SCIVOLI = { rosso: { x: 0, z: 0.05 }, giallo: { x: 1.25, z: -0.15 }, seduta: 0.33 } as const;
/** La casetta con gli scivoli: gli scivoli scendono verso +z, fianco a fianco. */
export function scivolo(m: Maglia): void {
  const rosso: Colore = [0.76, 0.07, 0.06];
  const giallo: Colore = [0.9, 0.68, 0.06];
  const ripido = (x: number, z1: number, alto: number, lungo: number, col: Colore, id: number) => {
    // la pista: parte piatta, scende, e in fondo si raddrizza
    const linea = (v: number): [number, number] => { const s = clamp((v - 0.06) / 0.74); return [lerp(alto, 0.3, s * s * (3 - 2 * s) * 0.35 + s * 0.65), z1 - lungo * (1 - v)]; };
    const sez: readonly (readonly [number, number])[] = [[-0.3, 0.17], [-0.265, 0.18], [-0.235, 0.05], [-0.17, 0.0], [0, -0.008], [0.17, 0.0], [0.235, 0.05], [0.265, 0.18], [0.3, 0.17], [0.27, -0.03], [0, -0.05], [-0.27, -0.03], [-0.3, 0.17]];
    m.foglio(sez.length - 1, 34, (u, v) => { const [y, z] = linea(v); const [a, b] = sez[Math.round(u * (sez.length - 1))]; return [x + a, y + b * (v > 0.94 ? lerp(1, 0.55, (v - 0.94) / 0.06) : 1), z]; }, { con: "liscio", id, col });
    m.tubo([[x - 0.16, 0, z1 - 0.3, 0.02], [x - 0.16, 0.27, z1 - 0.3, 0.02]], { con: "liscio", id: 167, col: ZINCO }, { giro: 8 });
    m.tubo([[x + 0.16, 0, z1 - 0.3, 0.02], [x + 0.16, 0.27, z1 - 0.3, 0.02]], { con: "liscio", id: 167, col: ZINCO }, { giro: 8 });
  };
  const { rosso: R, giallo: G } = SCIVOLI;
  ripido(R.x, R.z + 0.2, 1.42, 2.75, rosso, 165);
  ripido(G.x, G.z + 0.2, 1.05, 2.05, giallo, 166);
  // la torre: pali di legno, due ripiani, i pannelli colorati
  const palo = { con: "legno", id: 168, col: LEGNO } as const;
  const asse = (c: V3, d: V3, col: Colore, id: number) => m.scatola(c, d, { con: "legno", id, col }, 3);
  for (const x of [-0.55, 0.55]) for (const z of [-2.5, -3.65]) m.tubo([[x, 0, z, 0.05], [x, 2.35, z, 0.05]], palo, { giro: 10, quadro: 0.5 });
  for (const x of [0.72, 1.78]) for (const z of [-1.92, -3.0]) m.tubo([[x, 0, z, 0.05], [x, 2.12, z, 0.05]], palo, { giro: 10, quadro: 0.5 });
  asse([0, 1.33, -3.07], [1.2, 0.07, 1.25], LEGNO, 169);
  asse([1.25, 0.95, -2.46], [1.15, 0.07, 1.15], LEGNO, 169);
  const lastra = (c: V3, d: V3, col: Colore, id: number) => m.scatola(c, d, { con: "liscio", id, col }, 2);
  const blu: Colore = [0.1, 0.24, 0.6];
  lastra([-0.6, 1.42, -3.07], [0.03, 0.62, 1.1], giallo, 170);
  lastra([0.6, 1.42, -3.3], [0.03, 0.55, 0.65], giallo, 170);
  lastra([-0.42, 1.42, -2.46], [0.2, 0.55, 0.03], giallo, 171);
  lastra([0.42, 1.42, -2.46], [0.2, 0.55, 0.03], giallo, 171);
  lastra([0, 0.12, -3.6], [1.05, 1.1, 0.03], blu, 172);
  lastra([1.25, 1.05, -3.0], [1.0, 0.55, 0.03], blu, 172);
  lastra([0.86, 1.05, -1.9], [0.16, 0.5, 0.03], blu, 172);
  lastra([1.64, 1.05, -1.9], [0.16, 0.5, 0.03], blu, 172);
  // la ringhiera scura a listelli
  for (let i = 0; i < 7; i++) m.tubo([[1.8, 1.02, -2.0 - i * 0.15, 0.013], [1.8, 1.55, -2.0 - i * 0.15, 0.013]], { con: "liscio", id: 173, col: [0.12, 0.1, 0.2] }, { giro: 6 });
  m.tubo([[1.8, 1.55, -1.92, 0.02], [1.8, 1.55, -3.0, 0.02]], { con: "liscio", id: 173, col: [0.12, 0.1, 0.2] }, { giro: 8 });
  // i tetti a capanna: rosso quello alto, azzurro l'altro. Il colmo corre verso chi guarda
  const tetto = (x: number, y: number, z0: number, z1: number, largo: number, su: number, col: Colore, id: number) => {
    for (const s of [-1, 1]) m.dove([x, y + su, 0], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], () => m.foglio(5, 4, (u, v) => { const q = Math.min(1, v * 1.0001); return [s * largo * (1 - q), -su * (1 - q), s > 0 ? lerp(z1, z0, u) : lerp(z0, z1, u)]; }, { con: "legno", id: id + (s > 0 ? 1 : 0), col: (_u, v) => mescola(col, per(col, 0.7) as Colore, Math.round(v * 4) % 2 ? 0.7 : 0) }));
    m.foglio(2, 1, (u, v) => [x + lerp(-largo, largo, u) * (1 - v) * 0.9, y + su * v * 0.92, z1 - 0.1], { con: "legno", id: 176, col: mescola(LEGNO, col, 0.8) });
  };
  tetto(0, 2.3, -3.85, -2.3, 0.82, 0.5, [0.52, 0.15, 0.12], 174);
  tetto(1.25, 2.06, -3.15, -1.75, 0.76, 0.42, [0.24, 0.38, 0.62], 177);
  // la scaletta dietro
  for (const x of [-0.3, 0.3]) m.tubo([[x, 0, -4.3, 0.035], [x, 1.45, -3.7, 0.035]], palo, { giro: 8 });
  for (let i = 1; i < 5; i++) m.tubo([[-0.3, i * 0.28, -4.3 + i * 0.116, 0.022], [0.3, i * 0.28, -4.3 + i * 0.116, 0.022]], palo, { giro: 8 });
}

/** Un albero potato a moncone: tronco grosso, rami in su tagliati corti, e in cima a ogni taglio un pugno di getti secchi. Niente foglie. */
export function moncone(m: Maglia, alto: number, seme: number): void {
  const r = dado(seme);
  const corteccia: Colore = [0.3, 0.23, 0.18];
  const legno = { con: "legno", id: 180, col: (u: number, v: number) => mescola(corteccia, [0.15, 0.11, 0.09], 0.5 + 0.5 * Math.sin(u * 44 + v * 9)) } as const;
  const T = alto * 0.036;
  const forca = alto * 0.3;
  m.tubo([[0, -0.3, 0, T * 1.75], [0.02, 0.25, 0, T * 1.25], [-0.05, forca * 0.55, 0.03, T], [0.05, forca * 1.02, 0, T * 1.02]], legno, { giro: 22, fitto: 6, rilievo: (u, v) => 1 + 0.07 * Math.sin(u * TAU * 5 + v * 4) + 0.04 * Math.sin(u * TAU * 11 - v * 6) });
  const getti = (p: V3, su: V3, g: number, quanti: number) => {
    // il nodo dove si taglia ogni anno, e i getti che tornano su
    m.palla(p, [g * 1.45, g * 1.3, g * 1.45], legno, 12, 8);
    for (let i = 0; i < quanti; i++) {
      const a = r() * TAU;
      const l = alto * lerp(0.05, 0.13, r());
      const via = l * lerp(0.1, 0.42, r());
      const fine: V3 = [p[0] + su[0] * l * 0.4 + Math.sin(a) * via, p[1] + l, p[2] + su[2] * l * 0.4 + Math.cos(a) * via];
      m.tubo([[...p, g * 0.5], [(p[0] + fine[0]) / 2 + Math.sin(a) * via * 0.25, p[1] + l * 0.45, (p[2] + fine[2]) / 2 + Math.cos(a) * via * 0.25, g * 0.36], [...fine, g * 0.17]], legno, { giro: 6, fitto: 3 });
    }
  };
  const quanti = 4;
  for (let i = 0; i < quanti; i++) {
    const a = ((i + 0.3 * r()) / quanti) * TAU + 0.4;
    const via = alto * lerp(0.1, 0.17, r());
    const cima = alto * lerp(0.7, 0.88, r());
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const P: V3[] = [[0, forca * 0.92, 0], [s * via * 0.62, lerp(forca, cima, 0.3), c * via * 0.62], [s * via * 0.95, lerp(forca, cima, 0.62), c * via * 0.95], [s * via * 1.05, cima, c * via * 1.05]];
    const g = T * lerp(0.62, 0.5, r());
    m.tubo(P.map((p, k) => [...p, g * [1.1, 0.85, 0.65, 0.48][k]]), legno, { giro: 12, fitto: 6, rilievo: (u, v) => 1 + 0.1 * Math.sin(v * 31 + u * 6) });
    getti(P[3], [s, 0, c], g * 0.48, 7);
    for (let k = 0; k < 6; k++) {
      const v = lerp(0.25, 0.95, k / 5);
      const x = v * 3;
      const j = Math.min(2, Math.floor(x));
      const p: V3 = piu(per(P[j], 1 - (x - j)), per(P[j + 1], x - j));
      const b = a + (k % 2 ? 1 : -1) * lerp(0.5, 1.7, r());
      const l = alto * lerp(0.03, 0.075, r());
      const q: V3 = [p[0] + Math.sin(b) * l, p[1] + l * lerp(0.5, 1.1, r()), p[2] + Math.cos(b) * l];
      m.tubo([[...p, g * 0.4], [...q, g * 0.27]], legno, { giro: 8 });
      getti(q, [Math.sin(b), 0, Math.cos(b)], g * 0.27, 4 + Math.floor(r() * 3));
    }
  }
}

/** Una foglia: da vicino sei punti, da lontano ne bastano quattro. */
const FOGLIA = [[0, 0], [0.28, 0.85], [0.66, 0.72], [1, 0], [0.66, -0.72], [0.28, -0.85]] as const;
const ROMBO = [[0, 0], [0.32, 1], [1, 0], [0.32, -1]] as const;
/**
 * Una macchia di foglie ariosa: dentro foglie scure alla rinfusa, fuori ramoscelli che escono e pendono, così il bordo è di foglie e non di palla. Ogni ramoscello prende la luce tutto insieme.
 */
export function fogliame(m: Maglia, c: V3, R: V3, col: Colore, r: () => number, quante: number, grande: number): void {
  const buio = mescola(col, [0.1, 0.15, 0.1], 0.62);
  const chiaro = mescola(col, [0.74, 0.8, 0.36], 0.34);
  const F = grande < 0.16 ? FOGLIA : ROMBO;
  // dentro: poche foglie grandi e scure, a caso, che chiudono i buchi senza fare una palla
  for (let i = 0; i < quante * 0.3; i++) {
    const [a, b, k] = [r() * TAU, Math.asin(r() * 2 - 1), 0.72 * r() ** 0.5];
    const q: V3 = [c[0] + Math.sin(a) * Math.cos(b) * R[0] * k, c[1] + Math.sin(b) * R[1] * k, c[2] + Math.cos(a) * Math.cos(b) * R[2] * k];
    const [g, l] = [r() * TAU, Math.min(R[0] * 0.55, grande * lerp(1.8, 2.8, r()))];
    const d = unita([Math.sin(g), r() - 0.6, Math.cos(g)]);
    const w = per(unita(croce(d, [r() - 0.5, 1, r() - 0.5])), l * 0.42);
    const cc = mescola(per(buio, 0.62) as Colore, buio, r());
    const da = m.nv;
    for (const [x, y] of ROMBO) m.punto(piu(piu(q, per(d, l * (x - 0.5))), per(w, y)), [0, 0.6, 0.2], q, cc, PENNELLO.foglia, 0);
    m.triangolo(da, da + 1, da + 2);
    m.triangolo(da, da + 2, da + 3);
  }
  const rami = Math.max(5, Math.round(quante / 11));
  for (let i = 0; i < rami; i++) {
    const a = r() * TAU;
    const b = Math.asin(lerp(-0.95, 1, r() ** 0.9));
    const n: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    const [k0, k1] = [lerp(0.34, 0.66, r()), lerp(0.86, 1.28, r() ** 1.5)];
    const su: V3 = [n[0] * R[0] + (r() - 0.5) * R[0] * 0.5, n[1] * R[1] + 0.25 * R[1] * r(), n[2] * R[2] + (r() - 0.5) * R[2] * 0.5];
    const lume = clamp(0.38 + 0.4 * n[1] + 0.55 * (r() - 0.5));
    for (let j = 0; j < 11; j++) {
      const t = (j + r()) / 11;
      const k = lerp(k0, k1, t);
      const lato = grande * 1.1 * (1 - 0.5 * t);
      const q: V3 = [c[0] + n[0] * R[0] * k0 + su[0] * (k - k0) + (r() - 0.5) * 2 * lato, c[1] + n[1] * R[1] * k0 + su[1] * (k - k0) + (r() - 0.5) * 2 * lato - 0.1 * R[1] * t * t, c[2] + n[2] * R[2] * k0 + su[2] * (k - k0) + (r() - 0.5) * 2 * lato];
      const l = grande * lerp(0.6, 1.15, r());
      const g = r() * TAU;
      const d = unita([Math.sin(g) + n[0] * 0.7, -0.35 + 0.5 * (r() - 0.5), Math.cos(g) + n[2] * 0.7]);
      const w = per(unita(croce(d, [0.3 * (r() - 0.5), 1, 0.3 * (r() - 0.5)])), l * 0.36);
      const cc = mescola(mescola(buio, chiaro, clamp(lume + 0.3 * (t - 0.5))), r() < 0.5 ? buio : chiaro, 0.18 * r());
      const nn = unita(piu(n, [0, 0.45, 0]));
      const da = m.nv;
      for (const [x, y] of F) m.punto(piu(piu(q, per(d, l * x)), piu(per(w, y), [0, -0.1 * l * x * x, 0])), nn, q, cc, PENNELLO.foglia, 0);
      for (let q_ = 1; q_ + 1 < F.length; q_++) m.triangolo(da, da + q_, da + q_ + 1);
    }
  }
}

export interface Fronde { alto: number; largo: number; /** quanti fusti partono da terra */ fusti: number; /** a che altezza comincia la chioma (0…1) */ nudo: number; verde: Colore; /** foglie per macchia, e quanto è lunga una foglia */ foglie: number; grande: number; macchie: number; /** cima a punta (pioppo) o tonda */ punta?: boolean }
/** Un albero frondoso del campetto: più fusti che si aprono, e la chioma a macchie staccate, con dei buchi dove passa il cielo. */
export function fronde(m: Maglia, A: Fronde, seme: number): void {
  const r = dado(seme);
  const scuro: Colore = [0.27, 0.22, 0.17];
  const legno = { con: "legno", id: 182, col: (u: number, v: number) => mescola(scuro, [0.15, 0.12, 0.1], 0.5 + 0.5 * Math.sin(u * 40 + v * 8)) } as const;
  const base = A.alto * A.nudo;
  const g = A.alto * (A.fusti > 1 ? 0.0135 : 0.022);
  const cime: V3[] = [];
  for (let i = 0; i < A.fusti; i++) {
    const a = ((i + 0.5 * r()) / A.fusti) * TAU;
    const via = A.fusti > 1 ? A.largo * lerp(0.3, 0.55, r()) : 0.1;
    const cima: V3 = [Math.sin(a) * via, A.alto * lerp(0.7, 0.88, r()), Math.cos(a) * via];
    m.tubo([[Math.sin(a) * g * 1.5 * (A.fusti - 1) * 0.5, -0.2, Math.cos(a) * g * 1.5 * (A.fusti - 1) * 0.5, g * 1.5], [cima[0] * 0.3, base * 0.7, cima[2] * 0.3, g * 1.05], [cima[0] * 0.75, lerp(base, cima[1], 0.4), cima[2] * 0.75, g * 0.7], [...cima, g * 0.2]], legno, { giro: 12, fitto: 5, rilievo: (u, v) => 1 + 0.06 * Math.sin(u * TAU * 4 + v * 9) });
    cime.push(cima);
  }
  for (let i = 0; i < A.macchie; i++) {
    // a spirale dal basso alla cima, così la sagoma è piena e nessuna macchia sta da sola
    const h = (i + 0.5) / A.macchie;
    const a = i * 2.4 + 0.5 * r();
    const profilo = A.punta ? Math.sin(Math.PI * clamp(h * 0.62 + 0.3)) ** 0.9 * (1 - 0.55 * h) : Math.sin(Math.PI * clamp(h * 0.72 + 0.2)) ** 0.7;
    const q = A.largo * profilo * lerp(0.5, 0.92, r());
    const c: V3 = [Math.sin(a) * q, lerp(base * 0.95, A.alto * 0.95, h), Math.cos(a) * q];
    const grosso = A.largo * lerp(0.26, 0.4, r()) * (A.punta ? 1 - 0.4 * h : 1 - 0.25 * h);
    if (i % 2 === 0) { const da = cime[i % cime.length]; m.tubo([[da[0] * 0.55, c[1] - grosso * 1.1, da[2] * 0.55, g * 0.4], [c[0] * 0.8, c[1], c[2] * 0.8, g * 0.14]], legno, { giro: 7 }); }
    // più alte che larghe: i rami di questi alberi vanno in su
    fogliame(m, c, [grosso, grosso * lerp(0.95, 1.45, r()), grosso], mescola(A.verde, [0.5, 0.56, 0.2], 0.3 * r()), r, A.foglie, A.grande);
  }
}
/** Un abete o un cedro in fondo: palchi di rami che scendono, la punta sottile. */
export function conifera(m: Maglia, alto: number, largo: number, col: Colore, seme: number): void {
  const r = dado(seme);
  m.tubo([[0, -0.2, 0, alto * 0.02], [0, alto * 0.95, 0, 0.03]], { con: "legno", id: 0, col: [0.2, 0.15, 0.12] }, { giro: 7 });
  for (let i = 0; i < 13; i++) {
    const h = i / 12;
    const R = largo * (1 - h) ** 0.8 * lerp(0.85, 1.1, r()) + 0.12;
    const [y, k] = [alto * lerp(0.14, 0.93, h), r() * 9];
    m.foglio(22, 4, (u, v) => { const a = u * TAU; const q = R * (1 - v) * (1 + 0.24 * Math.sin(a * 5 + k) + 0.14 * Math.sin(a * 9 - k)); return [Math.sin(a) * q, y + alto * 0.13 * v - 0.1 * R * (1 - v) * (1 + Math.sin(a * 7 + k)), Math.cos(a) * q]; }, { con: "fronda", id: 0, col: (_u, v) => mescola(col, [0.05, 0.08, 0.07], 0.6 * v) }, { tondo: true, riposo: (u, v) => [Math.sin(u * TAU) * R * 5, y * 3 + v * 4, Math.cos(u * TAU) * R * 5] });
  }
}

/** La fontanella di ghisa (la vedovella) sulla sua piazzola. */
export function fontanella(m: Maglia): void {
  const ghisa = { con: "liscio", id: 184, col: [0.2, 0.23, 0.21] as Colore } as const;
  m.scatola([0, 0, 0], [1.7, 0.05, 1.5], { con: "liscio", id: 185, col: [0.42, 0.41, 0.38] }, 3);
  m.tubo([[0, 0.05, 0, 0.2], [0, 0.16, 0, 0.19], [0, 0.18, 0, 0.13], [0, 0.85, 0, 0.11], [0, 0.88, 0, 0.15], [0, 0.95, 0, 0.15], [0, 1.02, 0, 0.1], [0, 1.16, 0, 0.03]], ghisa, { giro: 16, fitto: 2, quadro: 0.7 });
  m.tubo([[0, 0.72, 0.09, 0.022], [0, 0.73, 0.2, 0.02], [0, 0.67, 0.24, 0.018]], ghisa, { giro: 8 });
}

/** Il capanno di legno arancio sulla montagnola: una parete a scarpa di doghe e il trave che sporge. Dietro, il muro rosso scuro. */
export function capanno(m: Maglia): void {
  const arancio: Colore = [0.56, 0.36, 0.17];
  for (let i = 0; i < 12; i++) { const [a, b] = [i / 12, (i + 1) / 12]; const x = (h: number) => 1.9 - 0.75 * h; m.quadro([-x(a), a * 2.5, 0.9 - 0.9 * a], [x(a), a * 2.5, 0.9 - 0.9 * a], [x(b), b * 2.5, 0.9 - 0.9 * b], [-x(b), b * 2.5, 0.9 - 0.9 * b], { con: "liscio", id: 186 + (i % 2), col: mescola(arancio, [0.5, 0.28, 0.1], (i * 0.37) % 1) }, 6, 1); }
  m.tubo([[-2.2, 2.56, 0, 0.07], [3.4, 2.56, 0, 0.07]], { con: "legno", id: 188, col: arancio }, { giro: 10 });
  m.tubo([[3.2, -1, 0.1, 0.045], [3.2, 2.52, 0, 0.045]], { con: "liscio", id: 189, col: ZINCO }, { giro: 10 });
  m.scatola([-1.5, -1, -4], [7, 4.6, 4], { con: "liscio", id: 189, col: [0.27, 0.1, 0.1] }, 4);
  m.scatola([-1.5, 3.6, -4], [7.3, 0.14, 4.3], { con: "liscio", id: 188, col: [0.12, 0.08, 0.08] }, 4);
}
