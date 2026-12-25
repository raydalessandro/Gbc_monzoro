// persone/testa.ts — la testa di un ragazzo o di un adulto: cranio, orecchie, capelli, barba, occhiali. Puro.
//
// Come motore/solido/persona/testa.ts si misura in mezze larghezze del viso (`U`), con lo zero in mezzo agli occhi: y in su,
// z in avanti, x verso la sua sinistra. Cambia la forma: il naso ha un dorso, la mascella un angolo, la fronte è più corta.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, type Modo, colore, mescola } from "../motore/solido/maglia";
import type { PosaPersona, Tratti } from "../motore/solido/persona/posa";
import type { Scheletro } from "../motore/solido/persona/scheletro";
import { type V3, croce, dopo, gira, giroY, giroZ, lungoLinea, lungoY, meno, morbida, per, piu, tra, unita } from "../motore/solido/vet";
import { BARBA, CAPELLI, CAPPELLO, LACCI, MONTATURA, ORECCHIE, SEGNO, VISIERA } from "./pezzi";
import type { Paesano } from "./scheda";

type Linea = readonly (readonly [number, number])[];
const MEZZO: Linea = [[-1.2, 0], [-1.185, 0.15], [-1.14, 0.3], [-1.05, 0.46], [-0.9, 0.64], [-0.7, 0.8], [-0.4, 0.92], [0, 0.98], [0.4, 1], [0.9, 0.9], [1.25, 0.58], [1.45, 0]];
const DAVANTI: Linea = [[-1.2, 0.42], [-1.185, 0.55], [-1.14, 0.68], [-1.05, 0.79], [-0.75, 0.88], [-0.4, 0.93], [0, 0.94], [0.2, 1], [0.5, 1.01], [0.9, 0.88], [1.25, 0.55], [1.45, 0]];
const DIETRO: Linea = [[-1.2, 0], [-1, 0.12], [-0.75, 0.45], [-0.4, 0.88], [0, 1.1], [0.4, 1.16], [0.9, 1], [1.25, 0.62], [1.45, 0]];
const colle = (y: number, c: number, l: number) => Math.exp(-(((y - c) / l) ** 2));

/** Il punto del viso a un certo giro `a` (0 davanti) e altezza `y`; `fuori` lo stacca dalla pelle. */
export function cranio(a: number, y: number, { lungo, zigomi, mascella, mento, naso }: Tratti, fuori = 0): V3 {
  const yy = y < 0 ? y * lungo : y;
  const w = lungoLinea(MEZZO, y) * (1 + zigomi * colle(y, -0.35, 0.3) + mascella * colle(y, -0.8, 0.24) + mento * colle(y, -1.12, 0.17));
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const x = Math.sign(s) * Math.abs(s) ** 0.87 * w;
  let z = Math.sign(c) * Math.abs(c) ** 0.87 * lungoLinea(c > 0 ? DAVANTI : DIETRO, y);
  if (c > 0 && !fuori) {
    // il naso: nasce fra gli occhi, il dorso scende dritto alla punta, e ai lati ci sono le ali
    const dorso = lungoLinea([[naso.y - 0.17, 0], [naso.y - 0.07, 0.72], [naso.y, 1], [naso.y * 0.45, 0.45 + 2 * naso.ponte], [0.02, 0.2 + 1.4 * naso.ponte], [0.24, 0]], yy);
    const largo = lungoLinea([[naso.y - 0.1, naso.largo], [naso.y, naso.largo * 0.86], [naso.y * 0.4, naso.largo * 0.56], [0.15, naso.largo * 0.6]], yy);
    z += naso.punta * dorso * Math.exp(-((x / largo) ** 2));
    z += 0.075 * Math.exp(-(((Math.abs(x) - naso.largo * 0.95) / 0.065) ** 2)) * colle(yy, naso.y - 0.05, 0.08);
    z -= 0.075 * Math.exp(-(((Math.abs(x) - 0.45) / 0.24) ** 2)) * colle(yy, 0.0, 0.2);
    z += 0.05 * Math.exp(-((x / 0.32) ** 2)) * colle(y, -0.76, 0.12);
    z += (0.03 + 0.5 * Math.max(0, zigomi)) * Math.exp(-(((Math.abs(x) - 0.6) / 0.22) ** 2)) * colle(y, -0.32, 0.2);
    z += 0.09 * Math.exp(-((x / 0.26) ** 2)) * colle(y, -1.04, 0.12);
  }
  if (!fuori) return [x, yy, z];
  const n = unita([x, 0.35 * (y < -0.7 ? (y + 0.7) * 3 : 0), z]);
  return piu([x, yy, z], per(n, fuori));
}

