// luoghi/auto.ts — automobili parcheggiate, di quelle che si vedono in paese. Inventate: nessuna marca, targhe senza numeri. Puro.
//
// L'auto sta attorno al proprio zero: il muso verso +z, le ruote a terra. Si mette in un posto con `m.dove([x, 0, z], giroY(giro), () => auto(m, UTILITARIA))`.
// Usa cinque numeri di pezzo di fila a partire da `id` (150-189, vedi luogo.ts); due auto lontane possono avere gli stessi.

import { clamp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, mescola } from "../motore/solido/maglia";
import { type V3, lungoLinea, piu } from "../motore/solido/vet";

type Linea = readonly (readonly [number, number])[];
export interface Auto {
  col: Colore;
  lunga: number;
  larga: number;
  /** il profilo di sopra della carrozzeria, dal muso (0) alla coda (1): cofano, vita, baule */
  vita: Linea;
  /** i vetri: dove cominciano e finiscono in basso e in alto (0 muso, 1 coda), e a che altezza sta il tetto */
  vetri: { giu: readonly [number, number]; su: readonly [number, number]; tetto: number };
  /** i montanti fra i finestrini, sulla lunghezza (0…1) */
  montanti: readonly number[];
  /** dove stanno le ruote sulla lunghezza, e quanto sono grandi */
  ruote: readonly [number, number];
  raggio: number;
  /** le barre sul tetto */
  barre?: boolean;
}
/** Piccola, alta e squadrata. */
export const UTILITARIA: Auto = {
  col: [0.62, 0.66, 0.62], lunga: 3.55, larga: 1.56,
  vita: [[0, 0.66], [0.05, 0.78], [0.24, 0.92], [0.5, 0.94], [0.95, 0.95], [1, 0.88]],
  vetri: { giu: [0.22, 0.975], su: [0.37, 0.93], tetto: 1.5 }, montanti: [0.43, 0.66, 0.86], ruote: [0.17, 0.83], raggio: 0.28,
};
/** La familiare di qualcuno che lavora: lunga e bassa, le barre sul tetto. */
export const FAMILIARE: Auto = {
  col: [0.4, 0.13, 0.12], lunga: 4.5, larga: 1.72,
  vita: [[0, 0.58], [0.04, 0.72], [0.27, 0.9], [0.5, 0.92], [0.96, 0.94], [1, 0.84]],
  vetri: { giu: [0.25, 0.985], su: [0.42, 0.92], tetto: 1.43 }, montanti: [0.44, 0.62, 0.79], ruote: [0.18, 0.79], raggio: 0.31, barre: true,
};
/** Tre volumi, col baule. */
export const BERLINA: Auto = {
  col: [0.2, 0.25, 0.34], lunga: 4.35, larga: 1.7,
  vita: [[0, 0.58], [0.04, 0.72], [0.27, 0.88], [0.5, 0.9], [0.78, 0.94], [0.97, 0.93], [1, 0.82]],
  vetri: { giu: [0.25, 0.84], su: [0.42, 0.7], tetto: 1.4 }, montanti: [0.44, 0.6], ruote: [0.18, 0.79], raggio: 0.3,
};
/** Il furgone bianco. Ce n'è sempre uno. */
export const FURGONE: Auto = {
  col: [0.78, 0.78, 0.74], lunga: 4.7, larga: 1.84,
  vita: [[0, 0.7], [0.03, 0.86], [0.16, 1.06], [0.3, 1.1], [1, 1.1]],
  vetri: { giu: [0.14, 0.998], su: [0.28, 0.985], tetto: 1.96 }, montanti: [0.36], ruote: [0.18, 0.79], raggio: 0.32,
};

const NERA: Colore = [0.05, 0.05, 0.06];
const VETRO: Colore = [0.075, 0.09, 0.12];
const spigolo = (a: number, q: number): [number, number] => { const [s, c] = [Math.sin(a), Math.cos(a)]; return [Math.sign(s) * Math.abs(s) ** q, Math.sign(c) * Math.abs(c) ** q]; };

