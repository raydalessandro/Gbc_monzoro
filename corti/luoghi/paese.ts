// luoghi/paese.ts — Monzoro intera, di sera, da guardare dall'alto. I posti e le misure stanno in pianta.ts. Puro.
//
// Tutto si costruisce in metri e poi si rimpicciolisce di dieci volte (SCALA): nel motore la riga d'inchiostro, le ombre negli angoli e
// la grana sono tarate per pochi metri di distanza, e su un paese vero sparirebbero. In scala uno a dieci il paese resta disegnato.
// I lampioni sono decine e il motore ne accetta quattro: la loro luce si dipinge nei colori (`illumina`), con l'ombra delle case.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { chioma } from "../motore/solido/natura";
import { type Colore, type Maglia, PASSO, mescola } from "../motore/solido/maglia";
import type { Ora } from "../motore/solido/quadro";
import { type M3, type V3, giroY, giroZ, morbida, unita } from "../motore/solido/vet";
import { type Auto, BERLINA, FAMILIARE, FURGONE, UTILITARIA, auto } from "./auto";
import { arredo } from "./panchina";
import { ALBERI, BORGO, CALCIO, CAMPETTO, CAMPI, FABBRICHE, FOSSI, FURGONI, type Fabbrica, LUOGHI, type P2, PANCHINA_GIRO, PIOPPI, PRINCIPALE, SIEPI, SOSTE, SPIAZZI, STRADE, type Strada } from "./pianta";

export const SCALA = 0.1;
/** Il centro della pianta: lì sta lo zero del mondo. */
export const CENTRO: P2 = [230, 330];
/** Da metri sulla pianta (e in altezza) al mondo del motore. */
export const nelMondo = (x: number, y: number, z: number): V3 => [(x - CENTRO[0]) * SCALA, y * SCALA, (z - CENTRO[1]) * SCALA];
const PICCOLO: M3 = [[SCALA, 0, 0], [0, SCALA, 0], [0, 0, SCALA]];

/** L'ultima luce: il sole se n'è andato a ovest, resta un filo caldo all'orizzonte. */
export const SERA_TARDI: Ora = {
  sole: unita([-0.72, 0.52, 0.42]),
  luce: [0.46, 0.5, 0.76],
  ombra: [0.22, 0.25, 0.42],
  terra: [0.14, 0.14, 0.24],
  cielo: { alto: [0.035, 0.05, 0.14], basso: [0.62, 0.32, 0.2], nuvole: [0.3, 0.18, 0.22], quante: 0.45 },
  aria: { colore: [0.12, 0.11, 0.19], metri: 420 },
  alone: 0,
};
const NOTTE: Colore = [0.32, 0.35, 0.56];
const SODIO: Colore = [2.5, 1.5, 0.58];

const dentro = (P: readonly P2[], x: number, z: number): boolean => {
  let si = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) si = !si;
  return si;
};
const scatola2 = (P: readonly P2[]) => [Math.min(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))];