const CENTRO: V3 = [0, 0.3, -0.08];
const RAGGI: V3 = [1.1, 1.19, 1.14];
/** Sulla testa, nella direzione `d` dal centro; `fuori` la stacca. */
const cute = (d: V3, fuori: number): V3 => {
  const u = unita(d);
  // verso il basso il cranio si stringe
  const giu = 1 - 0.1 * clamp(-u[1] * 1.6);
  return [CENTRO[0] + u[0] * RAGGI[0] * (1 + fuori) * giu, CENTRO[1] + u[1] * RAGGI[1] * (1 + fuori), CENTRO[2] + u[2] * RAGGI[2] * (1 + fuori) * giu];
};
/** La direzione di chi sta al giro `a` e all'altezza `y`. */
const verso = (a: number, y: number): V3 => { const s = clamp((y - CENTRO[1]) / RAGGI[1], -0.98, 0.98); const c = Math.sqrt(1 - s * s); return [Math.sin(a) * c, s, Math.cos(a) * c]; };
const giroDi = (a: number) => Math.abs(((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI);

/**
 * Una ciocca: un nastro bombato che punto per punto guarda in fuori, così sta posata sulla testa e non ci affonda.
 * `Q`: i punti; `largo` e `alto` lungo la ciocca (0 radice … 1 punta).
 */
export function ciocca(m: Maglia, Q: readonly V3[], centro: V3, largo: (t: number) => number, alto: number, modo: Modo, seme = 0): void {
  const C = morbida(Q, 4) as unknown as V3[];
  const n = C.length - 1;
  const F = C.map((p, i) => {
    const lungo_ = unita(meno(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)]));
    const f0 = unita(meno(p, centro));
    const lato = unita(croce(lungo_, f0));
    return { p, lato, su: croce(lato, lungo_) };
  });
  m.foglio(6, n, (u, v) => {
    const { p, lato, su } = F[Math.round(v * n)];
    const x = u * 2 - 1;
    const w = largo(v);
    return piu(p, piu(per(lato, x * w), per(su, alto * (1 - 2 * x * x) * Math.min(1, w / (alto * 1.5 + 1e-6)))));
  }, modo, { riposo: (u, v) => [seme + u * 0.02, v * 0.12, seme * 1.7] });
}
export const punta = (w: number, dove = 0.45) => (t: number) => w * Math.max(0.14, t < dove ? lerp(0.35, 1, Math.sin((t / dove) * 1.571)) : Math.cos(((t - dove) / (1 - dove)) * 1.57) ** 0.7);

function tinte(P: Paesano): (u: number) => Colore {
  const c = colore(P.tinte.capelli);
  const s = mescola(c, [0.05, 0.03, 0.02], 0.35);
  return (u) => mescola(s, c, clamp(u));
}
/** L'attaccatura: alta sulla fronte, di più alle tempie se `stempiati`, poi la basetta, l'orecchio, la nuca. */
const attacco = (b: number, stempiati: number, basetta: number) => lungoLinea([[0, 0.86 + 0.08 * stempiati], [0.3, 0.88 + 0.14 * stempiati], [0.62, 0.8 + 0.34 * stempiati], [0.95, 0.5 + 0.22 * stempiati], [1.12, basetta + 0.08], [1.27, basetta], [1.42, 0.3], [1.7, 0.22], [1.9, -0.28], [2.3, -0.7], [Math.PI, -0.86]], b);

/** I capelli corti, pettinati indietro. */
function corti(m: Maglia, P: Paesano, U: number, da: number): void {
  const { stempiati = 0, folti = 1 } = P.testa;
  const r = dado(P.ciuffi);
  const col = tinte(P);
  const bianco = colore(P.testa.tempie ?? P.tinte.capelli);
  const biancoScuro = mescola(bianco, [0.12, 0.1, 0.09], 0.28);
  const orlo = (a: number) => attacco(giroDi(a), stempiati, -0.12);
  /** le tempie e la nuca sono più chiare della cima */
  const tinta = (d: V3, k: number): Colore => mescola(col(k), mescola(biancoScuro, bianco, k), clamp((0.86 - unita(d)[1]) * 1.9) * clamp((1.05 - unita(d)[2]) * 2.2));
  m.foglio(110, 18, (u, v) => { const a = u * TAU; return per(cute(tra(verso(a, orlo(a) + 0.05 * clamp((1.1 - giroDi(a)) * 4)), [0, 1, -0.25], v), 0.03 * folti * Math.min(1, v * 6)), U); }, { con: "capelli", id: da + CAPELLI, col: (u, v) => { const a = u * TAU; return tinta(tra(verso(a, orlo(a)), [0, 1, -0.25], v), 0.72); } }, { tondo: true, riposo: (u, v) => [u * 0.3, v * 0.12, 0] });
  // a file, dalla nuca verso la fronte: ogni ciocca copre la radice di quella dietro
  const NODO: V3 = [0, 0.55, -1];
  for (let fila = 7; fila >= 0; fila--) {
    const n = 66 - fila * 5;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.6 * r()) / n) * TAU;
      const d0 = tra(verso(a, orlo(a) + 0.02), [0.05 * Math.sin(a), 1, -0.3], clamp((fila + 0.5 * r()) / 8.4 - 0.03 * r()));
      // davanti e sopra vanno indietro; sui lati e dietro scendono
      const b = giroDi(a);
      const indietro = clamp((1.75 - b) * 1.6);
      const giu: V3 = [d0[0] * 1.05, d0[1] - 0.75, d0[2] - 0.25];
      const d1 = tra(d0, tra(giu, tra(d0, NODO, 0.62), indietro), lerp(1, 0.55, clamp((b - 0.8) * 2.5)));
      const Q = [0, 0.33, 0.66, 1].map((t) => {
        let d = tra(unita(d0), d1, t);
        const u = unita(d);
        // le punte in basso si fermano poco sotto l'attaccatura
        const minimo = verso(Math.atan2(u[0], u[2]), orlo(Math.atan2(u[0], u[2])) - 0.05)[1];
        if (u[1] < minimo) d = [u[0], minimo, u[2]];
        return per(cute(d, folti * (0.022 + 0.07 * Math.sin(Math.PI * (0.03 + 0.8 * t)) * (0.5 + indietro * 0.7)) + 0.006 * r()), U);
      });
      const k = 0.62 + 0.36 * r();
      ciocca(m, Q, per(CENTRO, U), punta(U * (0.075 + 0.03 * r())), U * 0.016, { con: "capelli", id: da + CAPELLI, col: (_u, v) => tinta(tra(d0, d1, v), k * lerp(0.75, 1.05, Math.sin(Math.PI * v))) }, i * 0.031 + fila);
    }
  }
}

