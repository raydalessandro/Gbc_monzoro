// luoghi/bar_insegne.ts — le due insegne sagomate del bar: lettere alte e strette, disegnate a tratti come quelle dipinte. Puro.
//
// Le lettere sono geometria, non una tela: si leggono da vicino e da lontano, e non si specchiano mai.
// Hanno il numero dell'insegna, quindi l'inchiostro non le ripassa e non le impasta.

import { TAU, clamp, lerp } from "../motore/numeri";
import type { Colore, Maglia } from "../motore/solido/maglia";
import type { V3 } from "../motore/solido/vet";

export type Punto = readonly [number, number];
/** Un tratto piatto di pennello sul piano x-y, alla quota `z`: `largo` è lo spessore, fisso o lungo il tratto. */
export function nastro(m: Maglia, P: readonly Punto[], largo: number | ((u: number) => number), z: number, col: Colore, id: number): void {
  const n = P.length - 1;
  const verso = (i: number): Punto => { const [a, b] = [P[Math.max(0, i)], P[Math.min(n, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const chiuso = Math.hypot(P[0][0] - P[n][0], P[0][1] - P[n][1]) < 1e-6;
  const lati = P.map((_, i): Punto => {
    const [a, b] = [verso(i ? i - 1 : chiuso ? n - 1 : 0), verso(i < n ? i : chiuso ? 0 : n - 1)];
    const [x, y] = [-(a[1] + b[1]), a[0] + b[0]];
    const l = Math.hypot(x, y) || 1;
    // sugli angoli il tratto si allarga quanto serve, senza fare le corna
    const k = Math.min(1.6, 1 / Math.max(0.2, (x / l) * -b[1] + (y / l) * b[0]));
    return [(x / l) * k, (y / l) * k];
  });
  m.foglio(n, 1, (u, v): V3 => { const i = Math.round(u * n); const w = (typeof largo === "number" ? largo : largo(u)) * (v - 0.5); return [P[i][0] + lati[i][0] * w, P[i][1] + lati[i][1] * w, z]; }, { con: "liscio", id, col });
}
export const arco = (cx: number, cy: number, rx: number, ry: number, da: number, a: number, n = 14, tondo = 1): Punto[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = lerp(da, a, i / n) * TAU; const [s, c] = [Math.sin(t), Math.cos(t)]; return [cx + rx * Math.sign(s) * Math.abs(s) ** tondo, cy + ry * Math.sign(c) * Math.abs(c) ** tondo] as const; });

/** Le lettere che servono: larghezza e tratti, alte 1. I giri partono da mezzogiorno, in senso orario. */
const LETTERE: Record<string, { largo: number; tratti: Punto[][]; grazie?: readonly (readonly [number, number, number])[] }> = {
  A: { largo: 0.46, tratti: [[[0.03, 0], [0.215, 1], [0.245, 1], [0.43, 0]], [[0.085, 0.3], [0.375, 0.3]]], grazie: [[0.03, 0, 0.11], [0.43, 0, 0.11]] },
  B: { largo: 0.4, tratti: [[[0.05, 0], [0.05, 1]], [[0.05, 1], ...arco(0.17, 0.78, 0.17, 0.22, 0, 0.5, 12), [0.05, 0.56]], [[0.05, 0.56], ...arco(0.19, 0.28, 0.19, 0.28, 0, 0.5, 14), [0.05, 0]]] },
  C: { largo: 0.42, tratti: [arco(0.23, 0.5, 0.2, 0.5, 0.17, -0.67, 30, 0.88)], grazie: [[0.4, 0.8, 0]] },
  E: { largo: 0.34, tratti: [[[0.05, 0], [0.05, 1]], [[0.03, 0.975], [0.31, 0.975]], [[0.05, 0.45], [0.26, 0.45]], [[0.03, 0.025], [0.33, 0.025]]] },
  I: { largo: 0.12, tratti: [[[0.06, 0], [0.06, 1]]], grazie: [[0.06, 0, 0.12], [0.06, 1, 0.12]] },
  L: { largo: 0.33, tratti: [[[0.06, 0], [0.06, 1]], [[0.03, 0.025], [0.32, 0.025]]], grazie: [[0.06, 1, 0.12]] },
  O: { largo: 0.46, tratti: [arco(0.23, 0.5, 0.205, 0.485, 0, 1, 36, 0.92)] },
  R: { largo: 0.42, tratti: [[[0.05, 0], [0.05, 1]], [[0.05, 0.985], ...arco(0.17, 0.72, 0.19, 0.265, 0, 0.5, 14), [0.05, 0.455]], [[0.19, 0.455], [0.27, 0.27], [0.33, 0.1], [0.41, 0]]], grazie: [[0.05, 0, 0.11]] },
  S: { largo: 0.38, tratti: [[...arco(0.19, 0.745, 0.15, 0.24, 0.19, -0.44, 20), ...arco(0.19, 0.265, 0.165, 0.25, 0.06, 0.69, 20)]] },
  T: { largo: 0.42, tratti: [[[0.21, 0], [0.21, 0.98]], [[0, 0.9], [0.025, 0.975], [0.395, 0.975], [0.42, 0.9]]], grazie: [[0.21, 0, 0.12]] },
};
const STACCO = 0.13;
const largaLettera = (c: string) => (c === " " ? 0.34 : c === "·" ? 0.1 : LETTERE[c].largo);
/** Quanto è larga una scritta alta 1. */
const lunga = (testo: string) => [...testo].reduce((s, c, i) => s + largaLettera(c) + (i ? STACCO : 0), 0);
/** Una scritta centrata in `x`, col piede a `y`, stretta quanto basta per stare in `entro`. */
function scritta(m: Maglia, testo: string, x: number, y: number, alta: number, entro: number, z: number, col: Colore, id: number): void {
  const largo = Math.min(alta * 1.3, entro / lunga(testo));
  const grosso = 0.082 * alta;
  let q = x - (lunga(testo) * largo) / 2;
  for (const c of testo) {
    const L = LETTERE[c];
    const pone = ([a, b]: Punto): Punto => [q + a * largo, y + b * alta];
    if (c === "·") nastro(m, [0.34, 0.48, 0.62].map((h) => [q + 0.05 * largo, y + alta * h] as const), (u) => alta * 0.2 * (1 - Math.abs(2 * u - 1)) + 0.002, z, col, id);
    else if (c !== " ") {
      if (!L) throw new Error(`l'insegna non sa fare la lettera ${c}`);
      for (const T of L.tratti) nastro(m, T.map(pone), grosso, z, col, id);
      for (const [a, b, w] of L.grazie ?? []) if (w) nastro(m, [pone([a - w / 2 - 0.01, b]), pone([a + w / 2 + 0.01, b])], grosso * 0.55, z, col, id);
    }
    q += (largaLettera(c) + STACCO) * largo;
  }
}

export interface Insegna {
  /** da x a x, da y a y il rettangolo; l'arco sopra, centrato, largo `arco` e alto `su` */
  x: readonly [number, number];
  y: readonly [number, number];
  arco: number;
  su: number;
  /** quanto sporge dal muro */
  spessa: number;
}
export const CREMA: Colore = [0.9, 0.86, 0.76];
const BORDO: Colore = [0.1, 0.075, 0.075];
const BORDEAUX: Colore = [0.27, 0.05, 0.07];
/** La tavola sagomata con il bordo scuro: un rettangolo smussato con un arco in mezzo. Sta attaccata al muro (z = 0). */
export function tavola(m: Maglia, { x: [x0, x1], y: [y0, y1], arco: largo, su, spessa }: Insegna, id: number, fondo: Colore = CREMA): void {
  const c = (x0 + x1) / 2;
  const giro = (d: number): Punto[] => {
    const r = 0.06 - d * 0.4;
    const [a, b, g, h] = [x0 + d, x1 - d, y0 + d, y1 - d];
    const w = largo / 2 - d * 0.9;
    return [[c, g], ...arco(b - r, g + r, r, r, 0.5, 0.25, 5), ...arco(b - r, h - r, r, r, 0.25, 0, 5), ...arco(c, h - 0.001, w, su, 0.25, -0.25, 40), ...arco(a + r, h - r, r, r, 0, -0.25, 5), ...arco(a + r, g + r, r, r, -0.25, -0.5, 5), [c, g]];
  };
  const G = giro(0);
  const n = G.length - 1;
  // la faccia, a ventaglio dal centro; il fianco scuro
  m.foglio(n, 1, (u, v) => { const p = G[Math.round(u * n)]; return [lerp(c, p[0], v), lerp((y0 + y1) / 2, p[1], v), spessa]; }, { con: "liscio", id, col: fondo });
  m.foglio(n, 1, (u, v) => { const p = G[Math.round(u * n)]; return [p[0], p[1], spessa * v]; }, { con: "liscio", id, col: BORDO });
  nastro(m, giro(0.035), 0.022, spessa + 0.004, BORDO, id);
}
/** Il fregio: cinque petali e due tralci che si arricciano, in rosso scuro. */
function fregio(m: Maglia, x: number, y: number, k: number, z: number, id: number): void {
  const rosso: Colore = [0.4, 0.05, 0.07];
  for (const [a, l] of [[0, 1], [-0.62, 0.86], [0.62, 0.86], [-1.15, 0.6], [1.15, 0.6]]) nastro(m, Array.from({ length: 9 }, (_, i) => [x + Math.sin(a) * l * k * 0.3 * (0.12 + (i / 8) * 0.88), y + 0.02 * k + Math.cos(a) * l * k * 0.3 * (0.12 + (i / 8) * 0.88)] as const), (u) => k * 0.075 * Math.sin(Math.PI * clamp(u * 0.92 + 0.06)) ** 0.8, z, rosso, id);
  for (const s of [-1, 1]) {
    nastro(m, Array.from({ length: 25 }, (_, i) => { const u = i / 24; return [x + s * k * (0.06 + 0.74 * u), y + k * (0.02 - 0.03 * Math.sin(u * Math.PI) + 0.055 * Math.sin(u * TAU))] as const; }), (u) => k * (0.052 * (1 - u) + 0.014), z, rosso, id);
    nastro(m, arco(x + s * k * 0.8, y + k * 0.06, k * 0.055, k * 0.06, 0.5, 0.5 - s * 0.72, 14), k * 0.018, z, rosso, id);
    nastro(m, Array.from({ length: 21 }, (_, i) => { const u = i / 20; return [x + s * k * (0.24 + 0.3 * u), y + k * (0.14 + 0.03 * Math.sin(u * TAU * 1.15))] as const; }), k * 0.014, z, rosso, id);
  }
}
/** Le misure prese dalla foto (metri, dallo spigolo sinistro del muro). */
export const TRATTORIA: Insegna = { x: [0.72, 4.08], y: [3.17, 3.79], arco: 2.1, su: 0.38, spessa: 0.1 };
export const CIRCOLO: Insegna = { x: [10.88, 13.16], y: [2.4, 2.78], arco: 1.36, su: 0.38, spessa: 0.16 };

export function insegnaTrattoria(m: Maglia, id: number): void {
  const T = TRATTORIA;
  const x = (T.x[0] + T.x[1]) / 2;
  tavola(m, T, id);
  scritta(m, "BAR TRATTORIA", x, T.y[0] + 0.09, 0.44, T.x[1] - T.x[0] - 0.24, T.spessa + 0.006, BORDEAUX, id);
  fregio(m, x, T.y[1] + 0.04, 0.84, T.spessa + 0.006, id);
}
export function insegnaCircolo(m: Maglia, id: number): void {
  const T = CIRCOLO;
  const x = (T.x[0] + T.x[1]) / 2;
  tavola(m, T, id);
  scritta(m, "CESARE·BATTISTI", x, T.y[0] + 0.08, 0.215, T.x[1] - T.x[0] - 0.22, T.spessa + 0.006, [0.09, 0.07, 0.07], id);
  scritta(m, "CIRCOLO", x, T.y[1] - 0.005, 0.2, 0.84, T.spessa + 0.006, [0.09, 0.07, 0.07], id);
}