export function auto(m: Maglia, A: Auto, id = 173): void {
  const { lunga: L, larga: W, col, vetri: G } = A;
  const z = (s: number) => L * (0.5 - s);
  const w = W / 2;
  const [chiaro, scuro] = [mescola(col, [1, 0.96, 0.86], 0.3), mescola(col, NERA, 0.45)];
  // la carrozzeria: il muso e la coda si stringono e si arrotondano
  const largo = (s: number) => w * (1 - 0.13 * (1 - clamp(s / 0.09)) ** 2 - 0.09 * (1 - clamp((1 - s) / 0.06)) ** 2);
  // i primi e gli ultimi anelli chiudono il muso e la coda: due sono doppi, perché la faccia resti piatta
  const S = [0, 0, 0, 0, 0.012, 0.03, 0.05, 0.09, 0.14, 0.2, 0.26, 0.33, 0.42, 0.52, 0.62, 0.72, 0.8, 0.87, 0.93, 0.965, 0.985, 1, 1, 1, 1];
  const n = S.length - 1;
  m.foglio(48, n, (u, v) => {
    const j = Math.round(v * n);
    const s = S[j];
    const [x, y] = spigolo(-u * TAU, 0.42);
    const k = [0, 0.5, 0.93, 0.93][Math.min(j, n - j)] ?? 1;
    const [giu, su] = [0.2 + 0.05 * (s < 0.02 || s > 0.98 ? 1 : 0), lungoLinea(A.vita, s)];
    // la fiancata si gonfia a metà altezza
    return [x * largo(s) * k * (1 - 0.035 * y * y), (giu + su) / 2 + ((su - giu) / 2) * y * k, z(s)];
  }, { con: "liscio", id, col: (u, v) => { const y = Math.cos(u * TAU); return v < 3.5 / n || v > 1 - 3.5 / n ? col : y > 0.9 ? chiaro : y < -0.45 ? scuro : col; } }, { tondo: true });
  // i vetri, un corpo solo scuro; sopra, il tetto e i montanti di lamiera
  const alta = (h: number) => lungoLinea(A.vita, 0.5) - 0.05 + h * (G.tetto - 0.05 - lungoLinea(A.vita, 0.5));
  const giro = (h: number, u: number, fuori = 0): V3 => {
    const [a, b] = [G.giu[0] + (G.su[0] - G.giu[0]) * h, G.giu[1] + (G.su[1] - G.giu[1]) * h];
    const [x, q] = spigolo(u * TAU, 0.3);
    const dentro = A.vetri.tetto > 1.8 ? 0.06 : 0.17;
    return [x * (w * (0.95 - dentro * h) + fuori), alta(h), z((a + b) / 2) + q * (((b - a) / 2) * L + fuori)];
  };
  m.foglio(56, 8, (u, v) => giro(v, u), { con: "liscio", id: id + 1, col: (_u, v) => mescola(VETRO, [0.3, 0.29, 0.27], v ** 2 * 0.5) }, { tondo: true });
  m.foglio(56, 5, (u, v) => {
    const j = Math.round(v * 5);
    const [x, y, q] = giro([0.93, 0.97, 1, 1, 1, 1][j], u, [0.012, 0.018, 0.004, 0, 0, 0][j]);
    const k = [1, 1, 0.985, 0.9, 0.5, 0.001][j];
    const c = z((G.su[0] + G.su[1]) / 2);
    return [x * k, y + [0, 0, 0.035, 0.055, 0.075, 0.08][j], c + (q - c) * k];
  }, { con: "liscio", id, col: (_u, v) => (v > 0.3 ? chiaro : col) }, { tondo: true });
  for (const l of [1, -1]) {
    const angolo = (h: number, davanti: boolean): number[] => { const p = giro(h, (davanti ? 0.115 : 0.385) * 1); return [p[0] * l, p[1], p[2], 0.035]; };
    m.tubo([angolo(0, true), angolo(0.5, true), angolo(0.97, true)], { con: "liscio", id, col }, { giro: 8, fitto: 2 });
    m.tubo([angolo(0, false), angolo(0.5, false), angolo(0.97, false)], { con: "liscio", id, col }, { giro: 8, fitto: 2 });
    for (const s of A.montanti) m.tubo([0, 0.5, 0.97].map((h) => { const p = giro(h, 0.25); return [p[0] * l, p[1], z(s), 0.03]; }), { con: "liscio", id, col }, { giro: 8, fitto: 2 });
    // il furgone dietro è lamiera, non vetro
    if (G.tetto > 1.8) m.foglio(8, 6, (u, v) => { const p = giro(v * 0.95, 0.25); const s = 0.37 + 0.6 * (l > 0 ? u : 1 - u); return [(p[0] + 0.012) * l, p[1], z(s)]; }, { con: "liscio", id, col });
    if (A.barre) m.tubo([[l * w * 0.66, G.tetto + 0.09, z(G.su[0] + 0.05), 0.014], [l * w * 0.66, G.tetto + 0.1, z(G.su[1] - 0.04), 0.014]], { con: "liscio", id: id + 2, col: [0.3, 0.3, 0.3] }, { giro: 6 });
    // specchietti, maniglie, la riga della portiera
const sp: V3 = [l * (w + 0.075), lungoLinea(A.vita, 0.3) + 0.1, z(G.giu[0] + 0.1)];
    m.tubo([[l * w * 0.88, sp[1] - 0.09, sp[2], 0.022], [sp[0], sp[1] - 0.02, sp[2], 0.022]], { con: "liscio", id: id + 2, col: scuro }, { giro: 6 });
    m.palla(sp, [0.085, 0.065, 0.045], { con: "liscio", id: id + 2, col: scuro }, 12, 8);
    for (const s of A.montanti.slice(0, 2)) m.scatola([l * (w - 0.004), 0.78, z(s + 0.13)], [0.03, 0.025, 0.14], { con: "liscio", id: id + 2, col: scuro });
    // ruote: l'arco scuro, la gomma, il coprimozzo
    for (const s of A.ruote) {
      const R = A.raggio;
      const disco = (x: number, q: number, c: Colore, i: number) => m.foglio(28, 1, (u, v) => { const a = l * u * TAU; return [l * x, R + Math.cos(a) * q * (1 - v), z(s) - Math.sin(a) * q * (1 - v)]; }, { con: "liscio", id: i, col: c }, { tondo: true });
      disco(w + 0.003, R + 0.055, NERA, id + 3);
      m.tubo([[l * (w - 0.17), R, z(s), R], [l * (w + 0.012), R, z(s), R]], { con: "liscio", id: id + 3, col: [0.085, 0.085, 0.09] }, { giro: 28, capi: false });
      disco(w + 0.013, R, [0.085, 0.085, 0.09], id + 3);
      disco(w + 0.02, R * 0.62, [0.44, 0.44, 0.43], id + 4);
      disco(w + 0.024, R * 0.2, [0.2, 0.2, 0.2], id + 3);
    }
  }
  // davanti: fari, mascherina, targa. Dietro: fanali, targa, lunotto
  const [v0, v1] = [lungoLinea(A.vita, 0.03), lungoLinea(A.vita, 0.99)];
  const targa = (q: V3) => m.scatola(q, [0.5, 0.105, 0.02], { con: "liscio", id: id + 4, col: [0.72, 0.72, 0.68] });
  for (const l of [1, -1]) {
    m.palla(piu([0, v0 - 0.1, z(0.022)], [l * w * 0.66, 0, 0]), [w * 0.2, 0.068, 0.06], { con: "liscio", id: id + 4, col: [0.74, 0.72, 0.64] }, 16, 8);
    m.scatola([l * w * 0.8, v1 - 0.27, z(0.992)], [w * 0.17, 0.25, 0.05], { con: "liscio", id: id + 4, col: [0.5, 0.06, 0.05] });
  }
  m.scatola([0, v0 - 0.14, z(0.006)], [w * 0.8, 0.075, 0.03], { con: "liscio", id: id + 3, col: NERA });
  m.scatola([0, 0.24, z(0.002)], [w * 1.62, 0.14, 0.05], { con: "liscio", id: id + 2, col: scuro });
  m.scatola([0, 0.24, z(0.998)], [w * 1.66, 0.16, 0.05], { con: "liscio", id: id + 2, col: scuro });
  targa([0, 0.29, z(-0.008)]);
  targa([0, 0.52, z(1.003)]);
}