/** I capelli lunghi raccolti: tirati indietro in una coda alta, con due ciocche che scappano ai lati del viso. */
function raccolti(m: Maglia, P: Paesano, U: number, da: number): void {
  const r = dado(P.ciuffi);
  const col = tinte(P);
  const orlo = (a: number) => attacco(giroDi(a), 0, 0.02);
  const K = unita([0, 0.42, -1]);
  const strada = (a: number, t: number, fuori: number): V3 => { const d0 = unita(verso(a, orlo(a) + 0.012 * Math.sin(a * 31))); return cute(tra(d0, K, t), fuori + 0.07 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * clamp(d0[1] + 0.75)); };
  m.foglio(120, 20, (u, v) => per(strada(u * TAU, v * 0.985, 0.012 * Math.min(1, v * 8)), U), { con: "capelli", id: da + CAPELLI, col: (_u, v) => col(0.45 + 0.2 * Math.sin(v * 3)) }, { tondo: true, riposo: (u, v) => [u * 0.4, v * 0.12, 0] });
  for (let i = 0; i < 132; i++) {
    const a = ((i + 0.5 * r()) / 132) * TAU;
    const [t0, f] = [i % 3 ? 0 : 0.12 + 0.25 * r(), 0.02 + 0.03 * r()];
    const Q = Array.from({ length: 7 }, (_, j) => { const t = lerp(t0, 0.98, j / 6); return per(strada(a + 0.05 * Math.sin(j + i), t, f), U); });
    const k = 0.45 + 0.6 * r();
    ciocca(m, Q, per(CENTRO, U), (t) => U * lerp(0.05 + 0.055 * Math.sin(Math.PI * clamp(t * 0.9 + 0.1)), 0.02, t * t) * Math.min(1, 0.3 + t * 5), U * 0.018, { con: "capelli", id: da + CAPELLI, col: (_u, v) => col(k * lerp(0.75, 1.05, Math.sin(Math.PI * v))) }, i * 0.037);
  }
  // i capelli corti sulla fronte che non stanno nella coda
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
    const [q, w] = [r(), 0.045 + 0.02 * r()];
    const base = cute(verso(s * (0.3 + 0.055 * i), 0.93 - 0.012 * i), 0.0);
    const lunga = lerp(1, 0.72, i / 4) + 0.12 * q;
    const Q: V3[] = [base, [s * (0.6 + 0.045 * i), 0.78, 0.96 - 0.02 * i], [s * (0.86 + 0.035 * i), 0.44, 0.8 - 0.03 * i], [s * (0.99 + 0.02 * i), 0.0, 0.6 - 0.05 * i], [s * (0.97 + 0.03 * i), -0.5 * lunga, 0.6 - 0.05 * i], [s * (0.86 + 0.05 * i), -1.02 * lunga, 0.66 - 0.05 * i]];
    ciocca(m, Q.map((p) => per(p, U)), per([0, 0, 0], U), (t) => U * w * lungoLinea([[0, 0.1], [0.12, 0.8], [0.3, 1.25], [0.75, 0.9], [1, 0.03]], t), U * 0.03, { con: "capelli", id: da + CAPELLI, col: (_u, v) => col(0.6 + 0.3 * q + 0.25 * Math.sin(v * 3)) }, i + s * 0.3);
  }
}
/** La coda: nasce dalla testa e pende a piombo, scostata dalla schiena; risponde all'aria. Nello spazio della persona. */
export function coda(m: Maglia, P: Paesano, S: Scheletro, posa: PosaPersona, da: number): void {
  const { U, H } = S;
  const r = dado(P.ciuffi + 3);
  const col = tinte(P);
  const L = (P.testa.lunghi ?? 0.2) * H;
  const K = unita([0, 0.42, -1]);
  const inTesta = (p: V3) => piu(S.testa.o, gira(S.testa.R, per(p, U)));
  const nodo = inTesta(cute(K, 0.02));
  const via = unita(gira(S.testa.R, [0, 0.62, -1]));
  const [vx, vz] = posa.vento ?? [0, 0];
  const onda = posa.onda ?? 0;
  // l'elastico
  m.dove(nodo, lungoY(via), () => m.tubo([[0, -0.02 * U, 0, 0.3 * U], [0, 0.07 * U, 0, 0.36 * U], [0, 0.16 * U, 0, 0.31 * U]], { con: "stoffa", id: da + LACCI, col: colore(P.tinte.maglia) }, { giro: 18, capi: false, rilievo: (u) => 1 + 0.06 * Math.sin(u * TAU * 7) }));
  const asse = (t: number): V3 => {
    const su = piu(nodo, per(via, 0.034 * H * Math.sin(Math.min(1, t * 2.6) * 1.571)));
    const c = clamp((t - 0.1) / 0.9);
    return piu(su, [0.006 * H * Math.sin(t * 5 + onda * 3) + vx * 0.05 * H * c * c, -L * c ** 1.25, -0.006 * H * Math.sin(t * 6) + vz * 0.04 * H * c * c]);
  };
  const grossa = (t: number) => H * lungoLinea([[0, 0.0105], [0.12, 0.018], [0.4, 0.024], [0.75, 0.018], [1, 0.003]], t);
  const T = Array.from({ length: 9 }, (_, i) => i / 8);
  const giro = (a: number, t: number, k: number): V3 => { const B = lungoY(meno(asse(Math.min(1, t + 0.05)), asse(Math.max(0, t - 0.05))), [0, 0.3, -1]); const g = grossa(t) * k; return piu(asse(t), piu(per(B[0], Math.sin(a) * g * 1.15), per(B[2], Math.cos(a) * g * 0.9))); };
  m.foglio(20, 24, (u, v) => giro(u * TAU, v, 0.86), { con: "capelli", id: da + CAPELLI, col: (u) => col(0.35 + 0.15 * Math.sin(u * 40)) }, { tondo: true, riposo: (u, v) => [u * 0.12, v * 0.3, 0] });
  for (let i = 0; i < 40; i++) {
    const a = ((i + 0.5 * r()) / 40) * TAU;
    const [corta, k, storta] = [0.8 + 0.26 * r(), 0.5 + 0.6 * r(), 0.7 * (r() - 0.5)];
    const Q = T.map((t) => giro(a + storta * t, t * corta, 0.98 + 0.08 * r() * t + (corta > 1 ? 0.5 * Math.max(0, t - 0.9) : 0)));
    ciocca(m, Q, asse(0.4), (t) => H * 0.0052 * lungoLinea([[0, 0.45], [0.35, 1.15], [0.8, 0.8], [1, 0.03]], t), U * 0.022, { con: "capelli", id: da + CAPELLI, col: (_u, v) => col(k * lerp(0.7, 1.1, Math.sin(Math.PI * v))) }, i * 0.05);
  }
}

