// luoghi/insegne.ts — le scritte dipinte sulle insegne: ogni lettera è fatta di tratti che si allargano e si stringono, come col pennello piatto. Puro.
//
// Le lettere sono alte 1, partono da x = 0 e poggiano su y = 0. Un tratto è una riga di punti [x, y, mezzo spessore].
// Due mani: `fiorita` (le insegne di una volta, stinchi svasati e gambe storte) e `bastoni` (il bar: aste grosse, filetti e grazie sottili).

import { TAU } from "../motore/numeri";
import type { Colore, Maglia, Modo } from "../motore/solido/maglia";
import { morbida } from "../motore/solido/vet";

export type P2 = readonly [number, number];
interface Tratto {
  p: readonly (readonly [number, number, number])[];
  /** come si taglia: in orizzontale (le aste), in verticale (i bracci), o di traverso al tratto (le curve) */
  taglio?: "o" | "v";
  /** due punti restano una riga dritta; con più punti il tratto è curvo, se non si dice `spezza` */
  spezza?: true;
  chiuso?: true;
}
interface Lettera { largo: number; tratti: readonly Tratto[] }
type Mano = Readonly<Record<string, Lettera>>;

/** I due bordi di un tratto, punto per punto. */
export function bordi({ p, taglio, spezza, chiuso }: Tratto): [P2, P2][] {
  const C = p.length > 2 && !spezza && !chiuso ? morbida(p, 7) : p;
  const n = C.length;
  return C.map(([x, y, w], i) => {
    let [dx, dy] = [0, 1];
    if (taglio === "v") [dx, dy] = [1, 0];
    else if (taglio !== "o") {
      const [a, b] = chiuso ? [C[(i - 1 + n - 1) % (n - 1)], C[(i + 1) % (n - 1)]] : [C[Math.max(0, i - 1)], C[Math.min(n - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    }
    return [[x - dy * w, y + dx * w], [x + dy * w, y - dx * w]];
  });
}
/** Un'asta svasata ai capi: grossa `w` in mezzo, `s` ai piedi. */
const asta = (x: number, w: number, s = w * 1.35, y0 = 0, y1 = 1): Tratto => ({ taglio: "o", p: [[x, y0, s], [x, y0 + 0.06 * (y1 - y0), s * 0.86], [x, y0 + 0.3 * (y1 - y0), w], [x, y0 + 0.7 * (y1 - y0), w], [x, y0 + 0.94 * (y1 - y0), s * 0.86], [x, y1, s]] });
/** Un anello: fuori rx, ry; i fianchi grossi `g`, cima e fondo `f`; `da`…`a` in giri, 0 in cima, in senso orario. */
const giro = (x: number, y: number, rx: number, ry: number, g: number, f: number, da = 0, a = 1): Tratto => {
  const n = 40;
  return {
    chiuso: a - da >= 1 ? true : undefined, spezza: true,
    p: Array.from({ length: n + 1 }, (_, i) => {
      const u = (da + ((a - da) * i) / n) * TAU;
      const w = (f + (g - f) * Math.abs(Math.sin(u)) ** 1.5) / 2;
      return [x + Math.sin(u) * (rx - w), y + Math.cos(u) * (ry - w), w] as const;
    }),
  };
};

const FIORITA: Mano = {
  N: { largo: 0.74, tratti: [
    { taglio: "o", p: [[0.07, 0, 0.07], [0.075, 0.2, 0.045], [0.08, 0.6, 0.035], [0.08, 0.96, 0.035]] },
    { taglio: "o", p: [[0.1, 1, 0.13], [0.2, 0.84, 0.115], [0.4, 0.46, 0.105], [0.6, 0.12, 0.07], [0.67, 0, 0.04]] },
    { taglio: "o", p: [[0.67, 0, 0.045], [0.655, 0.3, 0.033], [0.65, 0.7, 0.036], [0.63, 0.92, 0.055], [0.62, 1, 0.09]] },
  ] },
  U: { largo: 0.74, tratti: [
    { p: [[0.14, 1, 0.135], [0.145, 0.7, 0.095], [0.15, 0.34, 0.09], [0.21, 0.11, 0.08], [0.35, 0.045, 0.045], [0.49, 0.12, 0.028], [0.56, 0.24, 0.02]] },
    { taglio: "o", p: [[0.57, 1, 0.125], [0.58, 0.7, 0.09], [0.59, 0.3, 0.085], [0.605, 0.08, 0.1], [0.64, 0, 0.12]] },
  ] },
  O: { largo: 0.76, tratti: [giro(0.38, 0.5, 0.38, 0.515, 0.215, 0.07)] },
  V: { largo: 0.76, tratti: [
    { taglio: "o", p: [[0.12, 1, 0.13], [0.17, 0.78, 0.105], [0.29, 0.36, 0.105], [0.39, 0, 0.1]] },
    { taglio: "o", p: [[0.42, 0, 0.055], [0.53, 0.3, 0.035], [0.62, 0.66, 0.035], [0.65, 0.88, 0.055], [0.66, 1, 0.09]] },
  ] },
  A: { largo: 0.76, tratti: [
    { taglio: "o", p: [[0.07, 0, 0.075], [0.11, 0.12, 0.045], [0.2, 0.5, 0.034], [0.34, 0.86, 0.045], [0.45, 1, 0.07]] },
    { taglio: "o", p: [[0.43, 1, 0.15], [0.475, 0.86, 0.105], [0.53, 0.5, 0.1], [0.59, 0.14, 0.1], [0.63, 0, 0.13]] },
    { p: [[0.16, 0.44, 0.03], [0.26, 0.54, 0.035], [0.38, 0.52, 0.03], [0.5, 0.42, 0.03]] },
    { p: [[0.38, 0.52, 0.028], [0.36, 0.43, 0.045], [0.4, 0.36, 0.05], [0.44, 0.35, 0.02]] },
  ] },
  P: { largo: 0.6, tratti: [
    asta(0.15, 0.085, 0.125),
    { p: [[0.06, 0.965, 0.035], [0.26, 0.975, 0.035], [0.42, 0.92, 0.07], [0.49, 0.74, 0.092], [0.43, 0.53, 0.07], [0.31, 0.46, 0.035], [0.24, 0.5, 0.03]] },
  ] },
  S: { largo: 0.6, tratti: [
    { p: [[0.47, 0.76, 0.055], [0.45, 0.89, 0.05], [0.33, 0.965, 0.036], [0.18, 0.89, 0.075], [0.14, 0.74, 0.092], [0.24, 0.57, 0.1], [0.39, 0.42, 0.1], [0.46, 0.26, 0.092], [0.39, 0.1, 0.072], [0.25, 0.035, 0.036], [0.12, 0.1, 0.05], [0.09, 0.24, 0.055], [0.17, 0.28, 0.025]] },
  ] },
  T: { largo: 0.62, tratti: [
    asta(0.31, 0.085, 0.13, 0, 0.97),
    { taglio: "v", p: [[0.0, 0.88, 0.075], [0.08, 0.95, 0.045], [0.31, 0.955, 0.045], [0.54, 0.95, 0.045], [0.62, 0.88, 0.075]] },
  ] },
  E: { largo: 0.58, tratti: [
    asta(0.16, 0.088, 0.12),
    { taglio: "v", p: [[0.1, 0.96, 0.04], [0.32, 0.955, 0.042], [0.44, 0.94, 0.05], [0.52, 0.87, 0.085]] },
    { taglio: "v", p: [[0.1, 0.04, 0.04], [0.32, 0.045, 0.043], [0.46, 0.06, 0.05], [0.56, 0.14, 0.09]] },
    { p: [[0.2, 0.56, 0.03], [0.3, 0.6, 0.032], [0.4, 0.6, 0.04], [0.44, 0.52, 0.048], [0.39, 0.45, 0.02]] },
  ] },
  R: { largo: 0.66, tratti: [
    asta(0.15, 0.085, 0.125),
    { p: [[0.06, 0.965, 0.035], [0.26, 0.975, 0.035], [0.42, 0.92, 0.065], [0.48, 0.76, 0.088], [0.42, 0.58, 0.06], [0.28, 0.5, 0.03]] },
    { taglio: "o", p: [[0.33, 0.53, 0.07], [0.39, 0.34, 0.095], [0.48, 0.12, 0.09], [0.59, 0, 0.11]] },
  ] },
  I: { largo: 0.27, tratti: [asta(0.135, 0.088, 0.13)] },
  M: { largo: 0.86, tratti: [
    { taglio: "o", p: [[0.08, 0, 0.08], [0.085, 0.2, 0.05], [0.1, 0.65, 0.038], [0.1, 0.97, 0.04]] },
    { taglio: "o", p: [[0.1, 1, 0.12], [0.18, 0.84, 0.1], [0.32, 0.45, 0.09], [0.4, 0.2, 0.05]] },
    { taglio: "o", p: [[0.41, 0.2, 0.045], [0.5, 0.5, 0.034], [0.6, 0.86, 0.04], [0.64, 1, 0.06]] },
    { taglio: "o", p: [[0.67, 1, 0.12], [0.68, 0.8, 0.09], [0.71, 0.3, 0.09], [0.735, 0, 0.125]] },
  ] },
  Z: { largo: 0.66, tratti: [
    { taglio: "v", p: [[0.05, 0.85, 0.085], [0.13, 0.93, 0.055], [0.34, 0.955, 0.045], [0.58, 0.96, 0.04]] },
    { taglio: "o", p: [[0.5, 0.98, 0.1], [0.38, 0.66, 0.095], [0.24, 0.34, 0.095], [0.12, 0.02, 0.1]] },
    { taglio: "v", p: [[0.06, 0.04, 0.04], [0.3, 0.045, 0.045], [0.52, 0.07, 0.07], [0.61, 0.15, 0.08]] },
    { p: [[0.61, 0.17, 0.05], [0.55, 0.29, 0.045], [0.44, 0.28, 0.04], [0.42, 0.2, 0.025]] },
  ] },
};

/** Un filetto orizzontale, e l'asta grossa con le sue due grazie. */
const filo = (x0: number, x1: number, y: number, w = 0.018): Tratto => ({ taglio: "v", p: [[x0, y, w], [x1, y, w]] });
const grazia = (x: number, y: number, l = 0.12): Tratto => filo(x - l, x + l, y);
const grossa = (x: number, w = 0.07): Tratto[] => [{ taglio: "o", p: [[x, 0, w], [x, 1, w]] }, grazia(x, 0.018), grazia(x, 0.982)];
const BASTONI: Mano = {
  B: { largo: 0.54, tratti: [
    ...grossa(0.13),
    { p: [[0.15, 0.982, 0.018], [0.28, 0.98, 0.02], [0.39, 0.91, 0.05], [0.43, 0.76, 0.07], [0.39, 0.6, 0.05], [0.28, 0.53, 0.02], [0.15, 0.525, 0.018]] },
    { p: [[0.15, 0.525, 0.018], [0.3, 0.52, 0.02], [0.42, 0.44, 0.052], [0.46, 0.28, 0.074], [0.42, 0.11, 0.052], [0.3, 0.02, 0.02], [0.15, 0.018, 0.018]] },
  ] },
  A: { largo: 0.6, tratti: [
    { taglio: "o", p: [[0.09, 0, 0.02], [0.3, 1, 0.022]] },
    { taglio: "o", p: [[0.31, 1, 0.045], [0.49, 0, 0.08]] },
    filo(0.14, 0.44, 0.3), grazia(0.09, 0.018, 0.09), grazia(0.49, 0.018, 0.12),
  ] },
  R: { largo: 0.6, tratti: [
    ...grossa(0.13),
    { p: [[0.15, 0.982, 0.018], [0.29, 0.98, 0.02], [0.41, 0.91, 0.05], [0.45, 0.755, 0.07], [0.41, 0.59, 0.05], [0.29, 0.505, 0.02], [0.15, 0.5, 0.018]] },
    { p: [[0.27, 0.505, 0.018], [0.37, 0.45, 0.045], [0.41, 0.3, 0.07], [0.43, 0.12, 0.06], [0.5, 0.03, 0.03], [0.59, 0.06, 0.016]] },
  ] },
  T: { largo: 0.54, tratti: [
    { taglio: "o", p: [[0.27, 0, 0.072], [0.27, 1, 0.072]] }, grazia(0.27, 0.018, 0.13), filo(0.02, 0.52, 0.98, 0.02),
    { taglio: "o", spezza: true, p: [[0.03, 0.74, 0.008], [0.045, 1, 0.035]] }, { taglio: "o", spezza: true, p: [[0.51, 0.74, 0.008], [0.495, 1, 0.035]] },
  ] },
  C: { largo: 0.54, tratti: [
    { p: [[0.475, 0.72, 0.012], [0.44, 0.88, 0.022], [0.33, 0.98, 0.02], [0.2, 0.92, 0.045], [0.12, 0.72, 0.068], [0.1, 0.5, 0.074], [0.12, 0.28, 0.068], [0.2, 0.08, 0.045], [0.33, 0.02, 0.02], [0.44, 0.11, 0.018], [0.485, 0.27, 0.012]] },
    { taglio: "o", spezza: true, p: [[0.475, 0.68, 0.01], [0.475, 0.98, 0.022]] },
  ] },
  H: { largo: 0.62, tratti: [...grossa(0.13), ...grossa(0.49), filo(0.13, 0.49, 0.51)] },
  I: { largo: 0.26, tratti: grossa(0.13) },
};

/** Il pennarello: tratti tutti uguali, per i cartelli piccoli. */
const w = 0.062;
const riga = (...p: P2[]): Tratto => ({ spezza: true, p: p.map(([x, y]) => [x, y, w] as const) });
const curva = (...p: P2[]): Tratto => ({ p: p.map(([x, y]) => [x, y, w] as const) });
const ritta = (x: number, y0 = 0, y1 = 1): Tratto => ({ taglio: "o", p: [[x, y0, w], [x, y1, w]] });
const piana = (x0: number, x1: number, y: number): Tratto => ({ taglio: "v", p: [[x0, y, w], [x1, y, w]] });
const A_: Lettera = { largo: 0.64, tratti: [{ taglio: "o", p: [[0.07, 0, 0.07], [0.32, 1, 0.07]] }, { taglio: "o", p: [[0.57, 0, 0.07], [0.32, 1, 0.07]] }, piana(0.15, 0.49, 0.3)] };
const O_: Lettera = { largo: 0.66, tratti: [giro(0.33, 0.5, 0.33, 0.51, 0.13, 0.12)] };
const PENNARELLO: Mano = {
  A: A_, O: O_,
  B: { largo: 0.56, tratti: [ritta(0.07), curva([0.07, 0.94], [0.32, 0.94], [0.45, 0.75], [0.32, 0.55], [0.07, 0.54]), curva([0.07, 0.54], [0.34, 0.53], [0.49, 0.3], [0.34, 0.06], [0.07, 0.06])] },
  C: { largo: 0.6, tratti: [giro(0.33, 0.5, 0.33, 0.51, 0.13, 0.12, 0.33, 1.17)] },
  E: { largo: 0.5, tratti: [ritta(0.07), piana(0.02, 0.48, 0.94), piana(0.02, 0.42, 0.52), piana(0.02, 0.48, 0.06)] },
  G: { largo: 0.66, tratti: [giro(0.33, 0.5, 0.33, 0.51, 0.13, 0.12, 0.3, 1.16), piana(0.34, 0.64, 0.46), ritta(0.59, 0.14, 0.5)] },
  H: { largo: 0.62, tratti: [ritta(0.07), ritta(0.55), piana(0.07, 0.55, 0.52)] },
  I: { largo: 0.14, tratti: [ritta(0.07)] },
  L: { largo: 0.46, tratti: [ritta(0.07), piana(0.02, 0.46, 0.06)] },
  N: { largo: 0.64, tratti: [ritta(0.07), ritta(0.57), { taglio: "o", p: [[0.08, 1, 0.075], [0.56, 0, 0.075]] }] },
  P: { largo: 0.54, tratti: [ritta(0.07), curva([0.07, 0.94], [0.33, 0.94], [0.47, 0.72], [0.33, 0.49], [0.07, 0.48])] },
  S: { largo: 0.54, tratti: [curva([0.46, 0.8], [0.29, 0.945], [0.1, 0.84], [0.12, 0.62], [0.29, 0.51], [0.45, 0.38], [0.44, 0.15], [0.26, 0.055], [0.07, 0.2])] },
  T: { largo: 0.54, tratti: [ritta(0.27), piana(0, 0.54, 0.94)] },
  "9": { largo: 0.54, tratti: [giro(0.27, 0.68, 0.26, 0.33, 0.12, 0.12), curva([0.47, 0.68], [0.45, 0.36], [0.33, 0.12], [0.13, 0.06])] },
};
export const MANI = { fiorita: FIORITA, bastoni: BASTONI, pennarello: PENNARELLO } as const;

export interface Riga {
  testo: string;
  mano: keyof typeof MANI;
  /** il centro della riga e il piede delle lettere (metri), quanto sono alte, quanto è larga tutta la riga */
  x: number;
  y: number;
  alta: number;
  larga: number;
  /** aria fra le lettere, in altezze */
  aria?: number;
  /** la riga segue un arco: quanto scendono i lati rispetto al centro (metri) */
  arco?: number;
}
/** I tratti di una riga, già al loro posto. Se una lettera non c'è, si ferma: una scritta sbagliata è peggio di nessuna. */
export function componi({ testo, mano, x, y, alta, larga, aria = 0.1, arco = 0 }: Riga): [P2, P2][][] {
  const G = [...testo].map((c) => {
    if (c === " ") return null;
    const g = (MANI[mano] as Mano)[c];
    if (!g) throw new Error(`insegne: la mano «${mano}» non sa scrivere «${c}»`);
    return g;
  });
  const lungo = G.reduce((s, g) => s + (g ? g.largo + aria : 0.32), -aria);
  const k = larga / lungo;
  let q = -lungo / 2;
  return G.flatMap((g) => {
    if (!g) { q += 0.32; return []; }
    const da = q;
    q += g.largo + aria;
    return g.tratti.map((t) => bordi(t).map((due) => due.map(([a, b]) => { const u = (da + a) * k; return [x + u, y + b * alta - arco * ((2 * u) / larga) ** 2] as const; }) as unknown as [P2, P2]));
  });
}
/** Stende i tratti su una superficie: `su` porta (x, y) nel posto, se non è il piano davanti. */
export function stendi(m: Maglia, T: readonly [P2, P2][][], z: number, modo: Modo, su?: (x: number, y: number) => readonly [number, number, number]): void {
  for (const t of T) m.foglio(1, t.length - 1, (u, v) => {
    const [x, y] = t[Math.round(v * (t.length - 1))][u < 0.5 ? 0 : 1];
    return su ? su(x, y) : [x, y, z];
  }, modo);
}
export const scrivi = (m: Maglia, r: Riga, z: number, col: Colore, con: Modo["con"], id = 0): void => stendi(m, componi(r), z, { con, id, col });

/** Il segno dei gelati, inventato: una lumaca che al posto del guscio porta una girella di panna. Largo circa 1, il centro in (0, 0). */
export const LUMACA: readonly [P2, P2][][] = [
  bordi({ p: Array.from({ length: 73 }, (_, i) => { const u = i / 72; const a = 0.2 + u * (TAU * 2.5 - 0.2); const r = 0.03 + 0.325 * u; return [0.06 + Math.sin(a) * r, 0.09 + Math.cos(a) * r * 0.95, 0.03 + 0.024 * u] as const; }), spezza: true }),
  bordi({ p: [[0.52, -0.36, 0.012], [0.32, -0.335, 0.042], [0, -0.325, 0.055], [-0.26, -0.31, 0.06], [-0.4, -0.2, 0.062], [-0.42, -0.02, 0.066], [-0.45, 0.08, 0.07]] }),
  bordi({ p: [[-0.42, 0.1, 0.02], [-0.37, 0.2, 0.018], [-0.34, 0.29, 0.032]] }),
  bordi({ p: [[-0.48, 0.1, 0.02], [-0.51, 0.19, 0.018], [-0.55, 0.26, 0.032]] }),
];
/** Il segno del caffè, inventato anche lui: una tazzina col manico e un filo di fumo a esse. */
export const TAZZINA: { tazza: readonly [P2, P2][][]; fumo: readonly [P2, P2][][] } = {
  tazza: [
    bordi({ taglio: "o", p: [[-0.04, -0.3, 0.14], [-0.04, -0.2, 0.22], [-0.04, 0.05, 0.27]] }),
    bordi({ p: [[0.19, 0.0, 0.03], [0.36, 0.0, 0.032], [0.37, -0.13, 0.032], [0.16, -0.17, 0.03]] }),
    bordi({ taglio: "v", p: [[-0.4, -0.38, 0.025], [0.36, -0.38, 0.025]] }),
  ],
  fumo: [bordi({ p: [[-0.1, 0.13, 0.012], [-0.02, 0.22, 0.04], [-0.1, 0.32, 0.045], [-0.02, 0.44, 0.012]] })],
};