/** Una riga morbida fatta di punti a passo costante. */
export function cammino(P: readonly P2[], passo = 2): P2[] {
  const C = P.length > 2 ? morbida(P, 24) : P.map((p) => [...p]);
  const out: P2[] = [];
  let resto = 0;
  for (let i = 1; i < C.length; i++) {
    const [a, b] = [C[i - 1], C[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; resto <= l; resto += passo) out.push([lerp(a[0], b[0], resto / (l || 1)), lerp(a[1], b[1], resto / (l || 1))]);
    resto -= l;
  }
  out.push([C[C.length - 1][0], C[C.length - 1][1]]);
  return out;
}
/** Dov'è la principale a un certo tratto, da 0 (nord) a 1 (sud), e da che parte va. */
const CORSO = cammino(PRINCIPALE.P, 1);
/** Il giro del motorino: dalla provinciale svolta davanti alla panchina e tira dritto. */
const GIRO = cammino([[425, 396], [440, 445], [452, 482], [461, 512], [462, 526], [450, 534], [430, 542.5], [400, 555], [371, 568], [340, 585], [318, 596]], 1);
/** Quanti metri ha fatto quando passa davanti alla panchina. */
export const DAVANTI_ALLA_PANCHINA = GIRO.reduce((m, p, i) => (Math.hypot(p[0] - 431, p[1] - 542) < Math.hypot(GIRO[m][0] - 431, GIRO[m][1] - 542) ? i : m), 0);
function sulGiro(metri: number): { p: P2; yaw: number } {
  const i = clamp(Math.floor(metri), 1, GIRO.length - 3);
  const q = clamp(metri - i);
  const verso = (j: number): P2 => [GIRO[j + 1][0] - GIRO[j - 1][0], GIRO[j + 1][1] - GIRO[j - 1][1]];
  const [a, b, v, w] = [GIRO[i], GIRO[i + 1], verso(i), verso(i + 1)];
  return { p: [lerp(a[0], b[0], q), lerp(a[1], b[1], q)], yaw: Math.atan2(lerp(v[0], w[0], q), lerp(v[1], w[1], q)) };
}

export interface Lampione { x: number; y: number; z: number; forza: number; raggio: number; verso: number }
/** I lampioni: alternati sui due lati delle strade che li hanno, più quelli del campetto e della panchina. */
export function lampioni(): Lampione[] {
  const L: Lampione[] = [];
  for (const s of STRADE) {
    if (!s.luci) continue;
    const C = cammino(s.P, 1);
    for (let d = s.luci * 0.45, k = 0; d < C.length - 6; d += s.luci, k++) {
      const [a, b] = [C[Math.floor(d)], C[Math.floor(d) + 1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const lato = k % 2 ? 1 : -1;
      const [nx, nz] = [(-(b[1] - a[1]) / l) * lato, ((b[0] - a[0]) / l) * lato];
      const [x, z] = [a[0] + nx * (s.w / 2 + 0.8), a[1] + nz * (s.w / 2 + 0.8)];
      if (x < -30 || z < -30 || x > 500 || FABBRICHE.some((f) => dentroCasa(f, x, z, 0.6))) continue;
      if (L.some((q) => Math.hypot(q.x - x, q.z - z) < 24) || Math.hypot(x - LUOGHI.panchina.dove[0], z - LUOGHI.panchina.dove[1]) < 22) continue;
      L.push({ x, y: 7.2, z, forza: 1, raggio: 19, verso: Math.atan2(-nx, -nz) });
    }
  }
  return L;
}
/** I globi bianchi attorno al campetto. */
const GLOBI = (): V3[] => [[-18, 3.6, -11], [2, 3.6, -13.5], [18, 3.6, 11.5]].map(([a, y, b]) => { const [x, z] = giraPunto(a, b, CAMPETTO.giro); return [LUOGHI.campetto.dove[0] + x, y, LUOGHI.campetto.dove[1] + z]; });
const giraPunto = (a: number, b: number, g: number): P2 => [a * Math.cos(g) + b * Math.sin(g), -a * Math.sin(g) + b * Math.cos(g)];
/** Dalla panchina a dove sta davvero: `a` lungo la seduta, `b` in avanti. */
const daPanchina = (a: number, b: number): P2 => { const [x, z] = giraPunto(a, b, PANCHINA_GIRO); return [LUOGHI.panchina.dove[0] + x, LUOGHI.panchina.dove[1] + z]; };
/** Il lampione della panchina: basso, storto, lo stesso delle scene a terra (tettoia.ts). */
export const LAMPIONE_PANCHINA: V3 = [daPanchina(-1.31, -0.48)[0], 2.8, daPanchina(-1.31, -0.48)[1]];

/** Un punto rispetto a una casa: lungo il colmo e di lato. */
function rispetto(f: Fabbrica, x: number, z: number): { u: number; v: number; L: number } {
  const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
  const [ux, uz] = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L];
  const [dx, dz] = [x - (f.a[0] + f.b[0]) / 2, z - (f.a[1] + f.b[1]) / 2];
  return { u: dx * ux + dz * uz, v: -dx * uz + dz * ux, L };
}
export function dentroCasa(f: Fabbrica, x: number, z: number, piu = 0): boolean {
  const { u, v, L } = rispetto(f, x, z);
  return Math.abs(u) < L / 2 + piu && Math.abs(v) < f.w / 2 + piu;
}
const PENDE = 0.36;
/** Quanto è alto il tetto più alto sopra un punto (0 se non c'è niente). */
export function tettoSu(x: number, z: number, margine = 0.5): number {
  let h = 0;
  for (const f of FABBRICHE) {
    const { u, v, L } = rispetto(f, x, z);
    if (Math.abs(u) > L / 2 + margine || Math.abs(v) > f.w / 2 + margine) continue;
    h = Math.max(h, f.tetto === "piano" ? f.h + 0.5 : f.h + 0.3 + PENDE * Math.max(0, f.w / 2 - Math.abs(v)));
  }
  return h;
}

/** Se in quel punto c'è la chioma di un albero. */
export const nellaChioma = (x: number, y: number, z: number): boolean => ALBERI.some(([a, b, q]) => Math.abs(a - x) < q && Math.hypot(a - x, y - q * 1.25, b - z) < q * 0.85);

// ------------------------------------------------------------------ la terra --
const TERRA: Record<(typeof CAMPI)[number]["di"], Colore> = { stoppia: [0.6, 0.53, 0.38], grano: [0.55, 0.47, 0.36], prato: [0.2, 0.33, 0.17], scuro: [0.13, 0.23, 0.15] };
const GIRO_CAMPI = 0.33;
const caso2 = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const CASSE = CAMPI.map((c) => scatola2(c.P));
function tinta(x: number, z: number): Colore {
  const [lungo, lato] = [x * Math.sin(GIRO_CAMPI) + z * Math.cos(GIRO_CAMPI), x * Math.cos(GIRO_CAMPI) - z * Math.sin(GIRO_CAMPI)];
  const solchi = (di: keyof typeof TERRA, forte: number): Colore => {
    // i passaggi del trattore: larghi, storti di poco
    const q = lato + 1.6 * Math.sin(lungo * 0.021);
    const k = 1 + forte * (0.55 * Math.sin(q * 0.52) + 0.45 * Math.sin(q * 0.171 + 1) + 0.5 * (caso2(Math.floor(q / 11), 3) - 0.5));
    return TERRA[di].map((c) => c * k) as unknown as Colore;
  };
  for (const [i, c] of CAMPI.entries()) {
    const s = CASSE[i];
    if (x < s[0] || z < s[1] || x > s[2] || z > s[3] || !dentro(c.P, x, z)) continue;
    return solchi(c.di, c.di === "stoppia" || c.di === "grano" ? 0.13 : 0.07);
  }
  if (dentro(BORGO, x, z)) {
    const k = 0.5 + 0.5 * Math.sin(x * 0.19 + 2 * Math.sin(z * 0.13)) * Math.cos(z * 0.23);
    return mescola([0.23, 0.28, 0.16], [0.36, 0.33, 0.23], k * k * 0.7);
  }
  // più in là la pianura va avanti, a campi
  const riga = Math.floor(lungo / RIGA);
  return solchi(chiCresce(Math.floor((lato + sfalsa(riga)) / COLONNA), riga), 0.09);
}
/** I campi lontani: una scacchiera storta, girata come le strade. */
const [RIGA, COLONNA] = [260, 190];
const sfalsa = (riga: number) => 90 * caso2(riga, 1);
const chiCresce = (col: number, riga: number): keyof typeof TERRA => { const d = caso2(col, riga + 7); return d < 0.34 ? "prato" : d < 0.58 ? "scuro" : d < 0.8 ? "grano" : "stoppia"; };
/** Da (lungo, lato) alla pianta. */
const dalCampo = (lungo: number, lato: number): P2 => [lungo * Math.sin(GIRO_CAMPI) + lato * Math.cos(GIRO_CAMPI), lungo * Math.cos(GIRO_CAMPI) - lato * Math.sin(GIRO_CAMPI)];
/** Dove passano strade, spiazzi e campetto la terra sta sotto: così niente si accavalla. */
function scavo(): (x: number, z: number) => boolean {
  const giu = new Set<number>();
  const k = (x: number, z: number) => Math.round((x + 400) * 2) * 8192 + Math.round((z + 400) * 2);
  const buca = (x: number, z: number, r: number) => { for (let i = -Math.ceil(r * 2); i <= r * 2; i++) for (let j = -Math.ceil(r * 2); j <= r * 2; j++) if (i * i + j * j <= r * r * 4) giu.add(k(x + i / 2, z + j / 2)); };
  for (const s of STRADE) if (s.w > 3) for (const [x, z] of cammino(s.P, 1)) buca(x, z, s.w / 2 - 1.1);
  for (const [ax, az, bx, bz, w] of SPIAZZI) { const n = Math.ceil(Math.hypot(bx - ax, bz - az)); const l = Math.hypot(bx - ax, bz - az); for (let i = 1; i < n; i++) for (let q = -w / 2 + 1.5; q <= w / 2 - 1.5; q += 0.5) giu.add(k(lerp(ax, bx, i / n) - ((bz - az) / l) * q, lerp(az, bz, i / n) + ((bx - ax) / l) * q)); }
  const c = LUOGHI.campetto.dove;
  for (let a = -CAMPETTO.lungo / 2; a <= CAMPETTO.lungo / 2; a += 0.35) for (let b = -CAMPETTO.largo / 2; b <= CAMPETTO.largo / 2; b += 0.35) { const [x, z] = giraPunto(a, b, CAMPETTO.giro); giu.add(k(c[0] + x, c[1] + z)); }
  return (x, z) => giu.has(k(x, z));
}
function terra(m: Maglia): void {
  const pezzo = (x0: number, x1: number, z0: number, z1: number, passo: number, quota: (x: number, z: number) => number) => m.foglio(Math.round((x1 - x0) / passo), Math.round((z1 - z0) / passo), (u, v) => { const [x, z] = [lerp(x0, x1, u), lerp(z1, z0, v)]; return [x, quota(x, z), z]; }, { con: "terra", id: 0, col: (u, v) => tinta(lerp(x0, x1, u), lerp(z1, z0, v)) });
  const giu = scavo();
  const [X0, X1, Z0, Z1] = [-60, 520, -60, 700];
  pezzo(X0, X1, Z0, Z1, 1.25, (x, z) => (giu(x, z) ? -0.7 : 0));
  // attorno, fin dove arrivano i campi della pianta
  const [a, b, c, d] = [-320, 700, -280, 940];
  for (const [x0, x1, z0, z1] of [[a, X0, c, d], [X1, b, c, d], [X0, X1, c, Z0], [X0, X1, Z1, d]]) pezzo(x0, x1, z0, z1, 2, () => 0);
  // poi la pianura: ogni campo è un pezzo suo, coi bordi dritti, e fra l'uno e l'altro c'è un fosso scuro
  const r = dado(9);
  const bordo = (l0: number, c0: number, l1: number, c1: number, fitto: number) => {
    const n = Math.round(Math.hypot(l1 - l0, c1 - c0) / fitto);
    for (let i = 0; i < n; i++) {
      const [x, z] = dalCampo(lerp(l0, l1, (i + r()) / n), lerp(c0, c1, (i + r()) / n));
      if (x > a - 8 && x < b + 8 && z > c - 8 && z < d + 8) continue;
      const q = 3 + 3.5 * r();
      m.palla([x, q * 0.8, z], [q * 0.95, q * 1.1, q * 0.95], { con: "fronda", id: 0, col: (_u, v) => mescola([0.07, 0.11, 0.08], [0.17, 0.23, 0.13], v) }, 8, 6);
    }
  };
  // in fondo un tondo, non un quadrato: se no l'orizzonte fa l'angolo
  m.foglio(180, 24, (u, v) => { const q = 20000 * (1 - v) ** 2; return [CENTRO[0] + Math.sin(u * TAU) * q, -3, CENTRO[1] + Math.cos(u * TAU) * q]; }, { con: "terra", id: 0, col: [0.13, 0.15, 0.1] });
  for (let riga = -75; riga < 22; riga++) for (let col = -60; col < 62; col++) {
    const [l0, c0] = [riga * RIGA, col * COLONNA - sfalsa(riga)];
    const [mx, mz] = dalCampo(l0 + RIGA / 2, c0 + COLONNA / 2);
    const via = Math.hypot(mx - CENTRO[0], mz - CENTRO[1]);
    if (via > 13000) continue;
    const passo = via < 2500 ? 14 : 95;
    m.foglio(Math.ceil(COLONNA / passo), Math.ceil(RIGA / passo), (u, v) => { const [x, z] = dalCampo(l0 + RIGA - 1.6 - v * (RIGA - 3.2), c0 + 1.6 + u * (COLONNA - 3.2)); return [x, -1, z]; }, { con: "terra", id: 0, col: (u) => { const q = c0 + u * COLONNA; return TERRA[chiCresce(col, riga)].map((k) => k * (0.92 + 0.12 * Math.sin(q * 0.17) + 0.16 * (caso2(col, riga) - 0.5))) as unknown as Colore; } });
    if (via < 3400) { if (caso2(col, riga + 31) < 0.24) bordo(l0, c0, l0 + RIGA, c0, 11); if (caso2(col, riga + 57) < 0.2) bordo(l0, c0, l0, c0 + COLONNA, 11); }
  }
}

// ---------------------------------------------------------------- le strade --
const ASFALTO: Colore = [0.36, 0.36, 0.38];
function nastro(m: Maglia, C: readonly P2[], w: number, y: number, col: Colore | ((x: number, z: number, lato: number) => Colore), id: number, colonne = 4): void {
  const n = C.length - 1;
  const P = (u: number, v: number): V3 => {
    const i = Math.round(v * n);
    const [a, b] = [C[Math.max(0, i - 1)], C[Math.min(n, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const q = (u - 0.5) * w;
    return [C[i][0] - ((b[1] - a[1]) / l) * q, y, C[i][1] + ((b[0] - a[0]) / l) * q];
  };
  m.foglio(colonne, n, P, { con: "liscio", id, col: typeof col === "function" ? (u, v) => { const p = P(u, v); return col(p[0], p[2], u); } : col });
}
const usura = (x: number, z: number) => 0.92 + 0.1 * Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.23);
const piazza = (x: number, z: number): Colore => ASFALTO.map((c) => c * usura(x, z) * 1.06) as unknown as Colore;
function strade(m: Maglia): void {
  const una = (s: Strada, y: number) => {
    const di = s.di ?? "asfalto";
    const base: Colore = di === "asfalto" ? ASFALTO : di === "terra" ? [0.47, 0.41, 0.32] : [0.58, 0.53, 0.43];
    nastro(m, cammino(s.P), s.w, y, (x, z, u) => mescola(base.map((c) => c * usura(x, z)) as unknown as Colore, di === "asfalto" ? [0.52, 0.5, 0.45] : [0.28, 0.3, 0.2], Math.abs(u - 0.5) > 0.45 ? 0.55 : 0), di === "asfalto" ? 1 : 0, di === "vialetto" ? 2 : 6);
  };
  for (const s of STRADE) una(s, s.di === "terra" ? 0.1 : s.di === "vialetto" ? 0.12 : 0.16);
  for (const [ax, az, bx, bz, w] of SPIAZZI) nastro(m, cammino([[ax, az], [bx, bz]]), w, 0.14, piazza, 1, 8);
  for (const f of FOSSI) nastro(m, cammino(f, 4), 1.8, 0.09, [0.17, 0.19, 0.12], 0, 1);
  // il filo scuro fra un campo e l'altro
  for (const c of CAMPI) if (c !== CAMPI[CAMPI.length - 1]) nastro(m, cammino([...c.P, c.P[0]].flatMap((p, i, T) => (i ? Array.from({ length: 12 }, (_, k): P2 => [lerp(T[i - 1][0], p[0], (k + 1) / 12), lerp(T[i - 1][1], p[1], (k + 1) / 12)]) : [p])), 4), 1.7, 0.07, [0.17, 0.19, 0.12], 0, 1);
  // la mezzeria della principale, a tratti
  for (let i = 40; i < CORSO.length - 8; i += 9) nastro(m, CORSO.slice(i, i + 5), 0.22, 0.24, [0.72, 0.7, 0.62], 0, 1);
}

// ------------------------------------------------------------------ le case --
const COPPI: Record<Fabbrica["tinta"], Colore> = { cotto: [0.62, 0.36, 0.25], arancio: [0.76, 0.43, 0.25], bruno: [0.48, 0.33, 0.26], rosso: [0.6, 0.27, 0.22], grigio: [0.46, 0.47, 0.49], bianco: [0.86, 0.87, 0.88] };
const MURI: readonly Colore[] = [[0.8, 0.7, 0.52], [0.84, 0.76, 0.62], [0.77, 0.6, 0.42], [0.74, 0.55, 0.47], [0.82, 0.78, 0.68], [0.58, 0.33, 0.25]];
export const FINESTRA: Colore = [1, 0.74, 0.4];
export interface Finestra { p: V3; yaw: number; w: number; h: number }
/** Le finestre che si possono accendere, tutte. Poche lo sono: `accese` dice quali. */
const FINESTRE: Finestra[] = [];
function vetro(m: Maglia, f: Finestra, col: Colore, id: number, fuori = 0.07): void {
  m.dove(f.p, giroY(f.yaw), () => m.quadro([-f.w / 2, -f.h / 2, fuori], [f.w / 2, -f.h / 2, fuori], [f.w / 2, f.h / 2, fuori], [-f.w / 2, f.h / 2, fuori], { con: "luce", id, col }));
  // il telaio, davanti alla luce
  m.dove(f.p, giroY(f.yaw), () => { for (const [w, h, y] of [[0.07, f.h, -f.h / 2], [f.w, 0.06, 0.12]]) m.scatola([0, y, fuori + 0.02], [w, h, 0.03], { con: "liscio", id: 0, col: [0.2, 0.13, 0.1] }); });
}
function fabbrica(m: Maglia, f: Fabbrica, n: number): void {
  const r = dado(n * 13 + 5);
  const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
  const [cx, cz] = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2];
  const yaw = Math.atan2(-(f.b[1] - f.a[1]), f.b[0] - f.a[0]);
  const id = 10 + (n % 24) * 8;
  const muro = f.pilastri ? ([0.88, 0.78, 0.6] as Colore) : f.tetto === "piano" ? ([0.62, 0.62, 0.62] as Colore) : MURI[Math.floor(r() * MURI.length)];
  const [w, d, h] = [L, f.w, f.h];
  const su = f.tetto === "piano" ? 0 : PENDE * (d / 2);
  m.dove([cx, 0, cz], giroY(yaw), () => {
    const parete = (lungo: number, o: V3, g: number, timpano: boolean) => m.dove(o, giroY(g), () => {
      const nu = Math.max(2, Math.round(lungo / 2.4));
      const sporco = (v: number) => mescola(muro, [0.34, 0.3, 0.26], 0.35 * Math.exp(-v * 7));
      m.foglio(nu, 3, (u, v) => [(u - 0.5) * lungo, v * h, 0], { con: "liscio", id, col: (_u, v) => sporco(v) });
      if (timpano && su) m.foglio(6, 2, (u, v) => [(u - 0.5) * lungo, h + v * su * (1 - Math.abs(u - 0.5) * 2), 0], { con: "liscio", id, col: muro });
      if (f.tetto === "piano") return;
      const passo = 3.1;
      const quante = Math.floor((lungo - 1.6) / passo);
      const piani = Math.max(1, Math.floor(h / 2.75));
      for (let i = 0; i < quante; i++) for (let p = 0; p < piani; p++) {
        const x = (i - (quante - 1) / 2) * passo;
        const y = 1.65 + p * 2.8;
        if (r() < 0.12) continue;
        const scuri = r();
        const [fw, fh] = [0.95, 1.3];
        const verde: Colore = n % 3 ? [0.2, 0.26, 0.2] : [0.3, 0.2, 0.15];
        const piatto = (x0: number, x1: number, fuori: number, col: Colore, i_: number) => m.quadro([x0, y - fh / 2, fuori], [x1, y - fh / 2, fuori], [x1, y + fh / 2, fuori], [x0, y + fh / 2, fuori], { con: "liscio", id: i_, col });
        if (scuri < 0.42) piatto(x - fw / 2, x + fw / 2, 0.08, verde, id + 2); // chiusi: dormono
        else {
          piatto(x - fw / 2, x + fw / 2, 0.05, [0.07, 0.08, 0.12], id + 1);
          if (!f.pilastri) for (const k of [-1, 1]) piatto(x + k * 0.72 - 0.24, x + k * 0.72 + 0.24, 0.09, verde, id + 2);
          const [ax, az] = giraPunto(x, 0, g);
          const [bx, bz] = giraPunto(o[0] + ax, o[2] + az, yaw);
          FINESTRE.push({ p: [cx + bx, y, cz + bz], yaw: yaw + g, w: fw, h: fh });
        }
      }
    });
    parete(w, [0, 0, d / 2], 0, false);
    parete(w, [0, 0, -d / 2], Math.PI, false);
    parete(d, [w / 2, 0, 0], Math.PI / 2, true);
    parete(d, [-w / 2, 0, 0], -Math.PI / 2, true);
    const col = COPPI[f.tinta];
    if (f.tetto === "piano") {
      m.foglio(Math.ceil(w / 3), Math.ceil(d / 3), (u, v) => [(u - 0.5) * (w + 0.3), h + 0.35, (0.5 - v) * (d + 0.3)], { con: "liscio", id: id + 3, col: (u) => mescola(col, [0.3, 0.3, 0.33], Math.floor(u * (w / 5)) % 2 ? 0.1 : 0.02) });
      for (const s of [1, -1]) { m.scatola([0, h - 0.05, s * (d / 2 + 0.05)], [w + 0.5, 0.6, 0.3], { con: "liscio", id: id + 4, col: mescola(col, [0.3, 0.3, 0.33], 0.4) }, 6); m.scatola([s * (w / 2 + 0.05), h - 0.05, 0], [0.3, 0.6, d + 0.4], { con: "liscio", id: id + 4, col: mescola(col, [0.3, 0.3, 0.33], 0.4) }, 4); }
      for (let i = 0; i < 3; i++) m.scatola([(r() - 0.5) * w * 0.7, h + 0.3, (r() - 0.5) * d * 0.6], [1.6, 0.9, 1.2], { con: "liscio", id: id + 5, col: [0.5, 0.52, 0.54] });
      return;
    }
    const sporge = f.pilastri ? 1.9 : 0.65;
    const X = w / 2 + (f.pilastri ? 1.2 : 0.45);
    const k = r() * 40;
    for (const s of [1, -1]) {
      const giu = PENDE * sporge;
      const P = (u: number, v: number): V3 => [s * (u - 0.5) * 2 * X, lerp(h + 0.12 - giu, h + 0.12 + su, v) - 0.12 * Math.sin(u * Math.PI) * v, s * (d / 2 + sporge) * (1 - v)];
      m.foglio(Math.ceil(w / 2.2), 4, P, { con: "tetto", id: id + 3, col: (u, v) => mescola(col, [0.34, 0.24, 0.2], 0.3 * (0.5 + 0.5 * Math.sin(u * w * 0.5 + k) * Math.cos(v * 4 + k))) }, { riposo: (u, v) => [u * w * 0.62 + k, v * d * 0.4, 0] });
      // lo spessore della gronda
      m.foglio(Math.ceil(w / 4), 1, (u, v) => { const p = P(u, 0); return [p[0], p[1] - 0.24 * (1 - v), p[2] + s * 0.02]; }, { con: "liscio", id: id + 4, col: [0.26, 0.19, 0.16] });
      for (const e of [0, 1]) m.foglio(2, 1, (u, v) => { const p = P(e, e ? u : 1 - u); return [p[0], p[1] - 0.26 * (1 - v), p[2]]; }, { con: "liscio", id: id + 4, col: [0.26, 0.19, 0.16] });
    }
    // il colmo, e i comignoli
    m.tubo([[-X, h + 0.14 + su, 0, 0.17], [0, h + 0.03 + su, 0, 0.17], [X, h + 0.14 + su, 0, 0.17]], { con: "liscio", id: id + 5, col: mescola(col, [0.8, 0.55, 0.4], 0.25) }, { giro: 6, fitto: 3 });
    for (let i = 0; i < Math.max(1, Math.round(w / 13)); i++) {
      const [x, q] = [(r() - 0.5) * w * 0.86, (r() < 0.5 ? -1 : 1) * d * (0.1 + 0.16 * r())];
      const y = h + su - PENDE * Math.abs(q) - 0.2;
      m.scatola([x, y, q], [0.75, 1.5, 0.6], { con: "liscio", id: id + 6, col: mescola(muro, [0.55, 0.32, 0.24], 0.6) });
      m.scatola([x, y + 1.5, q], [1, 0.16, 0.85], { con: "liscio", id: id + 7, col: [0.4, 0.26, 0.2] });
    }
    if (f.pilastri) for (const s of [1, -1]) for (let i = 0; i < 5; i++) m.scatola([lerp(-w / 2 + 0.4, w / 2 - 0.4, i / 4), 0, s * (d / 2 + 1.2)], [0.9, h - 0.8, 0.9], { con: "liscio", id: id + 6, col: [0.66, 0.36, 0.24] }, 2);
  });
}

// ------------------------------------------------------------- alberi, siepi --
/** Una macchia di verde: bitorzoluta, coi tocchi grandi come foglie vere anche se il paese è in scala. */
function cespo(m: Maglia, c: V3, R: V3, col: (v: number) => Colore, k: number, nu = 9, nv = 6): void {
  const punto = (u: number, v: number): V3 => {
    const [a, b] = [u * TAU, (v - 0.5) * Math.PI];
    const q = 1 + 0.09 * Math.sin(a * 3 + k) * Math.cos(b * 2) + 0.06 * Math.sin(a * 5 + b * 4 + k * 2);
    return [c[0] + Math.sin(a) * Math.cos(b) * R[0] * q, c[1] + Math.sin(b) * R[1] * q, c[2] + Math.cos(a) * Math.cos(b) * R[2] * q];
  };
  m.foglio(nu, nv, punto, { con: "fronda", id: 0, col: (_u, v) => col(v) }, { tondo: true, riposo: (u, v) => punto(u, v).map((x) => x / 0.42) as unknown as V3 });
}
function albero(m: Maglia, x: number, z: number, q: number, r: () => number, vicino: boolean): void {
  const verde = mescola([0.17, 0.27, 0.13], [0.3, 0.34, 0.16], r());
  m.tubo([[x, 0, z, 0.3], [x, q * 0.8, z, 0.2]], { con: "legno", id: 0, col: [0.26, 0.2, 0.15] }, { giro: 6, capi: false });
  const masse = q > 4.5 ? 5 : 3;
  for (let i = 0; i < masse; i++) {
    const a = (i / masse) * TAU + r() * 2;
    const via = i ? q * 0.42 : 0;
    const g = q * (i ? 0.62 : 0.78);
    const c: V3 = [x + Math.sin(a) * via, q * (i ? 0.95 : 1.3) + r() * q * 0.15, z + Math.cos(a) * via];
    // dove la camera arriva si vedono le foglie; altrove basta la massa
    if (vicino) chioma(m, c, [g, g * 0.82, g], verde, dado(Math.round(x * 7 + z * 13 + i)), { foglie: 420, grande: 0.42, sotto: 0.8 });
    else cespo(m, c, [g, g * 0.82, g], (v) => mescola([0.09, 0.14, 0.1], verde, clamp(v * 1.5 - 0.1)), x + i, 16, 10);
  }
}
function verde(m: Maglia, arrivo: P2): void {
  const vicino = (x: number, z: number) => Math.hypot(x - arrivo[0], z - arrivo[1]) < 45;
  const r = dado(77);
  for (const [x, z, q] of ALBERI) if (!FABBRICHE.some((f) => dentroCasa(f, x, z, 0.5))) albero(m, x, z, q, r, vicino(x, z));
  for (const [ax, az, bx, bz, n] of PIOPPI) for (let i = 0; i < n; i++) {
    const [x, z, h] = [lerp(ax, bx, i / (n - 1)) + r() - 0.5, lerp(az, bz, i / (n - 1)) + r() - 0.5, 15 + 4 * r()];
    m.foglio(12, 12, (u, v) => { const g = 1.75 * Math.sin(Math.PI * v ** 0.72) ** 0.8 * (1 + 0.12 * Math.sin(v * 19 + i)); return [x + Math.sin(u * TAU) * g, 0.8 + v * h, z + Math.cos(u * TAU) * g]; }, { con: "fronda", id: 0, col: (_u, v) => mescola([0.08, 0.13, 0.09], [0.22, 0.31, 0.15], v) }, { tondo: true });
  }
  for (const s of SIEPI) for (const [x, z] of cammino(s, 1.5)) cespo(m, [x + 0.3 * (r() - 0.5), 0.7, z + 0.3 * (r() - 0.5)], [1.05, 0.95 + 0.25 * r(), 0.95], (v) => mescola([0.08, 0.12, 0.08], [0.2, 0.28, 0.14], v), x, ...(vicino(x, z) ? [20, 12] : [9, 6]));
  // cespugli negli orti
  for (let i = 0, fatti = 0; i < 4000 && fatti < 330; i++) {
    const [x, z] = [lerp(0, 460, r()), lerp(0, 640, r())];
    if (!dentro(BORGO, x, z) || CAMPI.some((c) => dentro(c.P, x, z)) || tettoSu(x, z, 1.6) || occupato(x, z)) continue;
    fatti++;
    const q = 0.7 + 1.1 * r();
    cespo(m, [x, q * 0.6, z], [q, q * 0.85, q], (v) => mescola([0.08, 0.13, 0.08], [0.24, 0.31, 0.15], v), x, ...(vicino(x, z) ? [20, 12] : [9, 6]));
  }
}
let vie: { P: P2[]; w: number }[] | null = null;
/** Se lì c'è già una strada, uno spiazzo, il campetto o la panchina. */
export function occupato(x: number, z: number): boolean {
  vie ??= [...STRADE.map((s) => ({ P: cammino(s.P, 3), w: s.w })), ...SPIAZZI.map(([ax, az, bx, bz, w]) => ({ P: cammino([[ax, az], [bx, bz]], 3), w }))];
  const c = LUOGHI.campetto.dove;
  return vie.some((s) => s.P.some(([a, b]) => Math.hypot(a - x, b - z) < s.w / 2 + 2)) || Math.hypot(x - c[0], z - c[1]) < 20 || Math.hypot(x - LUOGHI.panchina.dove[0], z - LUOGHI.panchina.dove[1]) < 9;
}

// ------------------------------------------------------------------ le cose --
const VERNICI: readonly Colore[] = [[0.6, 0.6, 0.59], [0.7, 0.7, 0.67], [0.2, 0.22, 0.26], [0.42, 0.44, 0.48], [0.4, 0.13, 0.12], [0.16, 0.24, 0.4], [0.62, 0.6, 0.52], [0.12, 0.12, 0.14], [0.24, 0.34, 0.33]];
/** Un'auto ferma, con sotto la sua ombra che sfuma nell'asfalto. */
function ferma(m: Maglia, x: number, z: number, yaw: number, A: Auto, y = 0.17): void {
  m.dove([x, y, z], giroY(yaw), () => {
    const [a, b] = [A.larga / 2, A.lunga / 2];
    m.foglio(14, 18, (u, v) => [lerp(-a - 0.5, a + 0.5, u), 0.006, lerp(b + 0.5, -b - 0.5, v)], { con: "liscio", id: 1, col: (u, v) => mescola([0.06, 0.06, 0.08], ASFALTO, clamp(Math.max(0, Math.abs(u - 0.5) * (2 * a + 1) - a + 0.12, Math.abs(v - 0.5) * (2 * b + 1) - b + 0.12) / 0.6) ** 0.7) });
    auto(m, A, 173);
  });
}
function soste(m: Maglia): void {
  const r = dado(31);
  const tipi = [UTILITARIA, UTILITARIA, FAMILIARE, BERLINA];
  for (const [ax, az, bx, bz, n, traverso] of SOSTE) for (let i = 0; i < n; i++) {
    if (r() < 0.14) continue;
    const u = (i + 0.5) / n;
    ferma(m, lerp(ax, bx, u) + 0.3 * (r() - 0.5), lerp(az, bz, u) + 0.3 * (r() - 0.5), Math.atan2(bx - ax, bz - az) + (traverso ? Math.PI / 2 : 0) + 0.06 * (r() - 0.5) + (r() < 0.4 ? Math.PI : 0), { ...tipi[Math.floor(r() * tipi.length)], col: VERNICI[Math.floor(r() * VERNICI.length)] });
  }
  for (const [x, z] of FURGONI) ferma(m, x, z, 0.33, FURGONE);
}
const FERRO: Colore = [0.17, 0.2, 0.2];
function pali(m: Maglia, L: readonly Lampione[]): void {
  for (const l of L) {
    const [s, c] = [Math.sin(l.verso), Math.cos(l.verso)];
    m.tubo([[l.x, 0, l.z, 0.12], [l.x, 6.6, l.z, 0.08]], { con: "liscio", id: 0, col: FERRO }, { giro: 6 });
    m.tubo([[l.x, 6.55, l.z, 0.07], [l.x + s * 0.5, 7.2, l.z + c * 0.5, 0.06], [l.x + s * 1.5, 7.35, l.z + c * 1.5, 0.06]], { con: "liscio", id: 0, col: FERRO }, { giro: 6, fitto: 3 });
    m.palla([l.x + s * 1.7, 7.35, l.z + c * 1.7], [0.42, 0.16, 0.42], { con: "liscio", id: 0, col: FERRO }, 10, 6);
    m.palla([l.x + s * 1.7, 7.22, l.z + c * 1.7], [0.36, 0.16, 0.36], { con: "luce", id: 0, col: [1, 0.8, 0.45] }, 10, 6);
  }
}
/** Una riga dipinta per terra. */
const riga = (m: Maglia, P: readonly P2[], w: number, y: number, col: Colore = [0.88, 0.88, 0.84]) => nastro(m, P, w, y, col, 0, 1);
const cerchio = (r: number, da = 0, a = TAU, n = 28): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => [Math.sin(lerp(da, a, i / n)) * r, Math.cos(lerp(da, a, i / n)) * r]);
const sposta = (P: readonly P2[], x: number, z: number): P2[] => P.map(([a, b]) => [a + x, b + z]);
function porta(m: Maglia, x: number, z: number, yaw: number, larga: number, alta: number, spesso: number): void {
  m.dove([x, 0, z], giroY(yaw), () => {
    const bianco = { con: "liscio" as const, id: 224, col: [0.88, 0.88, 0.86] as Colore };
    for (const s of [-1, 1]) { m.tubo([[s * larga / 2, 0, 0, spesso], [s * larga / 2, alta, 0, spesso]], bianco, { giro: 6 }); m.tubo([[s * larga / 2, alta, 0, spesso * 0.7], [s * larga / 2, 0, -1.3, spesso * 0.7]], bianco, { giro: 5 }); }
    m.tubo([[-larga / 2, alta, 0, spesso], [larga / 2, alta, 0, spesso]], bianco, { giro: 6 });
  });
}
/** Il campetto della foto: due campi verdi, il bordo azzurro, le righe bianche, le porte, lo scivolo, i globi. */
function campetto(m: Maglia): void {
  const [cx, cz] = LUOGHI.campetto.dove;
  const { lungo: L, largo: W, giro } = CAMPETTO;
  m.dove([cx, 0, cz], giroY(giro), () => {
    const telo = (x0: number, x1: number, z0: number, z1: number, y: number, col: Colore, id: number) => m.foglio(Math.round((x1 - x0) / 1.5), Math.round((z1 - z0) / 1.5), (u, v) => [lerp(x0, x1, u), y, lerp(z1, z0, v)], { con: "liscio", id, col });
    telo(-L / 2, L / 2, -W / 2, W / 2, 0.14, [0.08, 0.3, 0.72], 223);
    const [a, b, c] = [-L / 2 + 1.6, 4.6, L / 2 - 1.6];
    const e = W / 2 - 1.6;
    telo(a, b, -e, e, 0.2, [0.17, 0.42, 0.2], 225);
    telo(b + 1, c, -e, e, 0.2, [0.17, 0.42, 0.2], 225);
    const quadro = (x0: number, x1: number, z0: number, z1: number) => riga(m, [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], 0.16, 0.26);
    for (const [x0, x1] of [[a, b], [b + 1, c]]) for (const [p, q] of [[[x0, -e], [x1, -e]], [[x1, -e], [x1, e]], [[x1, e], [x0, e]], [[x0, e], [x0, -e]]] as [P2, P2][]) riga(m, [p, q], 0.18, 0.26);
    const mezzo = (a + b) / 2;
    riga(m, [[mezzo, -e], [mezzo, e]], 0.16, 0.26);
    riga(m, sposta(cerchio(2.4), mezzo, 0), 0.16, 0.27);
    riga(m, sposta(cerchio(4.2, 0, Math.PI), a, 0), 0.16, 0.26);
    riga(m, sposta(cerchio(4.2, Math.PI, TAU), b, 0), 0.16, 0.26);
    quadro(b + 1, b + 5, -2, 2);
    riga(m, sposta(cerchio(1.6), b + 5, 0), 0.14, 0.27);
    porta(m, a - 0.1, 0, Math.PI / 2, 3, 2, 0.07);
    porta(m, b + 0.1, 0, -Math.PI / 2, 3, 2, 0.07);
    // il canestro
    m.tubo([[c + 0.5, 0, 0, 0.09], [c + 0.5, 2.9, 0, 0.09], [c - 0.5, 3.3, 0, 0.07]], { con: "liscio", id: 224, col: [0.1, 0.35, 0.75] }, { giro: 6 });
    m.scatola([c - 0.55, 2.9, 0], [0.08, 1.05, 1.6], { con: "liscio", id: 226, col: [0.88, 0.88, 0.88] });
    // la casetta coi due scivoli, come in luoghi/campetto.ts ma con meno pezzi: qui si vede solo dall'alto. Gli scivoli scendono verso +z
    m.dove([8.5, 0, -W / 2 - 4], giroY(0.4), () => {
      const torre = (x: number, z: number, largo: number, piano: number, gronda: number, tetto: Colore, pista: Colore, id: number) => {
        const legno = { con: "legno", id, col: [0.45, 0.33, 0.22] as Colore } as const;
        const [z0, z1, xs] = [z - 0.6, z + 0.6, largo / 2];
        for (const s of [-1, 1]) for (const q of [z0, z1]) m.tubo([[x + s * xs, 0, q, 0.06], [x + s * xs, gronda, q, 0.06]], legno, { giro: 6 });
        m.scatola([x, piano - 0.08, z], [largo, 0.08, 1.2], legno);
        m.scatola([x, 0.1, z0], [largo, piano + 0.4, 0.05], { con: "liscio", id: id + 1, col: [0.1, 0.24, 0.6] });
        // il tetto a capanna: le due falde e i due timpani, col colmo lungo z
        const [l, su, f0, f1] = [xs + 0.25, 0.48, z0 - 0.2, z1 + 0.2];
        const falda = { con: "legno", id: id + 2, col: tetto } as const;
        m.quadro([x + l, gronda, f1], [x + l, gronda, f0], [x, gronda + su, f0], [x, gronda + su, f1], falda);
        m.quadro([x - l, gronda, f0], [x - l, gronda, f1], [x, gronda + su, f1], [x, gronda + su, f0], falda);
        m.quadro([x - l, gronda, f1], [x + l, gronda, f1], [x, gronda + su, f1], [x, gronda + su, f1], falda);
        m.quadro([x + l, gronda, f0], [x - l, gronda, f0], [x, gronda + su, f0], [x, gronda + su, f0], falda);
        // la pista, coi bordi alti, e il piede che la regge in fondo
        const [w, giu] = [0.3, z1 + piano * 1.65];
        const colore = { con: "liscio", id: id + 3, col: pista } as const;
        m.quadro([x - w, 0.28, giu], [x + w, 0.28, giu], [x + w, piano, z1], [x - w, piano, z1], colore);
        for (const s of [-1, 1]) m.tubo([[x + s * w, piano + 0.1, z1, 0.06], [x + s * w, 0.36, giu, 0.06]], colore, { giro: 6 });
        m.scatola([x, 0, giu - 0.2], [0.4, 0.24, 0.06], legno);
      };
      torre(0, 0, 1.2, 1.42, 2.3, [0.52, 0.15, 0.12], [0.76, 0.1, 0.08], 227);
      torre(1.55, 0.5, 1.1, 1.05, 2.0, [0.24, 0.38, 0.62], [0.9, 0.68, 0.08], 232);
    });
    // le due panchine
    for (const x of [12, 15.5]) {
      m.scatola([x, 0.4, -W / 2 - 4], [1.9, 0.09, 0.5], { con: "liscio", id: 231, col: [0.62, 0.56, 0.42] });
      for (const s of [-1, 1]) m.scatola([x + s * 0.7, 0, -W / 2 - 4], [0.1, 0.4, 0.4], { con: "liscio", id: 231, col: [0.3, 0.3, 0.3] });
    }
  });
  for (const [x, y, z] of GLOBI()) {
    m.tubo([[x, 0, z, 0.09], [x, y, z, 0.06]], { con: "liscio", id: 0, col: FERRO }, { giro: 6 });
    m.palla([x, y + 0.2, z], [0.3, 0.3, 0.3], { con: "luce", id: 0, col: [1, 0.9, 0.68] }, 12, 8);
  }
}
/** Il campo da calcio: due porte e le righe che si vedono ancora. */
function calcio(m: Maglia): void {
  const { lungo: L, largo: W, giro } = CALCIO;
  const bianca: Colore = [0.5, 0.56, 0.42];
  m.dove([LUOGHI.calcio.dove[0], 0, LUOGHI.calcio.dove[1]], giroY(giro), () => {
    const una = (P: P2[], w = 0.28) => riga(m, P, w, 0.13, bianca);
    const lato = (a: P2, b: P2) => una(cammino([a, b], 4));
    for (const s of [-1, 1]) {
      lato([-L / 2, (s * W) / 2], [L / 2, (s * W) / 2]);
      lato([(s * L) / 2, -W / 2], [(s * L) / 2, W / 2]);
      lato([s * (L / 2 - 9), -9], [s * (L / 2 - 9), 9]);
      for (const k of [-1, 1]) lato([s * (L / 2 - 9), k * 9], [(s * L) / 2, k * 9]);
      porta(m, (s * L) / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 6, 2.3, 0.1);
    }
    lato([0, -W / 2], [0, W / 2]);
    una(cerchio(6));
  });
}
/** La panchina: il suo lampione, la tettoia di metallo chiusa dietro, il parcheggio alle spalle. Da vicino la disegna panchina.ts. */
/** Le auto dietro la tettoia, da sinistra: le stesse, negli stessi posti, di tettoia.ts. Vero: il muso verso la panchina. */
const DIETRO: readonly (readonly [number, Auto, boolean])[] = [[-4, BERLINA, false], [-3, FAMILIARE, true], [-2, { ...UTILITARIA, col: [0.24, 0.34, 0.33] }, false], [-1, UTILITARIA, true], [1, FURGONE, true], [2, BERLINA, false], [3, { ...FAMILIARE, col: [0.3, 0.3, 0.29] }, true]];
/** L'angolo della panchina visto da sopra: l'arredo è quello delle scene a terra; tettoia, posti e auto ne seguono le misure. */
function angolo(m: Maglia): void {
  const [x, z] = LUOGHI.panchina.dove;
  m.dove([x, 0.2, z], giroY(PANCHINA_GIRO), () => {
    // le ombre che fa il lampione, che sta dietro a sinistra: sotto le cose, e un poco più in là
    const ombra = (a: number, b: number, x0: number, x1: number, z0: number, z1: number, orlo: number) => 1 - clamp(Math.hypot(Math.max(x0 - a, 0, a - x1), Math.max(z0 - b, 0, b - z1)) / orlo);
    const scuro = (a: number, b: number) => Math.max(0.66 * ombra(a, b, -0.8, 1.15, -0.25, 0.2, 0.4), 0.6 * ombra(a, b, 1.5, 2, -0.2, -0.1, 0.28), 0.6 * ombra(a, b, -1.1, 1.5, -0.75, -0.5, 0.35), ...[-1.18, 1.18, -1.75].map((s) => 0.5 * ombra(a, b, s, s + 0.3, s < -1.5 ? -0.75 : -0.52, s < -1.5 ? -0.7 : -0.45, 0.13)));
    const suolo = (a: number, b: number): Colore => { const [px, pz] = giraPunto(a, b, PANCHINA_GIRO); const k = lerp(1, 0.94, clamp((b - 1.8) / 1.6)); return mescola(piazza(x + px, z + pz).map((c) => c * k) as unknown as Colore, [0.08, 0.08, 0.12], scuro(a, b)); };
    m.foglio(180, 72, (u, v) => [lerp(-7.5, 7.5, u), 0, lerp(3.6, -1.7, v)], { con: "liscio", id: 1, col: (u, v) => suolo(lerp(-7.5, 7.5, u), lerp(3.6, -1.7, v)) });
    // le righe consumate, davanti e fra un posto e l'altro; e il cordolo
    const stinta: Colore = [0.62, 0.6, 0.53];
    for (const s of [-3.1, -0.7, 1.7]) m.foglio(1, 6, (u, v) => [s + u * 0.11 + 0.22 * v, 0.012, lerp(2.3, 0.95, v)], { con: "liscio", id: 0, col: stinta });
    for (let i = -4; i <= 3; i++) m.foglio(1, 12, (u, v) => [(i + 0.5) * 2.5 + 0.25 + (u - 0.5) * 0.11, 0.012, lerp(-2.1, -7.2, v)], { con: "liscio", id: 0, col: (_u, v) => mescola(stinta, ASFALTO, 0.25 + 0.5 * v) });
    m.scatola([0, -0.05, -1.72], [26, 0.17, 0.16], { con: "liscio", id: 158, col: [0.55, 0.51, 0.43] }, 30);
    arredo(m, true, dado(41));
    // la tettoia: lamiera dietro e sopra. Il tetto fa ombra sulla parete, tranne a sinistra e in basso
    const [mezza, parete, sporge] = [1.2, -0.5, 0.8];
    const quota = (q: number) => lerp(2.04, 2.19, (q - parete) / (sporge - parete));
    const onda = (u: number) => clamp(1.6 * Math.sin(u * TAU * 13) + 0.5);
    const zinco = (k: number): Colore => [0.47 * k, 0.5 * k, 0.49 * k];
    const lume = (a: number, y: number) => { const orlo = Math.max(1.02, 1.98 - 1.9 * (a + 1.12)); return lerp(1, 0.3, clamp((y - orlo) / 0.12)); };
    for (const s of [1, -1]) m.foglio(130, 24, (u, v) => [s * lerp(-mezza, mezza, u), lerp(0.36, 2.07, v), parete + (s > 0 ? 0 : -0.03) + 0.024 * onda(u)], { con: "liscio", id: 150, col: (u, v) => zinco((0.72 + 0.35 * onda(u)) * (s > 0 ? lume(lerp(-mezza, mezza, u), lerp(0.36, 2.07, v)) : 0.8)) });
    for (const s of [1, -1]) m.foglio(130, 8, (u, v) => { const q = lerp(sporge, parete - 0.12, s > 0 ? v : 1 - v); return [lerp(-mezza - 0.06, mezza + 0.06, u), quota(q) + (s > 0 ? 0.06 : 0.03) + 0.026 * onda(u), q]; }, { con: "liscio", id: 152, col: (u) => zinco((s > 0 ? 0.85 : 0.45) + 0.25 * onda(u)) });
    m.scatola([0, 2.18, sporge + 0.01], [2 * mezza + 0.16, 0.09, 0.04], { con: "liscio", id: 154, col: zinco(1.1) }, 12);
    for (const s of [1, -1]) {
      m.scatola([s * (mezza - 0.02), 0, parete - 0.02], [0.08, 2.05, 0.08], { con: "liscio", id: 153, col: zinco(0.72) }, 6);
      m.tubo([[s * (mezza - 0.02), 1.92, parete, 0.05], [s * (mezza - 0.02), 2.15, sporge - 0.04, 0.035]], { con: "liscio", id: 153, col: zinco(0.72) }, { giro: 6 });
    }
    for (const [i, A, muso] of DIETRO) ferma(m, i * 2.5 + 0.25, -4.75, (muso ? 0 : Math.PI) + 0.03 * Math.sin(i * 5), A, 0);
  });
}

// ------------------------------------------------------------------ la luce --
export interface Fonte { p: V3; col: Colore; raggio: number }
export function fonti(L: readonly Lampione[], F: readonly Finestra[]): Fonte[] {
  return [
    ...L.map((l): Fonte => ({ p: [l.x + Math.sin(l.verso) * 1.7, 7.1, l.z + Math.cos(l.verso) * 1.7], col: SODIO, raggio: l.raggio })),
    ...GLOBI().map((p): Fonte => ({ p, col: [1.1, 0.92, 0.6], raggio: 17 })),
    { p: LAMPIONE_PANCHINA, col: [1.7, 1.25, 0.66], raggio: 11.5 },
    // le luci sotto la gronda del bar
    ...[-9, 0, 9].map((k): Fonte => ({ p: [184.6 + 0.326 * k, 4.6, 400.9 + 0.945 * k], col: [1.3, 0.9, 0.46], raggio: 10 })),
    // le finestre accese schiariscono appena la strada davanti
    ...F.map((f): Fonte => ({ p: [f.p[0] + Math.sin(f.yaw) * 1.2, f.p[1], f.p[2] + Math.cos(f.yaw) * 1.2], col: [0.32, 0.19, 0.07], raggio: 7 })),
  ];
}
/** Dipinge la luce delle fonti nei colori dei punti, con l'ombra che fanno le case. */
function illumina(m: Maglia, F: readonly Fonte[]): void {
  const maglia = new Map<number, { f: Fonte; case: Fabbrica[] }[]>();
  const LATO = 20;
  const k = (x: number, z: number) => (Math.floor(x / LATO) + 500) * 2000 + Math.floor(z / LATO) + 500;
  for (const f of F) {
    const c = FABBRICHE.filter((q) => { const { u, v, L } = rispetto(q, f.p[0], f.p[2]); return Math.hypot(Math.max(0, Math.abs(u) - L / 2), Math.max(0, Math.abs(v) - q.w / 2)) < f.raggio; });
    for (let x = f.p[0] - f.raggio; x < f.p[0] + f.raggio + LATO; x += LATO) for (let z = f.p[2] - f.raggio; z < f.p[2] + f.raggio + LATO; z += LATO) { const q = k(x, z); if (!maglia.has(q)) maglia.set(q, []); maglia.get(q)!.push({ f, case: c }); }
  }
  for (let i = 0; i < m.nv; i++) {
    const o = i * PASSO;
    if (m.v[o + 12] === 10) continue; // quello che fa luce da sé
    const [x, y, z] = [m.v[o] / SCALA + CENTRO[0], m.v[o + 1] / SCALA, m.v[o + 2] / SCALA + CENTRO[1]];
    const vicine = maglia.get(k(x, z));
    if (!vicine) continue;
    const l = Math.hypot(m.v[o + 3], m.v[o + 4], m.v[o + 5]) || 1;
    const [nx, ny, nz] = [m.v[o + 3] / l, m.v[o + 4] / l, m.v[o + 5] / l];
    let [r, g, b] = [0, 0, 0];
    for (const { f, case: C } of vicine) {
      const [dx, dy, dz] = [f.p[0] - x, f.p[1] - y, f.p[2] - z];
      const d = Math.hypot(dx, dy, dz);
      if (d >= f.raggio) continue;
      const q = (1 - d / f.raggio) ** 1.7 * (0.16 + 0.84 * Math.max(0, (nx * dx + ny * dy + nz * dz) / (d || 1)));
      if (q < 0.004) continue;
      // fra il lume e il punto c'è una casa?
      let coperto = false;
      for (let s = 1; s < 8 && !coperto; s++) { const u = s / 8.5; const [px, py, pz] = [x + dx * u, y + dy * u, z + dz * u]; coperto = C.some((a) => py < a.h && dentroCasa(a, px, pz, -0.35)); }
      if (coperto) continue;
      r += f.col[0] * q; g += f.col[1] * q; b += f.col[2] * q;
    }
    m.v[o + 9] *= 1 + r / NOTTE[0]; m.v[o + 10] *= 1 + g / NOTTE[1]; m.v[o + 11] *= 1 + b / NOTTE[2];
  }
}

export interface Paese {
  lampioni: readonly Lampione[];
  accese: readonly Finestra[];
  /** le luci che cadono su quello che si muove */
  fonti: readonly Fonte[];
  /** quella che a un certo punto si spegne: la sola accesa nel quadro d'arrivo. Dove non si vede nessuna casa non c'è */
  ultima: Finestra | null;
  /** dove c'è una luce che si vede da lontano, in metri, e quanto è grande il suo alone */
  aloni: readonly { p: V3; col: Colore; r: number }[];
}
/** Dove arriva la camera, e che cosa vede quando è ferma: `vede` dà il posto nel quadro (da -1 a 1), `scoperta` se niente copre quella finestra. */
export interface Arrivo { dove: P2; vede(p: V3): readonly [number, number] | null; scoperta(f: Finestra): boolean }
export function paese(m: Maglia, arrivo: Arrivo): Paese {
  FINESTRE.length = 0;
  const L = lampioni();
  let out: Paese | null = null;
  m.dove([-CENTRO[0] * SCALA, 0, -CENTRO[1] * SCALA], PICCOLO, () => {
    terra(m);
    strade(m);
    FABBRICHE.forEach((f, i) => fabbrica(m, f, i));
    verde(m, arrivo.dove);
    soste(m);
    pali(m, L);
    campetto(m);
    calcio(m);
    angolo(m);
    // poche finestre accese: una casa ogni tanto
    const r = dado(2);
    const sorte = FINESTRE.filter(() => r() < 0.022);
    const dista = (f: Finestra) => { const [X, Y] = arrivo.vede(f.p)!; return Math.hypot(X - 0.22, Y - 0.52); };
    const inQuadro = FINESTRE.filter((f) => { const q = arrivo.vede(f.p); return q && Math.abs(q[0]) < 1.1 && Math.abs(q[1]) < 1.1; });
    const libere = inQuadro.filter((f) => arrivo.scoperta(f)).sort((a, b) => dista(a) - dista(b));
    const ultima = libere[0] ?? null;
    // nel quadro d'arrivo resta accesa lei sola
    const accese = sorte.filter((f) => f !== ultima && !inQuadro.includes(f));
    for (const f of accese) vetro(m, f, FINESTRA, 219);
    out = {
      lampioni: L, accese, ultima, fonti: fonti(L, accese),
      aloni: [
        ...L.map((l) => ({ p: [l.x + Math.sin(l.verso) * 1.7, 7.2, l.z + Math.cos(l.verso) * 1.7] as V3, col: [255, 176, 84] as Colore, r: 3.4 })),
        ...GLOBI().map((p) => ({ p: [p[0], p[1] + 0.2, p[2]] as V3, col: [255, 226, 170] as Colore, r: 2.2 })),
        { p: LAMPIONE_PANCHINA, col: [255, 205, 120] as Colore, r: 1.6 },
        ...accese.map((f) => ({ p: f.p, col: [255, 170, 80] as Colore, r: 1.3 })),
      ],
    };
  });
  illumina(m, out!.fonti);
  return out!;
}

/** Quello che si muove: l'unico motorino in giro (`metri` lungo il suo giro, null se non c'è) e l'ultima finestra. Dà il posto del fanale e quello che illumina per strada. */
export function vivo(m: Maglia, P: Paese, metri: number | null, accesa: boolean): { lampada: V3; strada: V3 } | null {
  let fanale: { lampada: V3; strada: V3 } | null = null;
  let attorno: readonly Fonte[] = [];
  m.dove([-CENTRO[0] * SCALA, 0, -CENTRO[1] * SCALA], PICCOLO, () => {
    if (accesa && P.ultima) vetro(m, P.ultima, FINESTRA, 219, 0.1);
    if (metri === null) return;
    const { p, yaw } = sulGiro(metri);
    // tiene la destra
    const [x, z] = [p[0] - Math.cos(yaw) * 1.8, p[1] + Math.sin(yaw) * 1.8];
    const avanti = (q: number, y: number): V3 => [x + Math.sin(yaw) * q, y, z + Math.cos(yaw) * q];
    fanale = { lampada: avanti(0.52, 1.08), strada: avanti(3.2, 1.9) };
    m.dove([x, 0.2, z], giroY(yaw), () => motorino(m));
    attorno = P.fonti.filter((f) => Math.hypot(f.p[0] - x, f.p[2] - z) < 24);
  });
  illumina(m, attorno);
  return fanale;
}
/** Il motorino e chi lo guida: casco, giubbotto, schiena curva, ginocchia larghe. Il muso verso +z. */
function motorino(m: Maglia): void {
  const di = (id: number, col: Colore, con: "liscio" | "stoffa" | "luce" = "liscio") => ({ con, id, col });
  const [rosso, nero, ferro, blu, giacca] = [[0.56, 0.17, 0.13], [0.09, 0.09, 0.1], [0.45, 0.46, 0.48], [0.2, 0.24, 0.36], [0.46, 0.4, 0.27]] as const satisfies readonly Colore[];
  for (const q of [-0.62, 0.62]) { m.palla([0, 0.24, q], [0.07, 0.24, 0.24], di(200, nero), 18, 10); m.palla([0, 0.24, q], [0.085, 0.12, 0.12], di(201, ferro), 12, 8); }
  // l'ombra sotto le ruote
  m.foglio(24, 1, (u, v) => [Math.sin(u * TAU) * 0.27 * (1 - v), 0.012, Math.cos(u * TAU) * 0.92 * (1 - v)], { con: "liscio", id: 1, col: [0.1, 0.1, 0.13] });
  // la coda bombata, la pedana, lo scudo, il parafango, il manubrio
  m.palla([0, 0.52, -0.42], [0.18, 0.22, 0.42], di(202, rosso), 18, 12);
  m.scatola([0, 0.24, 0.08], [0.3, 0.09, 0.6], di(203, rosso));
  m.tubo([[0, 0.3, 0.42, 0.17, 0.05], [0, 0.62, 0.45, 0.19, 0.05], [0, 0.92, 0.36, 0.1, 0.06]], di(202, rosso), { giro: 12 });
  m.palla([0, 0.44, 0.63], [0.1, 0.12, 0.24], di(204, rosso), 12, 8);
  m.tubo([[-0.3, 1.0, 0.24, 0.022], [0, 0.98, 0.34, 0.03], [0.3, 1.0, 0.24, 0.022]], di(205, nero), { giro: 6 });
  m.palla([0, 0.76, -0.36], [0.16, 0.07, 0.36], di(206, nero), 14, 8);
  m.scatola([0, 0.74, -0.84], [0.38, 0.3, 0.34], di(207, [0.2, 0.2, 0.21]));
  for (const s of [1, -1]) {
    m.tubo([[s * 0.1, 0.84, -0.28, 0.095], [s * 0.24, 0.82, 0.12, 0.08], [s * 0.2, 0.42, 0.2, 0.06]], di(208, blu, "stoffa"), { giro: 10 });
    m.palla([s * 0.19, 0.35, 0.27], [0.055, 0.05, 0.13], di(209, [0.7, 0.68, 0.62]), 10, 6);
    m.tubo([[s * 0.2, 1.3, -0.16, 0.075], [s * 0.34, 1.1, 0.04, 0.062], [s * 0.27, 1.03, 0.24, 0.045]], di(210, giacca, "stoffa"), { giro: 10 });
  }
  m.tubo([[0, 0.8, -0.32, 0.17, 0.14], [0, 1.1, -0.28, 0.19, 0.15], [0, 1.36, -0.14, 0.17, 0.12]], di(211, giacca, "stoffa"), { giro: 14 });
  m.palla([0, 1.6, -0.04], [0.15, 0.165, 0.175], di(212, [0.74, 0.72, 0.66]), 18, 12);
  m.palla([0, 1.59, 0.06], [0.115, 0.065, 0.09], di(213, nero), 14, 8);
  m.palla([0, 0.88, 0.44], [0.09, 0.09, 0.05], di(0, [1, 0.95, 0.75], "luce"), 12, 8);
  m.palla([0, 0.6, -0.85], [0.08, 0.05, 0.04], di(0, [0.9, 0.1, 0.06], "luce"), 10, 6);
}