function barba(m: Maglia, P: Paesano, U: number, da: number): void {
  const T = P.tratti as Tratti;
  const pelo = colore(P.testa.barba as string);
  const scura = mescola(pelo, [0.2, 0.15, 0.12], 0.3);
  const B = T.bocca;
  // fin dove sale: sotto il labbro in mezzo, ai canti della bocca raggiunge i baffi, poi corre bassa sulla guancia fino alla basetta
  const sopra = (b: number) => lungoLinea([[0, B.y - 0.17], [0.2, B.y - 0.15], [0.36, B.y + 0.12], [0.55, B.y + 0.1], [0.85, B.y + 0.2], [1.12, -0.26], [1.28, 0.06], [1.42, 0.08], [1.62, -0.42]], b);
  const largo = 1.62;
  const suY = (y: number) => (y < 0 ? y / T.lungo : y);
  const punto = (a: number, v: number, extra = 0): V3 => {
    const y = lerp(lungoLinea([[0, -1.19], [0.6, -1.17], [1, -1.09], [1.36, -0.93], [1.62, -0.66]], Math.abs(a)), suY(sopra(Math.abs(a))), v);
    const spesso = 0.1 * Math.sin(Math.PI * clamp(0.12 + 0.88 * (1 - v))) ** 0.7 * clamp((largo - Math.abs(a)) * 5 + 0.25);
    const p = cranio(a, y, T, 0.02 + spesso + extra);
    return [p[0], p[1] - 0.07 * (1 - v) * Math.cos(a), p[2]];
  };
  m.foglio(90, 18, (u, v) => per(punto(lerp(-largo, largo, u), v), U), { con: "capelli", id: da + BARBA, col: (u, v) => mescola(scura, pelo, clamp(0.35 + 0.65 * v + 0.15 * Math.sin(u * 70))) }, { riposo: (u, v) => [u * 0.2, v * 0.08, 5] });
  const r = dado(P.ciuffi + 9);
  for (let i = 0; i < 290; i++) {
    const a = lerp(-largo + 0.02, largo - 0.02, ((i * 0.618) % 1) * 0.98 + 0.02 * r());
    const v0 = [0.45, 0.6, 0.8, 0.99, 1][Math.floor(i / 58)] - 0.1 * r();
    const v1 = Math.max(-0.02, v0 - 0.42 - 0.25 * r());
    const Q = [0, 0.35, 0.7, 1].map((t, j) => per(punto(a * (1 - 0.1 * t), lerp(v0, v1, t), 0.012 + 0.03 * t + 0.004 * j * r()), U));
    const k = 0.6 + 0.42 * r();
    ciocca(m, Q, [0, -0.6 * U, -0.2 * U], punta(U * (0.045 + 0.02 * r())), U * 0.014, { con: "capelli", id: da + BARBA, col: (_u, w) => mescola(scura, pelo, k * lerp(0.8, 1.1, w)) }, i * 0.02);
  }
  // i baffi: due ali di ciocche che partono da sotto il naso
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    const h = i / 8;
    const Q = [0, 0.35, 0.7, 1].map((t, j) => {
      const a = s * lerp(0.02 + 0.03 * h, 0.44 + 0.05 * h, t);
      const y = lerp(T.naso.y - 0.15 - 0.13 * h, B.y + 0.09 - 0.16 * h, t ** 1.4);
      return [...per(piu(cranio(a, suY(y), T), [0, 0, 0.05 + 0.035 * Math.sin(Math.PI * t)]), U), U * [0.035, 0.055, 0.045, 0.006][j], U * 0.03];
    });
    m.tubo(Q, { con: "capelli", id: da + BARBA, col: mescola(scura, pelo, 0.5 + 0.5 * r()) }, { giro: 8, fitto: 3, capi: false, riposo: [i * 0.02, s, 9] });
  }
}

