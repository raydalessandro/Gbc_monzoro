// luoghi/osteria.ts — la Nuova Posteria e Osteria di Monzoro, di sera: insegne accese, la luce che esce dalla porta, i tavolini di plastica rossa. Puro.
//
// Il locale è vero e tiene i suoi nomi; ricostruito guardando una foto che non sta in questa repo. Le marche dei prodotti no: al posto
// loro ci sono due segni inventati, la lumaca dei gelati e la tazzina del caffè (insegne.ts).
// La facciata sta su z = 0 e guarda la camera (+z); x = 0 è il mezzo della porta. Metri veri.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, type Modo, mescola } from "../motore/solido/maglia";
import type { Ora } from "../motore/solido/quadro";
import { type V3, dopo, giroX, giroY, giroZ, per, piu, unita } from "../motore/solido/vet";
import { LUMACA, TAZZINA, bordi, scrivi, stendi } from "./insegne";
import type { Luogo } from "./luogo";

const NERO: Colore = [0.03, 0.035, 0.06];
const ROSSO: Colore = [0.74, 0.07, 0.075];
const PANNA: Colore = [0.93, 0.87, 0.72];
const COTTO: Colore = [0.58, 0.31, 0.22];
const ALLUMINIO: Colore = [0.1, 0.1, 0.11];
/** Il pennello `luce` si vede al quadrato: qui si scrive il colore che si vuole vedere. */
const vede = ([r, g, b]: Colore): Colore => [Math.sqrt(r), Math.sqrt(g), Math.sqrt(b)];
const scala = (c: Colore, k: number): Colore => [c[0] * k, c[1] * k, c[2] * k];
/** Quanto è lontano dalla porta: 0 dove c'è luce, 1 dove il mondo finisce. */
const lontano = (x: number, y: number) => clamp((Math.hypot(x * 0.86, Math.max(0, y - 2.4) * 0.9) - 1.9) / 4.7) ** 0.95;

export const SEDIA = 0.44;
const TAVOLI = [[2.35, 1.2], [-2.95, 1.2]] as const;
/** Le sedie: x, z, dove guardano. Le prime tre attorno al tavolo di destra, dove si recita. */
const SEDIE = [[1.62, 1.02, 0.95], [2.35, 0.5, 0], [3.1, 1.02, -0.95], [-3.68, 1.05, 0.95], [-2.95, 0.5, 0], [-2.2, 1.0, -0.95]] as const;

/** Un mattone per volta, lunghi e bassi, coi corsi larghi di malta chiara. Attorno alla porta e alle finestre si fermano. */
function facciata(m: Maglia): void {
  const r = dado(907);
  const [H, L, malta] = [0.085, 0.265, 0.013];
  const buchi = [[-1.14, 1.14, 0, 2.95], ...FINESTRE.map((x) => [x - 0.5, x + 0.5, 4.62, 6.25])];
  const X = [...new Set([-9, ...buchi.flatMap(([a, b]) => [a, b]), 9])].sort((a, b) => a - b);
  X.slice(1).forEach((b, i) => {
    const a = X[i];
    const vuoto = buchi.find(([p, q]) => a >= p && b <= q);
    for (const [c, d] of vuoto ? [[0, vuoto[2]], [vuoto[3], 6.9]] : [[0, 6.9]]) if (d > c)
      m.foglio(Math.ceil((b - a) * 4), Math.ceil((d - c) * 4), (u, v) => [lerp(a, b, u), lerp(c, d, v), -0.004], { con: "liscio", id: 0, col: (u, v) => mescola([0.66, 0.56, 0.48], NERO, lontano(lerp(a, b, u), lerp(c, d, v))) });
  });
  for (let j = 0; 0.86 + (j + 1) * H < 6.9; j++) {
    const y0 = 0.86 + j * H + malta / 2;
    const y1 = y0 + H - malta;
    const corso = 0.94 + 0.12 * r();
    for (let x = -9 + (j % 2) * L * 0.5 + 0.06 * r(); x < 9; x += L) {
      const tinta = mescola(mescola([0.43, 0.165, 0.125], [0.35, 0.125, 0.105], r()), [0.5, 0.23, 0.17], r() < 0.1 ? 0.7 : 0);
      let [a, b] = [x, x + L];
      for (const [p, q, s, t] of buchi) if (y1 > s && y0 < t) { if (a >= p && b <= q) b = a; else if (a < p && b > p) b = p; else if (a < q && b > q) a = q; }
      if (b - a < 0.02) continue;
      const col = scala(tinta, corso * (0.92 + 0.16 * r()));
      const z = 0.006 + 0.003 * r();
      m.quadro([a, y0, z], [b + 0.002, y0, z], [b + 0.002, y1, z], [a, y1, z], { con: "pietra", id: 0, col: (u) => mescola(col, NERO, lontano(a + u * (b - a), y0)) });
    }
  }
  // lo zoccolo di graniglia
  for (const [a, b] of [[-9, -1.14], [1.14, 9]]) {
    m.foglio(40, 4, (u, v) => [lerp(a, b, u), v * 0.86, 0.035], { con: "pietra", id: 0, col: (u, v) => mescola(mescola([0.4, 0.4, 0.4], [0.27, 0.27, 0.28], (1 - v) ** 3), NERO, lontano(lerp(a, b, u), 0)) });
    m.foglio(40, 1, (u, v) => [lerp(a, b, u), 0.86, 0.035 - 0.04 * v], { con: "liscio", id: 0, col: (u) => mescola([0.5, 0.49, 0.47], NERO, lontano(lerp(a, b, u), 0)) });
  }
  // la gronda
  m.scatola([0, 6.9, 0.25], [18.4, 0.14, 0.6], { con: "liscio", id: 150, col: [0.08, 0.07, 0.08] }, 6);
}

const FINESTRE = [-4.7, -1.72, 1.67, 4.7];
/** Una finestra del primo piano, con le persiane chiuse. `sveglio`: dietro c'è ancora qualcuno. */
function persiane(m: Maglia, x: number, sveglio: boolean): void {
  const via = lontano(x, 4.8);
  const legno = mescola([0.17, 0.115, 0.1], NERO, via);
  m.scatola([x, 4.55, 0.06], [1.2, 0.075, 0.2], { con: "pietra", id: 151, col: mescola([0.62, 0.6, 0.55], NERO, via) });
  m.quadro([x - 0.5, 4.62, -0.06], [x + 0.5, 4.62, -0.06], [x + 0.5, 6.25, -0.06], [x - 0.5, 6.25, -0.06], { con: "luce", id: 152, col: vede(sveglio ? [0.62, 0.36, 0.12] : [0.012, 0.012, 0.02]) });
  for (const k of [-1, 1]) {
    const c = x + k * 0.25;
    for (const s of [-1, 1]) m.scatola([c + s * 0.215, 4.625, 0.01], [0.06, 1.62, 0.05], { con: "liscio", id: 153, col: legno });
    for (const y of [4.625, 5.4, 6.16]) m.scatola([c, y, 0.01], [0.38, 0.085, 0.05], { con: "liscio", id: 153, col: legno });
    for (let y = 4.73; y < 6.15; y += 0.052) if (Math.abs(y - 5.44) > 0.05) m.dove([c, y, 0.0], giroX(0.75), () => m.scatola([0, -0.004, 0], [0.385, 0.009, sveglio ? 0.05 : 0.062], { con: "liscio", id: 153, col: scala(legno, 0.9) }));
  }
}