/** La barba che scende sul petto: un sacco di ciocche ondulate, larga come la mascella, che si apre e finisce sfilacciata. */
function barbaLunga(m: Maglia, P: Paesano, U: number, da: number): void {
  const T = P.tratti as Tratti;
  const L = P.testa.barbaLunga as number;
  const pelo = colore(P.testa.barba as string);
  const scura = mescola(pelo, [0.12, 0.06, 0.03], 0.42);
  const y0 = -0.92 * T.lungo;
  // il giro del sacco: `a` 0 davanti … π dietro; `t` 0 mascella … 1 punta
  const giro = (a: number, t: number, k = 1): V3 => {
    const w = lungoLinea([[-0.3, 0.74], [0, 0.82], [0.25, 0.86], [0.55, 0.78], [0.82, 0.6], [1, 0.38], [1.12, 0.22]], t) * k;
    const [avanti, indietro] = [lungoLinea([[0, 0.86], [0.3, 1.0], [0.7, 0.98], [1, 0.8]], t), lungoLinea([[0, 0.0], [0.4, 0.3], [1, 0.62]], t)];
    const [c, f] = [(avanti + indietro) / 2, ((avanti - indietro) / 2) * k];
    return [Math.sin(a) * w, y0 - L * t * (1 - 0.1 * Math.abs(Math.sin(a))), c + Math.cos(a) * f];
  };
  m.foglio(40, 16, (u, v) => per(giro(u * TAU, v * 0.93, 0.9), U), { con: "capelli", id: da + BARBA, col: (u, v) => mescola(scura, pelo, 0.35 + 0.2 * Math.sin(u * 60 + v * 3)) }, { tondo: true, riposo: (u, v) => [u * 0.3, v * 0.2, 5] });
  const r = dado(P.ciuffi + 21);
  for (let i = 0; i < 260; i++) {
    const a = ((i * 0.618) % 1) * TAU;
    const da_ = [-0.12, 0, 0.16, 0.34][i % 4] - 0.1 * r();
    const fino = Math.min(1.12, da_ + 0.66 + 0.4 * r());
    const [onda, fase, k] = [0.05 + 0.06 * r(), r() * TAU, 0.5 + 0.55 * r()];
    const Q = Array.from({ length: 7 }, (_, j) => { const t = lerp(da_, fino, j / 6); return per(giro(a + onda * Math.sin(j * 1.7 + fase), t, 0.97 + 0.06 * r()), U); });
    ciocca(m, Q, [0, (y0 - L * 0.4) * U, 0.5 * U], punta(U * (0.045 + 0.03 * r()), 0.3), U * 0.02, { con: "capelli", id: da + BARBA, col: (_u, v) => mescola(scura, pelo, k * lerp(1.05, 0.8, v)) }, i * 0.02 + 3);
  }
}

/** Il cappellino con la visiera piatta, calato fin quasi sulle ciglia. */
function cappello(m: Maglia, P: Paesano, U: number, da: number): void {
  const K = P.testa.cappello!;
  const [tela, chiara, bottone] = [colore(K.calotta), colore(K.visiera), colore(K.bottone)];
  // davanti l'orlo sta sulle ciglia, dietro scende sulla nuca
  const orlo = (a: number) => lerp(0.12, 0.38, (1 + Math.cos(a)) / 2);
  const calotta = (a: number, t: number, fuori = 0): V3 => {
    const q = t * 1.571;
    const g = Math.cos(q) ** 0.62;
    // davanti è dritta e alta, dietro cade tonda
    const y = lerp(orlo(a), 1.62, Math.sin(q) ** lerp(1.02, 0.92, (1 + Math.cos(a)) / 2));
    return [Math.sin(a) * (1.17 + fuori) * g, y + fuori * t, -0.06 + Math.cos(a) * (Math.cos(a) > 0 ? 1.13 : 1.24) * g * (1 + fuori)];
  };
  m.foglio(96, 28, (u, v) => { const a = u * TAU; return per(calotta(a, v * 0.995, -0.012 * Math.exp(-((((((a / TAU) * 6 + 0.5) % 1) - 0.5) / 0.05) ** 2))), U); }, { con: "stoffa", id: da + CAPPELLO, col: tela }, { tondo: true, riposo: (u, v) => [u * 0.4, v * 0.12, 0] });
  m.palla(per([0, 1.63, -0.06], U), [0.1 * U, 0.05 * U, 0.1 * U], { con: "liscio", id: da + SEGNO, col: bottone }, 14, 8);
  for (const a of [0.52, -0.52, 1.57, -1.57, 2.62, -2.62]) m.palla(per(calotta(a, 0.62, 0.01), U), [0.042 * U, 0.042 * U, 0.042 * U], { con: "liscio", id: da + SEGNO, col: bottone }, 10, 6);
  // la visiera: larga, piatta, appena curva; sopra, sotto e il bordo
  const lunga = (x: number) => 1.2 * Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 3));
  const visiera = (x: number, v: number, y: number): V3 => {
    const a = x * 1.28;
    const p = calotta(a, 0);
    const fine: V3 = [x * 1.32, 0.4 - 0.12 * x * x, p[2] + lunga(x)];
    const w = lerp(0, 1, v);
    return [lerp(p[0] * 0.97, fine[0], w), lerp(p[1], fine[1], w) + 0.05 + y, lerp(p[2] * 0.97, fine[2], w)];
  };
  const S = [[0, 0.03], [0.5, 0.03], [0.985, 0.03], [1, 0], [0.985, -0.03], [0.5, -0.03], [0, -0.03]] as const;
  m.foglio(48, 6, (u, v) => { const [w, y] = S[Math.round(v * 6)]; return per(visiera(lerp(1, -1, u), w, y), U); }, { con: "liscio", id: da + VISIERA, col: (_u, v) => (v > 0.6 ? mescola(chiara, [0.1, 0.08, 0.08], 0.45) : chiara) }, { riposo: (u, v) => [u * 0.2, v * 0.1, 7] });
  if (K.scritta) ricamo(m, K.scritta, colore("#fbf5e6"), da + CAPPELLO, U, (x, h, f) => {
    // `h` sta sopra l'orlo della visiera: la scritta ne segue la curva
    const a = x / 1.16;
    const t = Math.asin(clamp(h / (1.62 - orlo(a))) ** (1 / 0.97)) / 1.571;
    return calotta(a, t, f);
  });
}