/** Il contorno dell'insegna grande: dritta sopra e sotto, uno scalino agli angoli, i fianchi a pancia. `cresce`: di quanto sta più in fuori. */
function contorno(cresce = 0): V3[] {
  const quarto: [number, number][] = [[0, 0.585], [0.42, 0.585], [0.84, 0.585], [0.84, 0.52], [0.84, 0.455], [0.9, 0.455]];
  for (let i = 0; i <= 10; i++) { const a = lerp(0.86, 0, i / 10); quarto.push([0.62 + 0.49 * Math.cos(a), 0.6 * Math.sin(a)]); }
  const giro = [...quarto, ...quarto.slice(0, -1).reverse().map(([x, y]) => [x, -y]), ...quarto.slice(1).map(([x, y]) => [-x, -y]), ...quarto.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  return giro.map(([x, y]) => [x * (1 + cresce / 1.1), y * (1 + cresce / 0.585), 0]);
}
/** Riempie un contorno a stella attorno allo zero. */
function piastra(m: Maglia, C: readonly V3[], z: number, modo: Modo, anelli = 8): void {
  const n = C.length;
  m.foglio(n, anelli, (u, v) => { const c = C[Math.round(u * n) % n]; return [c[0] * (1 - v), c[1] * (1 - v), z]; }, modo, { tondo: true });
}

function insegne(m: Maglia, acceso: boolean): void {
  const buio = acceso ? 1 : 0.1;
  const accesa = (c: Colore, k = 1) => vede(scala(c, k * buio));
  // la grande: tavola color crema, lettere marroni, e attorno il filo di lucine che è rimasto lì da un Natale
  m.dove([-0.04, 3.92, 0.05], giroZ(0), () => {
    const [C, B] = [contorno(), contorno(0.032)];
    const n = B.length;
    const legno: Colore = [0.16, 0.08, 0.06];
    m.foglio(n, 1, (u, v) => { const c = B[Math.round(u * n) % n]; return [c[0], c[1], lerp(-0.05, 0.04, v)]; }, { con: "liscio", id: 155, col: legno }, { tondo: true });
    piastra(m, B, 0.04, { con: "liscio", id: 155, col: legno }, 2);
    // i due faretti la prendono da sotto: in basso è più chiara
    m.foglio(n, 14, (u, v) => { const c = C[Math.round(u * n) % n]; return [c[0] * (1 - v), c[1] * (1 - v), 0.046]; }, { con: "luce", id: 156, col: (u, v) => {
      const c = C[Math.round(u * n) % n];
      const [x, y] = [c[0] * (1 - v), c[1] * (1 - v)];
      const chiaro = 0.84 + 0.24 * Math.max(Math.exp(-(((x + 0.62) / 0.5) ** 2) - ((y + 0.6) / 0.75) ** 2), Math.exp(-(((x - 0.68) / 0.5) ** 2) - ((y + 0.6) / 0.75) ** 2)) - 0.05 * Math.abs(x);
      return accesa([0.98, 0.85, 0.6], chiaro);
    } }, { tondo: true });
    const inchiostro = accesa([0.2, 0.055, 0.035]);
    const S = (testo: string, x: number, y: number, alta: number, larga: number, aria: number) => scrivi(m, { testo, mano: "fiorita", x, y, alta, larga, aria }, 0.052, inchiostro, "luce", 156);
    S("NUOVA", 0, 0.24, 0.285, 1.42, 0.1);
    S("POSTERIA", -0.535, -0.125, 0.285, 0.98, 0.06);
    S("E", 0.028, -0.125, 0.125, 0.066, 0);
    S("OSTERIA", 0.56, -0.125, 0.285, 0.9, 0.06);
    S("MONZORO", 0, -0.495, 0.275, 1.5, 0.25);
    const F = contorno(0.075);
    m.foglio(1, n, (u, v) => { const c = F[Math.round(v * n) % n]; const k = 1 + (u - 0.5) * 0.008; return [c[0] * k, c[1] * k, 0.03]; }, { con: "liscio", id: 0, col: [0.06, 0.07, 0.05] });
    let resto = 0;
    const r = dado(77);
    for (let i = 0; i < n; i++) {
      const [a, b] = [F[i], F[(i + 1) % n]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let q = resto; q < l; q += 0.092) {
        const u = q / l;
        // qualcuna è bruciata, e nessuno l'ha mai cambiata
        const viva = acceso && r() > 0.13;
        m.palla([lerp(a[0], b[0], u) + 0.012 * (r() - 0.5), lerp(a[1], b[1], u) + 0.02 * (r() - 0.5), 0.045], [0.0155, 0.019, 0.0155], { con: "luce", id: 0, col: vede(viva ? [1, 0.72, 0.3] : [0.06, 0.05, 0.04]) }, 8, 6);
      }
      resto = (resto - l) % 0.092;
      if (resto < 0) resto += 0.092;
    }
  });
  // la fascia verde del bar, illuminata da dentro
  m.scatola([0, 2.44, 0.07], [2.16, 0.47, 0.16], { con: "liscio", id: 157, col: [0.045, 0.06, 0.06] });
  const verde = (u: number, v: number) => accesa([0.02, 0.36, 0.2], 1.25 - 0.45 * Math.abs(v - 0.5) * 2 - 0.12 * Math.sin(u * TAU * 2) ** 2);
  m.foglio(24, 6, (u, v) => [lerp(-1.04, 0.66, u), lerp(2.485, 2.865, v), 0.155], { con: "luce", id: 158, col: verde });
  scrivi(m, { testo: "BAR TABACCHI", mano: "bastoni", x: -0.19, y: 2.575, alta: 0.205, larga: 1.5, aria: 0.1 }, 0.159, accesa([0.93, 0.98, 0.86]), "luce", 158);
  m.quadro([0.68, 2.485, 0.155], [1.04, 2.485, 0.155], [1.04, 2.865, 0.155], [0.68, 2.865, 0.155], { con: "luce", id: 159, col: accesa([0.9, 0.9, 0.82]) }, 3);
  m.dove([0.865, 2.68, 0.159], giroZ(0), () => {
    const qui = (T: typeof LUMACA, col: Colore) => stendi(m, T.map((t) => t.map((due) => due.map(([x, y]) => [x * 0.36, y * 0.36] as const) as unknown as (typeof t)[number])), 0, { con: "luce", id: 159, col: accesa(col) });
    qui(TAZZINA.tazza, [0.04, 0.03, 0.03]);
    qui(TAZZINA.fumo, [0.62, 0.05, 0.04]);
  });
  // i tabacchi: la cassetta a bandiera, un filo girata perché dalla strada si legga
  m.dove([-1.47, 2.9, 0.2], giroY(-0.98), () => {
    const lato = accesa([0.78, 0.82, 0.86], 0.85);
    m.scatola([0, 0, 0.16], [0.17, 0.86, 0.58], { con: "luce", id: 160, col: lato });
    m.dove([0.086, 0, 0.16], giroY(Math.PI / 2), () => {
      m.quadro([-0.26, 0.03, 0.002], [0.26, 0.03, 0.002], [0.26, 0.83, 0.002], [-0.26, 0.83, 0.002], { con: "luce", id: 161, col: accesa([0.03, 0.13, 0.58]) }, 2);
      const bianco = accesa([0.92, 0.95, 0.98]);
      for (const [x, y, w, h] of [[0, 0.7, 0.4, 0.09], [0, 0.285, 0.105, 0.42]]) m.quadro([x - w / 2, y, 0.006], [x + w / 2, y, 0.006], [x + w / 2, y + h, 0.006], [x - w / 2, y + h, 0.006], { con: "luce", id: 161, col: bianco });
      scrivi(m, { testo: "SALI", mano: "pennarello", x: 0, y: 0.17, alta: 0.07, larga: 0.2, aria: 0.2 }, 0.006, bianco, "luce", 161);
      scrivi(m, { testo: "TABACCHI", mano: "pennarello", x: 0, y: 0.07, alta: 0.07, larga: 0.44, aria: 0.2 }, 0.006, bianco, "luce", 161);
    });
  });
  for (const y of [2.96, 3.68]) m.tubo([[-1.47, y, 0.01, 0.013], [-1.52, y, 0.3, 0.013]], { con: "liscio", id: 162, col: [0.4, 0.4, 0.4] }, { giro: 6 });
  // i faretti sopra la porta
  for (const x of [-0.66, 0.64]) {
    m.scatola([x, 2.97, 0.12], [0.12, 0.05, 0.1], { con: "liscio", id: 163, col: [0.42, 0.44, 0.45] });
    m.quadro([x - 0.055, 3.021, 0.165], [x + 0.055, 3.021, 0.165], [x + 0.055, 3.045, 0.08], [x - 0.055, 3.045, 0.08], { con: "luce", id: 163, col: accesa([1, 0.9, 0.66]) });
  }
  // il civico
  m.scatola([1.32, 2.86, 0.015], [0.19, 0.125, 0.015], { con: "liscio", id: 164, col: [0.8, 0.74, 0.55] });
  scrivi(m, { testo: "9", mano: "pennarello", x: 1.32, y: 2.885, alta: 0.075, larga: 0.044 }, 0.025, [0.1, 0.09, 0.09], "liscio", 164);
}

/** La porta, e quello che si vede dentro: il banco, le bottiglie, la palla gialla, la televisione. */
function porta(m: Maglia, acceso: boolean): void {
  const k = acceso ? 1 : 0.06;
  const L = (c: Colore, q = 1): Modo["col"] => vede(scala(c, q * k));
  const cornice: Colore = [0.68, 0.66, 0.6];
  for (const x of [-1.11, 1.11]) m.scatola([x, 0, 0.03], [0.07, 2.92, 0.13], { con: "pietra", id: 165, col: cornice }, 3);
  m.scatola([0, 2.92, 0.03], [2.29, 0.055, 0.15], { con: "pietra", id: 165, col: cornice }, 3);
  // il cassonetto della serranda
  m.scatola([0, 2.355, 0.04], [2.14, 0.085, 0.1], { con: "liscio", id: 166, col: [0.62, 0.6, 0.52] }, 4);
  for (let i = -4; i <= 4; i++) m.scatola([i * 0.24, 2.39, 0.093], [0.012, 0.012, 0.006], { con: "liscio", id: 0, col: [0.25, 0.23, 0.2] });
  // la stanza: dipinta come un fondale, perché da fuori si vede solo il chiaro
  const muro = (x: number, y: number) => vede(scala(mescola([1.0, 0.68, 0.3], [0.42, 0.22, 0.09], clamp(Math.hypot(x + 0.1, (y - 1.9) * 0.9) / 2.3)), k));
  m.foglio(16, 10, (u, v) => [lerp(-2.4, 2.4, u), v * 2.7, -3], { con: "luce", id: 167, col: (u, v) => muro(lerp(-2.4, 2.4, u), v * 2.7) });
  for (const s of [-1, 1]) m.foglio(6, 6, (u, v) => [s * 1.75, v * 2.7, lerp(-3, -0.08, s > 0 ? 1 - u : u)], { con: "luce", id: 168, col: (_u, v) => vede(scala(mescola([0.3, 0.16, 0.07], [0.52, 0.31, 0.13], v), k)) });
  m.quadro([-1.75, 0.012, 0.06], [1.75, 0.012, 0.06], [1.75, 0.012, -3], [-1.75, 0.012, -3], { con: "luce", id: 169, col: (_u, v) => vede(scala(mescola([0.5, 0.29, 0.12], [0.22, 0.12, 0.06], v), k)) }, 6);
  m.quadro([-1.75, 2.62, -3], [1.75, 2.62, -3], [1.75, 2.62, -0.05], [-1.75, 2.62, -0.05], { con: "luce", id: 170, col: L([0.42, 0.26, 0.11]) });
  // il banco di legno col piano chiaro
  m.scatola([0.1, 0.012, -1.95], [2.7, 1.02, 0.5], { con: "luce", id: 171, col: L([0.19, 0.075, 0.03]) });
  for (let i = 0; i < 6; i++) m.scatola([-1.0 + i * 0.44, 0.16, -1.69], [0.34, 0.72, 0.02], { con: "luce", id: 172, col: L([0.27, 0.11, 0.045]) });
  m.scatola([0.1, 1.03, -1.93], [2.8, 0.05, 0.62], { con: "luce", id: 173, col: L([0.72, 0.56, 0.36]) });
  // la macchina del caffè, le tazzine sopra, la spina, il vaso delle caramelle
  m.scatola([0.42, 1.08, -2.02], [0.62, 0.36, 0.36], { con: "luce", id: 174, col: L([0.36, 0.33, 0.3]) });
  m.scatola([0.42, 1.27, -1.84], [0.56, 0.1, 0.03], { con: "luce", id: 175, col: L([0.5, 0.07, 0.05]) });
  for (const x of [0.28, 0.54]) m.scatola([x, 1.19, -1.78], [0.06, 0.05, 0.12], { con: "luce", id: 176, col: L([0.08, 0.06, 0.05]) });
  for (let i = 0; i < 5; i++) m.palla([0.2 + i * 0.11, 1.475, -1.98], [0.042, 0.035, 0.042], { con: "luce", id: 177, col: L([0.9, 0.8, 0.62]) }, 10, 6);
  m.tubo([[-0.22, 1.08, -1.8, 0.028], [-0.22, 1.42, -1.8, 0.024], [-0.22, 1.44, -1.68, 0.02]], { con: "luce", id: 176, col: L([0.72, 0.55, 0.22]) }, { giro: 8 });
  // le bottiglie in fila sulle mensole
  const r = dado(311);
  for (const y of [1.42, 1.84]) {
    m.scatola([0, y - 0.03, -2.86], [3, 0.03, 0.24], { con: "luce", id: 171, col: L([0.24, 0.1, 0.045]) });
    for (let x = -1.35; x < 1.35; x += 0.095 + 0.03 * r()) {
      if (r() < 0.12) continue;
      const vetro = ([[0.08, 0.2, 0.07], [0.42, 0.13, 0.03], [0.62, 0.4, 0.1], [0.4, 0.04, 0.035], [0.62, 0.56, 0.42]] as Colore[])[Math.floor(r() * 5)];
      const [a, q] = [0.2 + 0.07 * r(), 0.032];
      const G = [[0, 0], [q, 0], [q, a * 0.62], [q * 0.4, a * 0.78], [q * 0.4, a], [0, a]];
      const id = 174 + Math.floor(r() * 4);
      m.foglio(8, 5, (u, v) => { const [w, h] = G[Math.round(v * 5)]; return [x + Math.sin(u * TAU) * w, y + h, -2.84 + Math.cos(u * TAU) * w]; }, { con: "luce", id, col: (_u, v) => vede(scala(v > 0.25 && v < 0.45 ? [0.7, 0.6, 0.42] : vetro, k)) }, { tondo: true });
    }
  }
  // la palla gialla, che è lì da sempre
  m.tubo([[-0.24, 2.62, -0.62, 0.006], [-0.24, 2.2, -0.62, 0.006]], { con: "luce", id: 176, col: L([0.12, 0.08, 0.04]) }, { giro: 5 });
  m.palla([-0.24, 2.1, -0.62], [0.115, 0.115, 0.115], { con: "luce", id: 178, col: L([1, 0.78, 0.3]) }, 20, 14);
  // le ante d'alluminio scuro: quella di sinistra larga, quella di destra stretta
  for (const [a, b] of [[-1.07, -0.47], [0.7, 1.07]]) {
    for (const x of [a + 0.03, b - 0.03]) m.scatola([x, 0, 0], [0.06, 2.36, 0.06], { con: "liscio", id: 179, col: ALLUMINIO }, 2);
    for (const [y, h] of [[0, 0.14], [0.98, 0.06], [2.28, 0.08]]) m.scatola([(a + b) / 2, y, 0], [b - a - 0.12, h, 0.05], { con: "liscio", id: 179, col: ALLUMINIO });
    // il pannello cieco in basso
    m.quadro([a + 0.06, 0.14, 0], [b - 0.06, 0.14, 0], [b - 0.06, 0.98, 0], [a + 0.06, 0.98, 0], { con: "liscio", id: 180, col: [0.13, 0.13, 0.14] });
  }
  m.tubo([[-0.5, 0.95, 0.07, 0.013], [-0.5, 1.35, 0.07, 0.013]], { con: "liscio", id: 163, col: [0.55, 0.52, 0.46] }, { giro: 8 });
  // gli adesivi sul vetro: contro luce, coi colori spenti
  const adesivo = (x: number, y: number, w: number, h: number, col: Colore, id: number, z = 0.012) => m.quadro([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], { con: "liscio", id, col });
  /** Un foglio scritto fitto, che da qui non si legge. */
  const righe = (x: number, y: number, w: number, n: number, col: Colore, id: number) => { for (let i = 0; i < n; i++) adesivo(x - (i === 0 ? w * 0.12 : 0), y - i * 0.021, w * (i === 0 ? 0.6 : 0.84), 0.007, col, id, 0.015); };
  adesivo(-0.77, 1.92, 0.17, 0.2, [0.82, 0.78, 0.7], 181);
  adesivo(-0.77, 1.92, 0.17, 0.055, [0.66, 0.1, 0.09], 181, 0.015);
  righe(-0.77, 2.085, 0.17, 4, [0.3, 0.28, 0.27], 181);
  adesivo(-0.77, 1.62, 0.25, 0.13, [0.78, 0.68, 0.16], 182);
  scrivi(m, { testo: "SPINA", mano: "pennarello", x: -0.77, y: 1.652, alta: 0.066, larga: 0.19, aria: 0.2 }, 0.016, [0.14, 0.1, 0.05], "liscio", 182);
  m.foglio(22, 2, (u, v) => [-0.77 + Math.sin(u * TAU) * 0.075 * (1 - v), 1.44 + Math.cos(u * TAU) * 0.075 * (1 - v), 0.012], { con: "liscio", id: 181, col: [0.84, 0.82, 0.76] }, { tondo: true });
  stendi(m, LUMACA, 0, { con: "liscio", id: 181, col: ROSSO }, (x, y) => [-0.77 + x * 0.115, 1.44 + y * 0.115, 0.016]);
  adesivo(-0.77, 1.17, 0.16, 0.1, [0.72, 0.72, 0.34], 183);
  righe(-0.77, 1.243, 0.16, 3, [0.2, 0.24, 0.16], 183);
  // la vetrofania dei panini: verde scuro, così le parole si leggono anche con le bottiglie dietro
  adesivo(0.885, 1.5, 0.25, 0.32, [0.05, 0.14, 0.1], 0, 0.004);
  for (const [t, y, w] of [["TOAST", 1.7, 0.215], ["PANINI", 1.55, 0.225]] as const) scrivi(m, { testo: t, mano: "pennarello", x: 0.885, y, alta: 0.075, larga: w, aria: 0.22 }, 0.012, [0.82, 0.83, 0.2], "liscio", 0);
  adesivo(0.9, 1.2, 0.16, 0.13, [0.86, 0.84, 0.78], 181);
  righe(0.9, 1.3, 0.16, 5, [0.35, 0.33, 0.32], 181);
  // soglia e zerbino
  m.scatola([0, 0, 0.09], [2.16, 0.03, 0.24], { con: "pietra", id: 0, col: [0.5, 0.49, 0.46] }, 2);
  m.scatola([-0.12, 0, 0.62], [1.5, 0.014, 0.66], { con: "stoffa", id: 184, col: [0.1, 0.1, 0.11] }, 3);
}

/** Il cartellone dei gelati, inventati tutti: testata rossa con la lumaca, e tre file di figurine. Il piede al centro, sta su z = 0. */
function gelati(m: Maglia, w: number, h: number, id: number, seme: number, con: Modo["con"] = "liscio"): void {
  const r = dado(seme);
  const q = (x: number, y: number, a: number, b: number, z: number, col: Colore) => m.quadro([x - a / 2, y, z], [x + a / 2, y, z], [x + a / 2, y + b, z], [x - a / 2, y + b, z], { con, id, col });
  q(0, 0, w, h, 0, [0.9, 0.87, 0.79]);
  const testa = h * 0.2;
  q(0, h - testa - 0.012, w - 0.03, testa, 0.003, ROSSO);
  const kk = Math.min(testa * 0.95, w * 0.27);
  stendi(m, LUMACA.map((t) => t.map((due) => due.map(([x, y]) => [-w * 0.31 + x * kk, h - testa * 0.56 - 0.006 + y * kk] as const) as unknown as (typeof t)[number])), 0.006, { con, id, col: PANNA });
  scrivi(m, { testo: "GELATI", mano: "pennarello", x: w * 0.14, y: h - testa * 0.8, alta: testa * 0.5, larga: w * 0.5, aria: 0.16 }, 0.006, PANNA, con, id);
  const fondi: Colore[] = [[0.45, 0.68, 0.72], [0.9, 0.72, 0.3], [0.82, 0.5, 0.55]];
  const gusti: Colore[] = [[0.35, 0.18, 0.11], [0.93, 0.85, 0.66], [0.8, 0.27, 0.32], [0.5, 0.66, 0.38], [0.92, 0.6, 0.25]];
  const [file, colonne] = [3, 3];
  const alta = (h - testa - 0.05) / file;
  const largo = (w - 0.03) / colonne;
  let strato = 0.005;
  for (let j = 0; j < file; j++) {
    const y = 0.02 + j * alta;
    q(0, y, w - 0.03, alta - 0.012, 0.003, fondi[(j + seme) % 3]);
    for (let i = 0; i < colonne; i++) {
      const x = -w / 2 + 0.015 + (i + 0.5) * largo;
      const a = gusti[Math.floor(r() * 5)];
      const b = gusti[Math.floor(r() * 5)];
      const s = Math.min(largo * 0.78, alta * 0.46);
      const y0 = y + alta / 2 - 0.9 * s;
      const pieno = (p: readonly (readonly [number, number, number])[], col: Colore) => stendi(m, [bordi({ taglio: "o", p: p.map(([X, Y, W]) => [x + X * s, y0 + Y * s, W * s]) })], (strato += 0.0004), { con, id, col });
      if (j === 1) { // i coni
        pieno([[0, 0, 0.03], [0, 1, 0.48]], [0.78, 0.55, 0.28]);
        pieno([[0, 0.92, 0.5], [0, 1.1, 0.58], [0, 1.4, 0.5], [0, 1.65, 0.12]], a);
      } else if ((i + j) % 2) { // gli stecchi
        pieno([[0, 0, 0.08], [0, 0.6, 0.08]], [0.85, 0.7, 0.45]);
        pieno([[0, 0.5, 0.36], [0, 0.6, 0.42], [0, 1.4, 0.42], [0, 1.62, 0.34], [0, 1.76, 0.08]], a);
        pieno([[0, 1.25, 0.42], [0, 1.42, 0.42], [0, 1.62, 0.34], [0, 1.76, 0.08]], b);
      } else { // le coppette
        pieno([[0, 0.1, 0.34], [0, 0.75, 0.54]], [0.94, 0.92, 0.86]);
        pieno([[0, 0.72, 0.54], [0, 0.95, 0.5], [0, 1.25, 0.34], [0, 1.42, 0.05]], a);
        pieno([[0, 0.36, 0.42], [0, 0.5, 0.465]], ROSSO);
      }
    }
  }
}

/** Una sedia di plastica coi braccioli: il centro della seduta in zero, guarda verso +z. */
export function sedia(m: Maglia, tinta: Colore, id: number): void {
  const modo = { con: "liscio" as const, id, col: tinta };
  const guscio = (u: number, v: number, fuori: number): V3 => {
    // lo schienale abbraccia, e in cima è tondo
    const a = lerp(-1, 1, u);
    const cima = 0.43 * (1 - 0.2 * Math.abs(a) ** 3.5);
    const y = SEDIA + 0.015 + v * cima;
    return [a * (0.235 + 0.02 * v), y, -0.225 - 0.12 * v + 0.085 * a * a - fuori];
  };
  m.foglio(14, 10, (u, v) => guscio(u, v, 0), modo);
  m.foglio(14, 10, (u, v) => guscio(1 - u, v, 0.018), modo);
  m.foglio(14, 1, (u, v) => guscio(u, 1, v * 0.018), modo);
  // la lumaca, sul dietro
  stendi(m, LUMACA, 0, { con: "liscio", id, col: PANNA }, (x, y) => { const [a, b, c] = guscio(0.5 - x * 0.36, 0.56 + y * 0.44, 0.022); return [a, b, c]; });
  // le tre fessure
  for (const x of [-0.24, 0, 0.24]) stendi(m, [bordi({ taglio: "o", p: [[x, 0.2, 0.03], [x, 0.76, 0.03]] })], 0, { con: "liscio", id, col: scala(tinta, 0.4) }, (a, b) => guscio(0.5 + a, b, -0.004));
  m.foglio(10, 8, (u, v) => { const [a, b] = [lerp(-1, 1, u), lerp(-1, 1, v)]; return [a * (0.235 + 0.012 * b), SEDIA - 0.012 * (1 - a * a) * (1 - b * b) - 0.02 * Math.max(0, b) ** 4, -b * -0.225]; }, modo, { specchio: true });
  m.foglio(10, 1, (u, v) => { const a = lerp(-1, 1, u); return [a * 0.247, SEDIA - 0.02 - (1 - v) * 0.045, 0.225]; }, modo);
  for (const s of [-1, 1]) {
    m.tubo([[s * 0.285, 0, 0.25, 0.019], [s * 0.262, 0.44, 0.215, 0.025], [s * 0.272, 0.625, 0.19, 0.022]], modo, { giro: 8, fitto: 3 });
    m.tubo([[s * 0.272, 0.635, 0.215, 0.03, 0.014], [s * 0.285, 0.65, 0.02, 0.03, 0.013], [s * 0.245, 0.655, -0.24, 0.024, 0.014]], modo, { giro: 8, fitto: 4, avanti: [0, 1, 0] });
    m.tubo([[s * 0.27, 0, -0.33, 0.019], [s * 0.235, 0.44, -0.215, 0.024]], modo, { giro: 8 });
    m.foglio(1, 6, (u, v) => [s * (0.236 + 0.012 * v), SEDIA - 0.05 * u, lerp(-0.22, 0.22, v)], modo);
  }
}
/** Il tavolino quadrato con gli angoli tondi, e quello che ci è rimasto sopra. */
export function tavolo(m: Maglia, tinta: Colore, id: number, seme: number): void {
  const modo = { con: "liscio" as const, id, col: tinta };
  const orlo = (u: number, k: number): [number, number] => { const a = u * TAU; const [s, c] = [Math.sin(a), Math.cos(a)]; return [Math.sign(s) * Math.abs(s) ** 0.42 * 0.41 * k, Math.sign(c) * Math.abs(c) ** 0.42 * 0.41 * k]; };
  m.foglio(48, 3, (u, v) => { const [x, z] = orlo(u, 1 - v); return [x, 0.72, z]; }, modo, { tondo: true });
  m.foglio(48, 2, (u, v) => { const [x, z] = orlo(u, 1 + 0.012 * Math.sin(v * Math.PI)); return [x, 0.665 + v * 0.055, z]; }, modo, { tondo: true });
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.tubo([[a * 0.36, 0, b * 0.36, 0.027], [a * 0.325, 0.67, b * 0.325, 0.04]], modo, { giro: 8, quadro: 0.6 });
  const r = dado(seme);
  // due bicchieri di birra a metà, la bottiglia, il mazzo di carte, il posacenere
  const vetro = (x: number, z: number, G: readonly (readonly [number, number, Colore])[], n: number) => m.foglio(14, G.length - 1, (u, v) => { const [q, y] = G[Math.round(v * (G.length - 1))]; return [x + Math.sin(u * TAU) * q, 0.72 + y, z + Math.cos(u * TAU) * q]; }, { con: "liscio", id: n, col: (_u, v) => G[Math.round(v * (G.length - 1))][2] }, { tondo: true });
  const birra: Colore = [0.86, 0.55, 0.13];
  const chiaro: Colore = [0.62, 0.64, 0.6];
  for (const [x, z, piena] of [[-0.2, 0.17, 0.075], [0.23, 0.07, 0.045]] as const) vetro(x, z, [[0, 0, birra], [0.028, 0, birra], [0.031, piena - 0.001, birra], [0.031, piena, [0.95, 0.92, 0.82]], [0.032, piena + 0.016, [0.95, 0.92, 0.82]], [0.032, piena + 0.017, chiaro], [0.036, 0.135, chiaro], [0.033, 0.135, scala(chiaro, 0.6)], [0, piena + 0.017, [0.9, 0.86, 0.74]]], 185);
  const bruno: Colore = [0.16, 0.085, 0.04];
  vetro(0.06, -0.15, [[0, 0, bruno], [0.031, 0, bruno], [0.031, 0.045, bruno], [0.0315, 0.046, PANNA], [0.0315, 0.105, PANNA], [0.031, 0.106, bruno], [0.031, 0.15, bruno], [0.014, 0.19, bruno], [0.0125, 0.255, bruno], [0, 0.255, bruno]], 186);
  vetro(-0.05, 0.24, [[0, 0.004, [0.3, 0.3, 0.3]], [0.05, 0, chiaro], [0.055, 0.028, chiaro], [0.045, 0.028, chiaro], [0.04, 0.01, [0.3, 0.29, 0.28]], [0, 0.01, [0.24, 0.23, 0.22]]], 187);
  for (let i = 0; i < 4; i++) m.dove([0.12 + 0.045 * i * r(), 0.721 + i * 0.0015, 0.25 - 0.02 * i], giroY(0.5 - 0.6 * r()), () => m.scatola([0, 0, 0], [0.056, 0.0012, 0.09], { con: "liscio", id: 188, col: i % 2 ? [0.3, 0.4, 0.6] : [0.92, 0.88, 0.78] }));
}

/** L'ombrellone rosso: otto spicchi, l'orlo bianco che cola su uno spicchio sì e uno no, e la lumaca sugli altri. Il palo in zero. */
export function ombrellone(m: Maglia, id: number, giro: number): void {
  const [R, cima, giu] = [1.12, 2.42, 0.44];
  const pelle = (a: number, q: number, alza = 0): V3 => {
    // fra una stecca e l'altra la tela tira dritta e scende un filo
    const s = (((a / TAU) * 8) % 1 + 1) % 1;
    const teso = Math.cos(Math.PI / 8) / Math.cos((s - 0.5) * (TAU / 8));
    const x = q * R * lerp(1, teso, 0.9);
    return [Math.sin(a + giro) * x, cima - giu * (0.55 * q + 0.45 * q * q) - 0.03 * Math.sin(Math.PI * s) * q + alza, Math.cos(a + giro) * x];
  };
  // ogni spicchio è un telo suo, così il rosso e il bianco si toccano con un taglio netto
  const onda = (u: number) => 0.76 - 0.1 * Math.sin(u * Math.PI) - 0.04 * Math.sin(u * TAU * 2.5 + 1);
  for (let i = 0; i < 8; i++) {
    const a = (u: number) => ((i + clamp(u, 0.0005, 0.9995)) / 8) * TAU;
    m.foglio(24, 24, (u, v) => pelle(a(u), 1 - v), { con: "stoffa", id, col: ROSSO });
    if (i % 2) m.foglio(24, 10, (u, v) => pelle(a(u), lerp(1, onda(u), v), 0.004), { con: "stoffa", id, col: PANNA });
    // la balza, con l'orlo a onde
    const orlo = (da: number, fin: number, col: Colore) => m.foglio(24, 3, (u, v) => {
      const [x, y, z] = pelle(a(u), 1);
      const q = lerp(fin, da, v);
      return [x * (1 + 0.012 * q), y + (da ? 0 : 0.004) - (0.13 + 0.025 * Math.sin(u * Math.PI)) * q, z * (1 + 0.012 * q)];
    }, { con: "stoffa", id, col });
    orlo(0, 0.88, i % 2 ? PANNA : ROSSO);
    orlo(0.88, 1, PANNA);
  }
  for (let i = 0; i < 8; i++) if (i % 2 === 0) {
    const c = ((i + 0.5) / 8) * TAU;
    stendi(m, LUMACA, 0, { con: "stoffa", id, col: PANNA }, (x, y) => { const q = 0.66 - y * 0.36; return pelle(c + (x * 0.4) / (R * q), q, 0.012); });
  }
  m.palla([0, cima + 0.03, 0], [0.03, 0.045, 0.03], { con: "liscio", id: 189, col: PANNA }, 10, 8);
  m.tubo([[0, 0.06, 0, 0.02], [0, cima, 0, 0.02]], { con: "liscio", id: 189, col: [0.8, 0.77, 0.7] }, { giro: 10 });
  for (let i = 0; i < 8; i++) { const p = pelle((i / 8) * TAU, 0.97, -0.02); m.tubo([[0, cima - 0.07, 0, 0.006], [p[0], p[1], p[2], 0.005]], { con: "liscio", id: 189, col: [0.7, 0.68, 0.62] }, { giro: 5 }); }
  m.foglio(20, 3, (u, v) => { const [q, y] = [[0.2, 0], [0.2, 0.05], [0.06, 0.1], [0.022, 0.12]][Math.round(v * 3)]; return [Math.sin(u * TAU) * q, y, Math.cos(u * TAU) * q]; }, { con: "liscio", id: 189, col: [0.72, 0.7, 0.64] }, { tondo: true });
}

/** Una cassetta di cotto col lauro. `piante`: dove sta ognuna lungo la cassetta e quanto è alta (metri da terra). */
export function vaso(m: Maglia, id: number, piante: readonly (readonly [number, number])[], seme: number): void {
  const [L, H, P] = [0.96, 0.36, 0.34];
  const giro = (y: number, k: number): V3[] => { const [a, b] = [(L / 2) * k, (P / 2) * (1 - (1 - k) * 2)]; const s = 0.04; return [[-a + s, y, b], [a - s, y, b], [a, y, b - s], [a, y, -b + s], [a - s, y, -b], [-a + s, y, -b], [-a, y, -b + s], [-a, y, b - s]]; };
  const profilo: [number, number][] = [[0.03, 0.9], [0.06, 0.91], [0.27, 0.965], [0.28, 0.985], [0.355, 1.0], [H, 0.995], [H, 0.95], [0.3, 0.94]];
  const A = profilo.map(([y, k]) => giro(y, k));
  // i lati dritti: ogni faccia i suoi punti, così gli spigoli restano spigoli
  for (let f = 0; f < 8; f++) m.foglio(f % 2 ? 1 : 6, profilo.length - 1, (u, v) => { const g = A[Math.round(v * (profilo.length - 1))]; const [p, q] = [g[f], g[(f + 1) % 8]]; return piu(per(p, 1 - u), per(q, u)); }, { con: "pietra", id, col: (_u, v) => mescola(COTTO, scala(COTTO, 0.62), (1 - v) ** 2 * 0.8) });
  m.scatola([0, 0, 0], [L * 0.98, 0.03, P * 0.95], { con: "pietra", id, col: scala(COTTO, 0.72) });
  m.foglio(8, 3, (u, v) => [lerp(-0.45, 0.45, u), 0.315, lerp(0.15, -0.15, v)], { con: "pietra", id: 0, col: [0.13, 0.095, 0.07] });
  const r = dado(seme);
  const verdi: Colore[] = [[0.33, 0.52, 0.29], [0.4, 0.58, 0.3], [0.26, 0.43, 0.27], [0.54, 0.62, 0.3], [0.56, 0.42, 0.26]];
  for (const [x, alta] of piante) {
    const cima: V3 = [x + 0.06 * (r() - 0.5), alta, 0.05 * (r() - 0.5)];
    const punto = (u: number): V3 => [lerp(x, cima[0], u) + 0.02 * Math.sin(u * 5 + x * 9), lerp(0.31, cima[1], u), lerp(0, cima[2], u)];
    m.tubo([0, 0.35, 0.7, 1].map((u) => [...punto(u), 0.009 * (1.3 - u)]), { con: "legno", id, col: [0.3, 0.2, 0.13] }, { giro: 6, fitto: 3 });
    if (alta > 1) m.tubo([[x + 0.03, 0.31, -0.03, 0.006], [x + 0.015, alta * 0.94, -0.02, 0.005]], { con: "legno", id, col: [0.6, 0.45, 0.26] }, { giro: 5 });
    const rami = Math.round((alta - 0.31) * 34);
    for (let i = 0; i < rami; i++) {
      const u = lerp(0.14, 1, (i + r()) / rami);
      const o = punto(u);
      const verso = i * 2.4 + r();
      const sporge = (alta > 1 ? 0.2 : 0.15) * (0.55 + 0.6 * Math.sin(Math.PI * clamp(u * 0.86 + 0.08))) * (0.6 + 0.6 * r());
      const capo: V3 = [o[0] + Math.sin(verso) * sporge, o[1] + 0.05 + 0.07 * r(), o[2] + Math.cos(verso) * sporge * 0.72];
      m.tubo([[...o, 0.0035], [...capo, 0.0025]], { con: "legno", id: 0, col: [0.26, 0.2, 0.12] }, { giro: 4, capi: false });
      for (let k = 0; k < 6; k++) {
        const g = verso + (k - 2.5) * 0.85 + 0.5 * r();
        const base = piu(per(o, 0.42 - 0.07 * k), per(capo, 0.58 + 0.07 * k));
        const su = 0.35 + 1.0 * r() + (u > 0.93 ? 0.6 : 0);
        const lungo = 0.09 + 0.045 * r();
        const asse = unita([Math.sin(g), su, Math.cos(g) * 0.9]);
        const lato = unita([Math.cos(g), 0.35 * (r() - 0.5), -Math.sin(g)]);
        const verde = mescola(verdi[Math.floor(r() * (u > 0.8 ? 5 : 3))], [0.12, 0.2, 0.1], 0.35 * r());
        m.foglio(2, 5, (a, b) => { const w = 0.029 * Math.sin(Math.PI * Math.min(1, b * 0.94 + 0.03)) ** 0.8; const c = (a - 0.5) * 2; return piu(piu(base, per(asse, b * lungo)), piu(per(lato, c * w), [0, 0.006 * Math.abs(c) - 0.035 * b * b * lungo * 8, 0])); }, { con: "liscio", id: 150 + (i % 3), col: (a) => (a === 0.5 ? mescola(verde, [0.6, 0.66, 0.35], 0.22) : verde) });
      }
    }
  }
}

function perTerra(m: Maglia, acceso: boolean): void {
  // il chiaro della porta sul cemento: un trapezio che si apre e si perde
  const chiaro = (x: number, z: number): number => {
    if (!acceso || z < 0) return 0;
    const [a, b] = [-0.5 - 0.42 * z, 0.74 + 0.34 * z];
    const bordo = 0.05 + 0.17 * z;
    return clamp((x - a) / bordo + 0.5) * clamp((b - x) / bordo + 0.5) * Math.exp(-z / 1.9);
  };
  const luce: Colore = [1.0, 0.68, 0.34];
  const terra = (base: Colore, x: number, z: number): Colore => {
    const c = mescola(base, NERO, clamp((Math.hypot(x * 0.82, (z - 1) * 0.92) - 2.7) / 3.6) ** 0.8 * 0.97);
    return mescola(c, luce, 0.62 * chiaro(x, z));
  };
  const cemento: Colore = [0.4, 0.395, 0.38];
  m.foglio(150, 60, (u, v) => [lerp(-9, 9, u), 0, lerp(2.5, 0, v)], { con: "pietra", id: 0, col: (u, v) => terra(cemento, lerp(-9, 9, u), lerp(2.5, 0, v)) }, { riposo: (u, v) => [u * 18, v * 2.5, 2] });
  // i giunti del cemento
  for (const x of [-4.4, -2.1, 0.2, 2.5, 4.8]) m.foglio(1, 16, (u, v) => [x + u * 0.014, 0.003, lerp(2.5, 0.05, v)], { con: "liscio", id: 0, col: (_u, v) => scala(terra(cemento, x, lerp(2.5, 0.05, v)), 0.55) });
  // l'asfalto, col bordo mangiato
  const morso = (x: number) => 2.5 + 0.035 * Math.sin(x * 3.1) + 0.02 * Math.sin(x * 11.3 + 1);
  m.foglio(150, 40, (u, v) => { const x = lerp(-9, 9, u); return [x, v > 0.999 ? 0.004 : -0.012, lerp(9, morso(x), v)]; }, { con: "liscio", id: 0, col: (u, v) => terra([0.34, 0.34, 0.36], lerp(-9, 9, u), lerp(9, 2.5, v)) }, { riposo: (u, v) => [u * 36, v * 13, 5] });
  // l'erba secca che esce fra cemento e asfalto, e due mozziconi
  const r = dado(51);
  for (let i = 0; i < 110; i++) {
    const x = lerp(-4.6, 4.6, r());
    if (x > -1.2 && x < 0.1 && r() < 0.8) continue;
    const h = 0.03 + 0.05 * r();
    const g = (r() - 0.5) * 0.05;
    const col = mescola(mescola([0.3, 0.34, 0.16], [0.5, 0.43, 0.24], r()), NERO, clamp((Math.abs(x) - 2.6) / 3));
    m.quadro([x - 0.004, 0, 2.5], [x + 0.004, 0, 2.5], [x + g + 0.001, h, 2.52], [x + g - 0.001, h, 2.52], { con: "liscio", id: 0, col });
  }
  for (const [x, z, a] of [[-0.62, 1.52, 0.4], [0.18, 1.86, 1.9], [1.32, 0.86, 2.6]]) m.dove([x, 0.006, z], giroY(a), () => { m.scatola([0, 0, 0], [0.032, 0.007, 0.007], { con: "liscio", id: 0, col: [0.88, 0.86, 0.8] }); m.scatola([0.022, 0, 0], [0.014, 0.0072, 0.0072], { con: "liscio", id: 0, col: [0.75, 0.48, 0.24] }); });
}

export function osteria(m: Maglia, acceso: boolean): void {
  perTerra(m, acceso);
  facciata(m);
  FINESTRE.forEach((x, i) => persiane(m, x, acceso && i === 2));
  porta(m, acceso);
  insegne(m, acceso);
  // il pluviale che finisce a metà muro, i chiodi, il filo lasco fra le finestre, lo sportello del contatore
  m.tubo([[-3.02, 6.95, 0.09, 0.05], [-3.02, 4.92, 0.09, 0.05]], { con: "liscio", id: 154, col: [0.13, 0.13, 0.15] }, { giro: 12 });
  m.tubo([[-3.13, 4.88, 0.07, 0.03], [-2.75, 4.86, 0.05, 0.022]], { con: "liscio", id: 154, col: [0.19, 0.13, 0.11] }, { giro: 8 });
  m.tubo([[-0.76, 5.06, 0.025, 0.006], [-0.3, 4.93, 0.025, 0.005], [0.2, 4.95, 0.025, 0.005], [0.62, 5.13, 0.025, 0.006]], { con: "liscio", id: 0, col: [0.09, 0.07, 0.07] }, { giro: 5, fitto: 8 });
  for (const [x, y] of [[-0.76, 5.06], [0.62, 5.13], [-2.95, 4.02], [-2.93, 3.2], [2.85, 5.2]]) m.palla([x, y, 0.02], [0.022, 0.022, 0.02], { con: "liscio", id: 0, col: [0.1, 0.075, 0.07] }, 8, 6);
  m.scatola([3.86, 1.42, 0.03], [0.56, 0.5, 0.06], { con: "liscio", id: 154, col: [0.47, 0.5, 0.52] }, 2);
  m.scatola([3.86, 1.45, 0.062], [0.49, 0.44, 0.012], { con: "liscio", id: 155, col: [0.52, 0.55, 0.57] }, 2);
  m.palla([4.05, 1.66, 0.075], [0.016, 0.022, 0.01], { con: "liscio", id: 0, col: [0.12, 0.12, 0.12] }, 8, 6);
  // i manifesti dei gelati ai lati della porta
  for (const [x, s] of [[-1.4, 4], [1.4, 9]]) m.dove([x, 1.06, 0.024], giroZ(0), () => { m.scatola([0, -0.015, -0.009], [0.46, 1.1, 0.012], { con: "liscio", id: 150, col: [0.8, 0.78, 0.72] }); gelati(m, 0.44, 1.07, 151, s); });
  // il bidone rosso col coperchio a cupola
  m.dove([-0.9, 0, 0.44], giroY(0.3), () => {
    m.foglio(28, 6, (u, v) => { const a = u * TAU; const q = 0.155 + 0.035 * v; return [Math.sin(a) * q, v * 0.6, Math.cos(a) * q]; }, { con: "liscio", id: 152, col: ROSSO }, { tondo: true });
    m.foglio(28, 8, (u, v) => { const a = u * TAU; const G = [[0.2, 0.585], [0.212, 0.59], [0.212, 0.635], [0.2, 0.64], [0.194, 0.72], [0.17, 0.79], [0.12, 0.835], [0.06, 0.852], [0, 0.855]][Math.round(v * 8)]; return [Math.sin(a) * G[0], G[1], Math.cos(a) * G[0]]; }, { con: "liscio", id: 153, col: ROSSO }, { tondo: true });
    m.foglio(8, 1, (u, v) => { const a = lerp(-0.55, 0.55, u); const [q, y] = [lerp(0.201, 0.19, v), lerp(0.655, 0.75, v)]; return [Math.sin(a) * q, y, Math.cos(a) * q * 1.01]; }, { con: "liscio", id: 154, col: scala(ROSSO, 0.55) });
    stendi(m, LUMACA, 0, { con: "liscio", id: 152, col: PANNA }, (x, y) => { const q = 0.18; return [Math.sin((x * 0.2) / q) * (q + 0.004), 0.36 + y * 0.2, Math.cos((x * 0.2) / q) * (q + 0.004)]; });
  });
  // i tavolini
  TAVOLI.forEach(([x, z], i) => m.dove([x, 0, z], giroY(0.05 - 0.1 * i), () => tavolo(m, scala(ROSSO, 0.96), 170 + i, 5 + i)));
  SEDIE.forEach(([x, z, yaw], i) => m.dove([x, 0, z], giroY(yaw), () => sedia(m, scala(ROSSO, 0.92 + 0.05 * (i % 3)), 173 + i)));
  m.dove([1.05, 0, 1.62], giroZ(0.012), () => ombrellone(m, 180, -0.36));
  m.dove([-3.85, 0, 1.62], giroZ(-0.012), () => ombrellone(m, 180, -0.1));
  // le cassette di lauro: alte dove non si siede nessuno, basse davanti a chi parla
  ([[0.88, 160, [[-0.2, 1.36], [0.06, 0.74], [0.3, 0.66]]], [1.92, 161, [[-0.28, 0.66], [0.02, 0.6], [0.3, 0.68]]], [2.96, 162, [[-0.3, 0.64], [0, 0.7], [0.26, 0.62]]], [4.0, 160, [[-0.2, 1.38], [0.24, 1.2]]], [-2.2, 161, [[-0.3, 0.68], [0.05, 0.72], [0.4, 1.24]]], [-3.28, 162, [[-0.28, 0.66], [0.2, 0.7]]], [-4.36, 160, [[-0.36, 1.36], [-0.08, 1.1]]]] as const)
    .forEach(([x, id, piante], i) => m.dove([x, 0, 2.2], giroY(0.03 * ((i % 3) - 1)), () => vaso(m, id, piante as readonly (readonly [number, number])[], 40 + i * 7)));
  // il cartellone a cavalletto sul marciapiede
  m.dove([-1.4, 0, 2.5], giroY(0.12), () => {
    const ferro = { con: "liscio" as const, id: 163, col: [0.5, 0.52, 0.53] as Colore };
    for (const s of [1, -1]) m.dove([0, 0, s * 0.17], giroX(-0.13 * s), () => { m.tubo([[-0.28, 0, 0, 0.013], [-0.28, 1.12, 0, 0.013], [-0.24, 1.18, 0, 0.013], [0.24, 1.18, 0, 0.013], [0.28, 1.12, 0, 0.013], [0.28, 0, 0, 0.013]], ferro, { giro: 8, fitto: 3 }); });
    m.dove([0, 0, 0.17], dopo(giroX(-0.13), giroZ(0)), () => { m.scatola([0, 0.09, 0], [0.54, 1.05, 0.02], { con: "liscio", id: 164, col: [0.42, 0.43, 0.44] }); m.dove([0, 0.1, 0.012], giroZ(0), () => gelati(m, 0.52, 1.03, 164, 6)); });
  });
}

/** La sera: un lampione dall'altra parte della strada prende le facce, il resto lo fanno le insegne. */
export const SERA_OSTERIA: Ora = {
  sole: unita([-0.3, 0.26, 0.92]),
  luce: [0.78, 0.67, 0.55],
  ombra: [0.23, 0.25, 0.4],
  terra: [0.23, 0.19, 0.23],
  cielo: { alto: [0.035, 0.045, 0.1], basso: [0.1, 0.1, 0.17], nuvole: [0.1, 0.1, 0.16], quante: 0.3 },
  aria: { colore: [0.07, 0.08, 0.15], metri: 90 },
  alone: 0,
};
export const CHIUSO: Ora = { ...SERA_OSTERIA, luce: [0.2, 0.26, 0.44], ombra: [0.17, 0.21, 0.36], terra: [0.09, 0.1, 0.18] };

export const OSTERIA: Luogo = {
  disegna: osteria,
  acceso: SERA_OSTERIA,
  spento: CHIUSO,
  // la televisione in alto nel bar: c'è sempre una partita, e la luce cambia quando cambia l'inquadratura
  vivo: (m, t, acceso) => {
    if (!acceso) return;
    const n = Math.floor(t / 1.7);
    const campo = dado(n * 17 + 3)();
    m.scatola([0.3, 1.98, -1.4], [0.6, 0.38, 0.05], { con: "luce", id: 176, col: vede([0.015, 0.015, 0.02]) });
    m.quadro([0.03, 2.01, -1.37], [0.57, 2.01, -1.37], [0.57, 2.33, -1.37], [0.03, 2.33, -1.37], { con: "luce", id: 177, col: (_u, v) => vede(v > 0.8 ? [0.25, 0.4, 0.6] : campo > 0.25 ? [0.12 + 0.05 * campo, 0.45 + 0.1 * campo, 0.16] : [0.5, 0.45, 0.42]) }, 5);
    // i giocatori: puntini che corrono tutti dalla stessa parte
    if (campo > 0.25) for (let i = 0; i < 7; i++) {
      const r = dado(n * 31 + i);
      const x = 0.08 + 0.44 * ((((r() + (t - n * 1.7) * 0.09 * (campo > 0.6 ? 1 : -1)) % 1) + 1) % 1);
      const y = 2.05 + 0.17 * r();
      m.quadro([x - 0.005, y, -1.365], [x + 0.005, y, -1.365], [x + 0.005, y + 0.026, -1.365], [x - 0.005, y + 0.026, -1.365], { con: "luce", id: 177, col: vede(i % 2 ? [0.9, 0.9, 0.9] : [0.7, 0.06, 0.08]) });
    }
  },
  lumi: (_t, acceso) => acceso ? [
    { dove: [0.1, 2.25, 0.62], colore: [1.7, 1.02, 0.46], raggio: 3.9 },
    { dove: [-0.04, 3.6, 0.75], colore: [1.9, 1.35, 0.7], raggio: 3.3 },
    { dove: [-0.2, 2.6, 0.55], colore: [0.05, 0.5, 0.26], raggio: 1.5 },
    { dove: [-1.5, 3.3, 0.7], colore: [0.3, 0.45, 0.85], raggio: 1.5 },
  ] : [],
  ombre: { attorno: [0, 1.3, 0.9], raggio: 4.6 },
  posti: {
    tavolo_sinistra: { x: 1.62, z: 1.02, yaw: 0.95, seduta: SEDIA },
    tavolo_centro: { x: 2.35, z: 0.5, yaw: 0, seduta: SEDIA },
    tavolo_destra: { x: 3.1, z: 1.02, yaw: -0.95, seduta: SEDIA },
    altro_tavolo_sinistra: { x: -3.68, z: 1.05, yaw: 0.95, seduta: SEDIA },
    altro_tavolo_centro: { x: -2.95, z: 0.5, yaw: 0, seduta: SEDIA },
    altro_tavolo_destra: { x: -2.2, z: 1.0, yaw: -0.95, seduta: SEDIA },
    porta: { x: -0.05, z: 0.85, yaw: 0 },
    porta_sinistra: { x: -0.38, z: 1.15, yaw: 0.25 },
    porta_destra: { x: 0.24, z: 1.15, yaw: -0.25 },
    sulla_soglia: { x: 0.1, z: 0.12, yaw: 0 },
  },
};
/** Le riprese già provate: tutta la facciata, il tavolo di destra, davanti alla porta. */
export const RIPRESE = {
  facciata: { da: [0, 1.6, 10.6], a: [0, 2.27, 0], apre: 0.285 },
  tavolo: { da: [2.42, 1.35, 8.2], a: [2.38, 1.12, 0.8], apre: 0.135 },
  porta: { da: [-0.1, 1.45, 8.2], a: [-0.1, 1.45, 0.8], apre: 0.185 },
} as const satisfies Record<string, { da: V3; a: V3; apre: number }>;