/** Le lettere che il ricamo sa fare: larghezza e tratti, alte 1. */
const LETTERE: Record<string, { largo: number; tratti: Linea[] }> = {
  I: { largo: 0, tratti: [[[0, 0], [0, 1]]] },
  L: { largo: 0.28, tratti: [[[0, 1], [0, 0], [0.28, 0]]] },
  O: { largo: 0.42, tratti: [Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * TAU; const [c, d] = [Math.sin(a), Math.cos(a)]; return [0.21 + 0.21 * Math.sign(c) * Math.abs(c) ** 0.75, 0.5 + 0.5 * Math.sign(d) * Math.abs(d) ** 0.75] as const; })] },
  P: { largo: 0.36, tratti: [[[0, 0], [0, 1], [0.18, 1], [0.32, 0.93], [0.36, 0.74], [0.32, 0.55], [0.18, 0.48], [0, 0.48]]] },
};
/** Una scritta ricamata in rilievo, senza riga d'inchiostro attorno (ha il numero della tela), così si legge anche da lontano: ogni tratto è un cordone di filo mezzo affondato nella tela. `su` porta (x, altezza, stacco) sul cappellino. */
function ricamo(m: Maglia, testo: string, filo: Colore, id: number, U: number, su: (x: number, h: number, f: number) => V3): void {
  const [alta, base, grosso, aria] = [0.56, 0.23, 0.036, 0.215];
  const larghe = [...testo].map((c) => { const l = LETTERE[c]; if (!l) throw new Error(`il ricamo non sa fare la lettera ${c}`); return l.largo; });
  // ai lati la tela gira via e le lettere si stringono: lì ci vuole più aria
  const vuoti = larghe.slice(1).map((_, i) => aria + 0.13 * Math.abs((2 * i) / (testo.length - 2) - 1) ** 2);
  let x = -((larghe.reduce((a, b) => a + b, 0) + vuoti.reduce((a, b) => a + b, 0)) * alta) / 2;
  [...testo].forEach((c, i) => {
    for (const T of LETTERE[c].tratti) {
      // punti fitti, così il cordone segue la curva e gli angoli restano netti
      const Q = T.flatMap(([px, py], k) => { if (!k) return [[px, py]]; const [qx, qy] = T[k - 1]; const n = Math.max(1, Math.ceil(Math.hypot(px - qx, py - qy) / 0.09)); return Array.from({ length: n }, (_, j) => [lerp(qx, px, (j + 1) / n), lerp(qy, py, (j + 1) / n)]); });
      m.tubo(Q.map(([px, py]) => [...per(su(x + px * alta, base + py * alta, -0.012), U), grosso * U]), { con: "stoffa", id, col: (_u, v) => mescola(filo, [0.3, 0.25, 0.2], 0.12 * (0.5 + 0.5 * Math.sin(v * Q.length * 9))) }, { giro: 10, fitto: 1 });
    }
    x += (larghe[i] + (vuoti[i] ?? 0)) * alta;
  });
}
/** Le basette e i capelli che scappano da sotto il cappellino, dietro le orecchie, e si arricciano sul collo. */
function dietro(m: Maglia, P: Paesano, U: number, da: number): void {
  const r = dado(P.ciuffi + 5);
  const col = tinte(P);
  const L = P.testa.dietro as number;
  m.foglio(48, 8, (u, v) => { const a = lerp(1.45, TAU - 1.45, u); return per(cute(verso(a, lerp(0.3, -0.5, v)), 0.02), U); }, { con: "capelli", id: da + CAPELLI, col: col(0.35) }, { riposo: (u, v) => [u * 0.3, v * 0.1, 0] });
  for (let i = 0; i < 60; i++) {
    const a = lerp(1.62, TAU - 1.62, (i + 0.6 * r()) / 60);
    const b = giroDi(a);
    const lato = clamp((2.5 - b) * 1.4);
    const [lunga, riccio, k] = [L * (0.62 + 0.5 * r()), 0.08 + 0.26 * r(), 0.45 + 0.6 * r()];
    const su = cute(verso(a, 0.24), 0.03);
    const Q = [0, 0.25, 0.5, 0.72, 0.88, 1].map((t): V3 => {
      const f = 1 + 0.05 * Math.sin(t * 8 + i * 1.3) + 0.02 * lato + riccio * Math.max(0, t - 0.6) * 2.4;
      return per([su[0] * f * (1 - 0.1 * t), 0.24 - lunga * (t - 0.25 * Math.max(0, t - 0.75) * riccio * 8), su[2] * f + 0.1 * t], U);
    });
    ciocca(m, Q, per([0, -0.4, 0], U), punta(U * (0.075 + 0.04 * r()), 0.4), U * 0.022, { con: "capelli", id: da + CAPELLI, col: (_u, v) => col(k * lerp(0.75, 1.05, Math.sin(Math.PI * v))) }, i * 0.03);
  }
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) {
    const a = s * (1.1 + 0.03 * i);
    const Q = [0, 0.35, 0.7, 1].map((t) => per(cute(verso(a, lerp(0.36, -0.18, t)), 0.02), U));
    ciocca(m, Q, per(CENTRO, U), punta(U * 0.07), U * 0.015, { con: "capelli", id: da + CAPELLI, col: col(0.5 + 0.4 * r()) }, i);
  }
}

function occhiali(m: Maglia, P: Paesano, U: number, da: number): void {
  const modo: Modo = { con: "liscio", id: da + MONTATURA, col: colore(P.testa.occhiali as string) };
  const x0 = P.misure.occhi.x;
  const [w, h, z] = [0.35, 0.27, 1.08];
  const filo = (Q: V3[], g: number, capi = true) => m.tubo(Q.map((p) => [...per(p, U), g * U]), modo, { giro: 8, fitto: 3, capi });
  for (const s of [1, -1]) {
    const cerchio = Array.from({ length: 25 }, (_, i): V3 => {
      const a = (i / 24) * TAU;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const [x, y] = [Math.sign(c) * Math.abs(c) ** 0.72 * w, Math.sign(d) * Math.abs(d) ** 0.72 * h];
      return [s * (x0 + x), -0.03 + y, z - 0.16 * Math.max(0, (x0 + x - 0.45) / 0.4) ** 2];
    });
    filo(cerchio, 0.027, false);
    // le stanghette, fin dietro l'orecchio
    filo([[s * (x0 + w), 0.06, z - 0.15], [s * 1.04, 0.07, 0.62], [s * 1.1, 0.06, 0.1], [s * 1.12, 0.04, -0.24], [s * 1.08, -0.16, -0.4]], 0.026);
  }
  if (P.testa.nastro) m.tubo([[-0.085, 0.06], [-0.03, 0.075], [0.03, 0.075], [0.085, 0.06]].map(([x, y]) => [...per([x, y, z + 0.03], U), 0.07 * U, 0.055 * U]), { con: "liscio", id: da + LACCI, col: colore(P.testa.nastro) }, { giro: 10, fitto: 3 });
  filo([[-(x0 - w), 0.03, z], [-0.05, 0.075, z + 0.035], [0.05, 0.075, z + 0.035], [x0 - w, 0.03, z]], 0.028);
}

/** La testa senza i capelli lunghi, nello spazio della testa. */
export function testa(m: Maglia, P: Paesano, U: number, slot: number, da: number): void {
  m.segna(`viso${slot}`);
  const T = P.tratti as Tratti;
  m.dove([0, 0, 0], [[T.largo, 0, 0], [0, 1, 0], [0, 0, 1]], () => {
    const pelle = colore(P.tinte.pelle);
    const gote = colore(P.tinte.gote);
    const giro = (u: number) => u * TAU - 0.72 * Math.sin(u * TAU);
    const alto = (v: number) => 0.125 - 1.325 * Math.cos(Math.PI * v) * (1 - 0.2 * Math.sin(Math.PI * v) ** 2);
    m.foglio(96, 72, (u, v) => per(cranio(giro(u), alto(v), T), U), { con: "viso", id: 240 + slot, col: (u, v) => mescola(pelle, gote, 0.2 * clamp(-Math.cos(giro(u))) + 0.12 * clamp(-alto(v) - 0.8)) }, { tondo: true, riposo: (u, v) => cranio(giro(u), alto(v), T) });
    const O = T.orecchie;
    const ombra = mescola(gote, [0.42, 0.18, 0.1], 0.35);
    for (const s of [1, -1]) {
      const profilo: Linea = [[0, -0.1], [0.55, -0.13], [0.9, -0.08], [1, 0.02], [0.93, 0.085], [0.8, 0.08], [0.62, 0], [0.35, -0.045], [0, -0.05]];
      m.dove([s * 1.02 * U, O.y * U, -0.1 * U], dopo(giroY(s * O.fuori), giroZ(-s * 0.14)), () => {
        const k = U * O.grandi;
        m.tubo([[0.06, 0.29, 0.035, 0.004], [0.2, 0.2, 0.05, 0.022], [0.21, 0.02, 0.04, 0.026], [0.12, -0.13, 0.005, 0.024], [0, -0.16, -0.02, 0.02], [-0.07, -0.08, -0.03, 0.006]].map(([x, y, z, g]) => [-s * x * k, y * k, z * k, g * k]), { con: "liscio", id: da + ORECCHIE, col: mescola(pelle, ombra, 0.1) }, { giro: 7, fitto: 4 });
        m.foglio(24, 8, (u, v) => {
          const [q, z] = profilo[Math.round(v * 8)];
          const [x, y] = [Math.cos(u * TAU) * q * 0.3, Math.sin(u * TAU) * q * 0.45];
          return [x * (y < 0 ? 1 + 0.6 * y : 1) * k, y * k, z * k];
        }, { con: "liscio", id: da + ORECCHIE, col: (_u, v) => mescola(pelle, ombra, v > 0.7 ? 0.27 : v < 0.45 ? 0.16 : 0.05) }, { tondo: true });
      });
    }
    if (P.testa.cappello) { cappello(m, P, U, da); if (P.testa.dietro) dietro(m, P, U, da); }
    else if (P.testa.lunghi) raccolti(m, P, U, da);
    else corti(m, P, U, da);
    if (P.testa.barba) barba(m, P, U, da);
    if (P.testa.barbaLunga) barbaLunga(m, P, U, da);
    if (P.testa.occhiali) occhiali(m, P, U, da);
  });
}
