// luoghi/bar_battisti.ts — il bar trattoria di Monzoro, sede del Circolo Cesare Battisti, col piazzale davanti. Puro.
//
// Le misure vengono da una foto: lo zero è lo spigolo sinistro della facciata, x corre lungo il muro, z esce verso il piazzale.
// I pilastri battono ogni 7,44 metri. Due ore: la sera, col lampione del piazzale (BAR_SERA), e il tramonto della foto (BAR_TRAMONTO).
// Chi recita sta sul piazzale davanti all'insegna, sotto la gronda accanto alla porta, o sulla panca: vedi POSTI e RIPRESE.

import { TAU, clamp, dado, lerp } from "../motore/numeri";
import { type Colore, type Maglia, PASSO, PENNELLO, mescola } from "../motore/solido/maglia";
import { cespuglio, ciuffo } from "../motore/solido/natura";
import type { Lume, Ora, Ripresa } from "../motore/solido/quadro";
import { type V3, giroX, giroY, giroZ, per, piu, unita } from "../motore/solido/vet";
import { type Punto, insegnaCircolo, insegnaTrattoria, tavola } from "./bar_insegne";
import type { Luogo } from "./luogo";

// ————— le luci
/** Il lampione del piazzale, a sinistra di chi guarda: la sola luce. */
const SERA: Ora = {
  sole: unita([-0.46, 0.5, 0.82]),
  luce: [1.12, 0.9, 0.58],
  ombra: [0.25, 0.27, 0.42],
  terra: [0.24, 0.2, 0.24],
  cielo: { alto: [0.035, 0.045, 0.1], basso: [0.1, 0.1, 0.17], nuvole: [0.1, 0.1, 0.16], quante: 0.3 },
  aria: { colore: [0.07, 0.08, 0.15], metri: 90 },
  alone: 0,
};
const SERA_SPENTA: Ora = { ...SERA, luce: [0.1, 0.14, 0.27], ombra: [0.13, 0.16, 0.29], terra: [0.09, 0.1, 0.18] };
/** Il sole basso della foto: di taglio da sinistra, oro sul muro e azzurro nell'ombra. */
export const TRAMONTO: Ora = {
  sole: unita([-0.8, 0.36, 0.62]),
  luce: [1.3, 1.04, 0.7],
  ombra: [0.4, 0.45, 0.62],
  terra: [0.36, 0.33, 0.38],
  cielo: { alto: [0.2, 0.47, 0.86], basso: [0.6, 0.79, 0.95], nuvole: [0.56, 0.75, 0.93], quante: 0 },
  aria: { colore: [0.6, 0.66, 0.76], metri: 900 },
  alone: 0.12,
};
/** Il sole è appena andato giù. */
export const DOPO_IL_SOLE: Ora = { ...TRAMONTO, luce: [0.42, 0.44, 0.58], ombra: [0.3, 0.35, 0.52], terra: [0.24, 0.25, 0.36], cielo: { alto: [0.1, 0.19, 0.42], basso: [0.72, 0.52, 0.46], nuvole: [0.6, 0.45, 0.46], quante: 0 }, alone: 0 };

// ————— le misure (metri)
const CAMPATA = 7.44;
const FINE = 26.6;
const PIL = { largo: 0.63, fondo: 0.6, alto: 5.34 };
/** La falda dietro scende più in basso di quella davanti: nella foto il timpano è storto, ed è una delle cose che lo fanno riconoscere. */
const GRONDA = { z: 1.35, y: 5.66 };
const COLMO = { z: -2.25, y: 7.48 };
const DIETRO = { z: -7.0, y: 3.5 };
const SPORTO = -0.72;
const FONDO = -6.1;
const ROVESCIO = 0.16;
const CORDOLO = 5.6;
const AIUOLA = -3.7;
const BUIO: Colore = [0.035, 0.04, 0.07];
const MURO: Colore = [0.86, 0.78, 0.62];
const LEGNO: Colore = [0.33, 0.16, 0.1];
const VERDE: Colore = [0.07, 0.2, 0.15];
const RAME: Colore = [0.17, 0.11, 0.1];
const BRONZO: Colore = [0.25, 0.18, 0.14];

type Buco = { x: readonly [number, number]; y: readonly [number, number]; fa: "finestra" | "alta" | "porta" | "verde" | "chiara" };
const BUCHI: readonly Buco[] = [
  { x: [1.1, 1.92], y: [1.45, 2.78], fa: "finestra" }, { x: [2.62, 3.44], y: [1.45, 2.78], fa: "finestra" },
  { x: [0.55, 1.85], y: [4.3, 5.1], fa: "alta" }, { x: [2.64, 3.98], y: [4.3, 5.1], fa: "alta" }, { x: [6.44, 7.3], y: [4.3, 5.1], fa: "alta" },
  { x: [8.72, 9.98], y: [4.3, 5.1], fa: "alta" }, { x: [11.24, 12.62], y: [4.3, 5.1], fa: "alta" }, { x: [13.4, 14.6], y: [4.3, 5.1], fa: "alta" },
  { x: [8.8, 9.32], y: [1.0, 2.78], fa: "finestra" },
  { x: [11.22, 12.28], y: [0, 2.2], fa: "porta" }, { x: [13.42, 14.34], y: [0, 2.2], fa: "porta" },
  { x: [16.55, 17.32], y: [0, 2.16], fa: "verde" }, { x: [18.5, 19.5], y: [0, 2.16], fa: "chiara" },
  { x: [18.5, 19.9], y: [4.3, 5.1], fa: "alta" }, { x: [21.05, 21.9], y: [4.3, 5.1], fa: "alta" }, { x: [23.6, 24.7], y: [4.3, 5.1], fa: "alta" },
  { x: [23.0, 23.5], y: [1.4, 2.7], fa: "finestra" },
];

// ————— i pezzi
/** Mattoni veri, uno per uno, su un letto di malta: la parete parte da `o`, larga `w` lungo `a`, alta `h` lungo `b`. */
function mattoni(m: Maglia, o: V3, a: V3, b: V3, w: number, h: number, col: Colore, malta: Colore, seme: number, { lungo = 0.25, alto = 0.073, giunto = 0.011, vario = 1 } = {}, id = 151): void {
  const r = dado(seme);
  const n = unita([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  const p = (x: number, y: number, su = 0): V3 => piu(piu(o, piu(per(a, x), per(b, y))), per(n, su));
  m.quadro(p(0, 0), p(w, 0), p(w, h), p(0, h), { con: "liscio", id, col: malta }, Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const file = Math.round(h / alto);
  for (let j = 0; j < file; j++) {
    const [y0, y1] = [(j / file) * h + giunto / 2, ((j + 1) / file) * h - giunto / 2];
    for (let x = j % 2 ? -lungo / 2 : 0; x < w - 0.02; x += lungo) {
      const [x0, x1] = [Math.max(0, x + giunto / 2), Math.min(w, x + lungo - giunto / 2)];
      const k = r();
      const c = mescola(mescola(col, [0.48, 0.25, 0.17], 0.55 * k * vario), [0.78, 0.5, 0.33], r() < 0.16 ? 0.4 * vario : 0);
      if (x1 - x0 > 0.02) m.quadro(p(x0, y0, 0.007), p(x1, y0, 0.007), p(x1, y1, 0.007), p(x0, y1, 0.007), { con: "liscio", id, col: c });
    }
  }
}
const COTTO: Colore = [0.65, 0.39, 0.27];
const MALTA: Colore = [0.63, 0.52, 0.42];
/** Un pilastro: quattro facce di mattoni. `x` è il centro, `z` la faccia dietro. */
function pilastro(m: Maglia, x: number, z: number, w: number, d: number, h: number, seme: number): void {
  const [x0, x1, z1] = [x - w / 2, x + w / 2, z + d];
  mattoni(m, [x0, 0, z1], [1, 0, 0], [0, 1, 0], w, h, COTTO, MALTA, seme);
  mattoni(m, [x0, 0, z], [0, 0, 1], [0, 1, 0], d, h, COTTO, MALTA, seme + 1);
  mattoni(m, [x1, 0, z1], [0, 0, -1], [0, 1, 0], d, h, COTTO, MALTA, seme + 2);
  mattoni(m, [x1, 0, z], [-1, 0, 0], [0, 1, 0], w, h, COTTO, MALTA, seme + 3);
  m.quadro([x0, h, z1], [x1, h, z1], [x1, h, z], [x0, h, z], { con: "liscio", id: 151, col: COTTO });
}
/** Il muro della facciata, coi buchi veri: davanti a ogni buco c'è la sua spalletta. */
function facciata(m: Maglia, tinta: (x: number, y: number) => Colore): void {
  const X = [...new Set([0, FINE, ...BUCHI.flatMap((b) => b.x)])].sort((a, b) => a - b);
  const Y = [...new Set([0, 0.55, GRONDA.y + 0.5, ...BUCHI.flatMap((b) => b.y)])].sort((a, b) => a - b);
  const modo = { con: "liscio", id: 150 } as const;
  for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) {
    const [x0, x1, y0, y1] = [X[i], X[i + 1], Y[j], Y[j + 1]];
    if (BUCHI.some((b) => x0 >= b.x[0] && x1 <= b.x[1] && y0 >= b.y[0] && y1 <= b.y[1])) continue;
    const zoccolo = y1 <= 0.55;
    m.foglio(Math.max(1, Math.ceil((x1 - x0) / 0.09)), Math.max(1, Math.ceil((y1 - y0) / 0.09)), (u, v) => [lerp(x0, x1, u), lerp(y0, y1, v), zoccolo ? 0.012 : 0], { ...modo, col: (u, v) => { const [x, y] = [lerp(x0, x1, u), lerp(y0, y1, v)]; return zoccolo ? mescola([0.47, 0.46, 0.45], tinta(x, y), 0.18) : tinta(x, y); } });
  }
  for (const { x: [a, b], y: [c, d] } of BUCHI) {
    const z = -ROVESCIO;
    m.quadro([a, c, 0], [a, c, z], [a, d, z], [a, d, 0], { con: "liscio", id: 183, col: MURO });
    m.quadro([b, c, z], [b, c, 0], [b, d, 0], [b, d, z], { con: "liscio", id: 183, col: MURO });
    m.quadro([a, d, z], [b, d, z], [b, d, 0], [a, d, 0], { con: "liscio", id: 183, col: MURO });
    m.quadro([a, c, 0], [b, c, 0], [b, c, z], [a, c, z], { con: "liscio", id: 183, col: COTTO });
  }
}
/** Un telaio: quattro liste attorno a un buco e, se serve, quella in mezzo. */
function telaio(m: Maglia, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], z: number, w: number, col: Colore, mezzo = false, id = 157): void {
  const modo = { con: "liscio", id, col } as const;
  for (const x of mezzo ? [x0 + w / 2, (x0 + x1) / 2, x1 - w / 2] : [x0 + w / 2, x1 - w / 2]) m.scatola([x, y0, z], [w, y1 - y0, 0.05], modo);
  for (const y of [y0, y1 - w]) m.scatola([(x0 + x1) / 2, y, z], [x1 - x0, w, 0.05], modo);
}
/** Quello che c'è nei buchi: vetri, porte, davanzali di mattoni. */
function infissi(m: Maglia, vetro: Colore, aperto: boolean): void {
  const z = -ROVESCIO;
  BUCHI.forEach(({ x, y, fa }, i) => {
    const [cx, w, h] = [(x[0] + x[1]) / 2, x[1] - x[0], y[1] - y[0]];
    if (y[0] > 0.2) mattoni(m, [x[0] - 0.1, y[0] - 0.13, 0.075], [1, 0, 0], [0, 1, 0], w + 0.2, 0.13, COTTO, MALTA, 300 + i, { lungo: 0.075, alto: 0.13 }, 174);
    if (y[0] > 0.2) m.scatola([cx, y[0] - 0.13, 0.03], [w + 0.2, 0.132, 0.085], { con: "liscio", id: 174, col: COTTO });
    if (fa === "alta") {
      m.quadro([x[0], y[0], z - 0.02], [x[1], y[0], z - 0.02], [x[1], y[1], z - 0.02], [x[0], y[1], z - 0.02], { con: "liscio", id: 158, col: vetro });
      // le tende tirate a metà, ognuna a modo suo
      for (const s of [-1, 1]) { const l = w * (0.16 + 0.12 * ((i * 7 + (s > 0 ? 3 : 0)) % 4) / 3); m.foglio(14, 1, (u, v) => [cx + s * (w / 2 - l * u), lerp(y[0], y[1], v), z - 0.015 + 0.012 * Math.sin(u * 22)], { con: "stoffa", id: 158, col: mescola(vetro, [0.62, 0.6, 0.52], 0.6) }, { specchio: s > 0 }); }
      telaio(m, x, y, z + 0.02, 0.06, VERDE, true);
    } else if (fa === "verde" || fa === "chiara") {
      const c: Colore = fa === "verde" ? VERDE : [0.47, 0.53, 0.45];
      m.scatola([cx, 0, z + 0.02], [w, h, 0.05], { con: "liscio", id: 159, col: c });
      telaio(m, x, y, z + 0.05, 0.05, mescola(c, [0.02, 0.05, 0.04], 0.5), false, 159);
      if (fa === "verde") { m.scatola([cx, 1.62, z + 0.055], [0.38, 0.26, 0.012], { con: "liscio", id: 171, col: [0.76, 0.75, 0.68] }); m.palla([x[1] - 0.1, 1.05, z + 0.09], [0.03, 0.03, 0.03], { con: "liscio", id: 171, col: [0.6, 0.58, 0.5] }, 10, 6); }
      else m.tubo([[x[0] + 0.1, 1.02, z + 0.1, 0.022], [x[1] - 0.1, 1.02, z + 0.1, 0.022]], { con: "liscio", id: 154, col: [0.25, 0.27, 0.25] }, { giro: 8 });
    } else {
      if (!aperto || x[0] > 15) m.quadro([x[0], y[0], z - 0.02], [x[1], y[0], z - 0.02], [x[1], y[1], z - 0.02], [x[0], y[1], z - 0.02], { con: "liscio", id: 158, col: mescola(vetro, [0.02, 0.025, 0.03], 0.6) });
      telaio(m, x, y, z + 0.02, fa === "porta" ? 0.085 : 0.05, fa === "porta" ? VERDE : [0.05, 0.08, 0.07]);
      if (fa === "porta") {
        m.scatola([cx, 0.085, z + 0.02], [w, 0.16, 0.045], { con: "liscio", id: 157, col: VERDE });
        m.tubo([[x[0] + 0.15, 0.95, z + 0.09, 0.014], [x[0] + 0.15, 1.35, z + 0.09, 0.014]], { con: "liscio", id: 154, col: [0.6, 0.55, 0.42] }, { giro: 8 });
        // gli avvisi attaccati al vetro, storti
        for (const [a, b, l, g] of i % 2 ? [[0.62, 1.5, 0.2, 0.03]] : [[0.4, 1.55, 0.2, -0.05], [0.44, 1.18, 0.21, 0.04]]) m.dove([x[0] + a, b, z + 0.05], giroZ(g), () => m.quadro([0, 0, 0], [l, 0, 0], [l, l * 1.4, 0], [0, l * 1.4, 0], { con: "liscio", id: 171, col: [0.72, 0.7, 0.62] }));
      }
    }
  });
}
/** Dentro è acceso: una parete calda, il bancone, le bottiglie, due lampade basse. Si vede solo dai vetri. */
function dentro(m: Maglia): void {
  const r = dado(77);
  const luce = (c: Colore, id = 158) => ({ con: "luce", id, col: c }) as const;
  for (const [a, b] of [[0.3, 7.1], [8.3, 16.4]]) {
    const z = -2.7;
    m.foglio(24, 12, (u, v) => [lerp(a, b, u), lerp(0, 3.1, v), z], { con: "luce", id: 158, col: (u, v) => mescola([0.5, 0.28, 0.1], [0.98, 0.68, 0.3], Math.sin(Math.PI * v) * (0.7 + 0.3 * Math.sin(u * 9))) });
    m.quadro([a, 0, -0.2], [b, 0, -0.2], [b, 0, z], [a, 0, z], luce([0.36, 0.21, 0.11], 159));
    m.quadro([a, 3.1, z], [b, 3.1, z], [b, 3.1, -0.2], [a, 3.1, -0.2], luce([0.6, 0.4, 0.18]));
    for (const [x, q] of [[a, 1], [b, -1]] as const) m.quadro([x, 0, q > 0 ? -0.2 : z], [x, 0, q > 0 ? z : -0.2], [x, 3.1, q > 0 ? z : -0.2], [x, 3.1, q > 0 ? -0.2 : z], luce([0.6, 0.37, 0.15]));
    // il bancone e le mensole
    m.scatola([(a + b) / 2, 0, z + 0.75], [b - a - 0.9, 1.08, 0.5], luce([0.34, 0.16, 0.075], 160));
    for (let x = a + 0.8; x < b - 0.6; x += 0.62) m.scatola([x, 0.16, z + 1.01], [0.46, 0.76, 0.012], luce([0.42, 0.21, 0.1], 161));
    m.scatola([(a + b) / 2, 1.08, z + 0.77], [b - a - 0.8, 0.05, 0.6], luce([0.6, 0.34, 0.16], 161));
    for (const y of [1.55, 2.02]) {
      m.scatola([(a + b) / 2, y, z + 0.12], [b - a - 0.1, 0.03, 0.2], luce([0.19, 0.09, 0.05], 160));
      for (let x = a + 0.2; x < b - 0.2; x += 0.095 + 0.05 * r()) if (r() > 0.14) {
        const c = ([[0.16, 0.24, 0.1], [0.3, 0.08, 0.05], [0.42, 0.24, 0.06], [0.55, 0.46, 0.26], [0.1, 0.14, 0.16]] as Colore[])[Math.floor(r() * 5)];
        const h = 0.2 + 0.08 * r();
        m.tubo([[x, y + 0.03, z + 0.13, 0.034], [x, y + 0.03 + h * 0.66, z + 0.13, 0.034], [x, y + 0.03 + h * 0.8, z + 0.13, 0.013], [x, y + 0.03 + h * 1.15, z + 0.13, 0.013]], luce(c, 162), { giro: 7, fitto: 2 });
      }
    }
    for (const x of [a + 1.4, a + 2.95, b - 2.4]) { m.tubo([[x, 2.4, -1.3, 0.008], [x, 3.1, -1.3, 0.008]], luce([0.1, 0.06, 0.04], 163), { giro: 5 }); m.foglio(16, 3, (u, v) => { const q = 0.16 - 0.12 * v; return [x + Math.sin(u * TAU) * q, 2.24 + 0.17 * v, -1.3 + Math.cos(u * TAU) * q]; }, luce([0.95, 0.72, 0.34], 163), { tondo: true }); }
  }
}
/** Il tetto: due falde di coppi, il sottogronda di legno, le travi a vista, le travi grosse sotto lo sporto. */
function tetto(m: Maglia): void {
  const [x0, x1] = [SPORTO, 31.0];
  const tegola: Colore = [0.6, 0.47, 0.4];
  for (const s of [GRONDA, DIETRO]) {
    const l = Math.hypot(COLMO.z - s.z, COLMO.y - s.y);
    const avanti = s === GRONDA;
    const p = (u: number, v: number, giu: number): V3 => [avanti ? lerp(x0, x1, u) : lerp(x1, x0, u), lerp(s.y, COLMO.y, v) - giu, lerp(s.z, COLMO.z, v)];
    // l'orlo dei coppi fa le onde: si vede contro il cielo e sulla gronda
    m.foglio(560, 14, (u, v) => { const q = p(u, v, 0); return [q[0], q[1] + 0.028 * Math.abs(Math.sin(((q[0] - x0) / 0.22) * Math.PI)), q[2]]; }, { con: "tetto", id: 153, col: (u, v) => mescola(tegola, [0.4, 0.28, 0.25], 0.3 * (0.5 + 0.5 * Math.sin(u * 60) * Math.cos(v * 7))) }, { riposo: (u, v) => [u * (x1 - x0), v * l, avanti ? 0 : 3] });
    m.foglio(40, 6, (u, v) => p(1 - u, v, 0.16), { con: "legno", id: 152, col: mescola(LEGNO, BUIO, 0.25) }, { riposo: (u, v) => [v * l, u * 32, 5] });
    // la mantovana scura sui due fianchi
    for (const x of [x0, x1]) {
      const [a, b]: V3[] = [[x, s.y, s.z], [x, COLMO.y, COLMO.z]];
      for (const e of [-0.03, 0.03]) m.quadro([a[0] + e, a[1] - 0.24, a[2]], [b[0] + e, b[1] - 0.24, b[2]], [b[0] + e, b[1] + 0.05, b[2]], [a[0] + e, a[1] + 0.05, a[2]], { con: "liscio", id: 154, col: RAME }, 8, 1);
      m.quadro([a[0] - 0.03, a[1] + 0.05, a[2]], [a[0] + 0.03, a[1] + 0.05, a[2]], [b[0] + 0.03, b[1] + 0.05, b[2]], [b[0] - 0.03, b[1] + 0.05, b[2]], { con: "liscio", id: 154, col: RAME }, 1, 8);
      m.quadro([a[0] - 0.03, a[1] - 0.24, a[2]], [a[0] + 0.03, a[1] - 0.24, a[2]], [a[0] + 0.03, a[1] + 0.05, a[2]], [a[0] - 0.03, a[1] + 0.05, a[2]], { con: "liscio", id: 154, col: RAME });
    }
  }
  m.tubo([[x0, COLMO.y + 0.03, COLMO.z, 0.09], [x1, COLMO.y + 0.03, COLMO.z, 0.09]], { con: "tetto", id: 153, col: tegola }, { giro: 10 });
  // la trave lunga sui pilastri e i travetti che sporgono, due a due col loro taglio
  for (const [z, y] of [[0.36, PIL.alto], [FONDO - 0.35, 3.62]]) m.scatola([(x0 + 0.25 + x1 - 0.3) / 2, y - 0.02, z], [x1 - x0 - 0.55, 0.26, 0.24], { con: "legno", id: 152, col: LEGNO }, 1);
  const cala = (z: number) => lerp(GRONDA.y, COLMO.y, (GRONDA.z - z) / (GRONDA.z - COLMO.z)) - 0.17;
  for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.744) {
    const w = 0.15;
    const F: Punto[] = [[-0.1, 0], [1.24, 0], [1.24, -0.16], [1.12, -0.25], [0.86, -0.3], [-0.1, -0.3]];
    for (const k of [-1, 1]) m.foglio(5, 1, (u, v) => { const [z, g] = F[Math.round(u * 5)]; return [x + (k * w) / 2, cala(z) + (v ? 0 : g), z]; }, { con: "legno", id: 169, col: [0.42, 0.2, 0.12] }, { specchio: k < 0 });
    m.foglio(4, 1, (u, v) => { const [z, g] = F[1 + Math.round(u * 4)]; return [x + (v - 0.5) * w, cala(z) + g, z]; }, { con: "legno", id: 169, col: (u) => (u < 0.55 ? [0.66, 0.37, 0.23] : [0.38, 0.18, 0.11]) }, { riposo: (u, v) => [v, u, x] });
  }
  // sul fianco le travi del tetto escono dal muro
  for (const [z, y] of [[COLMO.z, COLMO.y - 0.46], [-0.75, 6.28], [-4.4, 5.2], [FONDO - 0.35, 3.62], [0.36, PIL.alto]]) m.scatola([x0 + 0.44, y, z], [0.8, 0.26, 0.2], { con: "legno", id: 169, col: [0.42, 0.2, 0.12] });
  // la gronda e i pluviali
  m.tubo([[x0, GRONDA.y - 0.05, GRONDA.z + 0.05, 0.06], [x1, GRONDA.y - 0.05, GRONDA.z + 0.05, 0.06]], { con: "liscio", id: 154, col: RAME }, { giro: 10 });
  for (const i of [1, 3]) { const x = i * CAMPATA + PIL.largo / 2 + 0.09; m.tubo([[x, 0, 0.55, 0.05], [x, 5.0, 0.55, 0.05], [x, 5.15, 0.62, 0.05], [x + 0.03, 5.38, 1.2, 0.05], [x + 0.03, 5.6, 1.38, 0.05]], { con: "liscio", id: 154, col: BRONZO }, { giro: 10, fitto: 5 }); for (const y of [1.2, 3.1]) m.tubo([[x, y, 0.55, 0.06], [x, y + 0.05, 0.55, 0.06]], { con: "liscio", id: 154, col: RAME }, { giro: 10, capi: false }); }
}
const cala = (z: number) => lerp(GRONDA.y, COLMO.y, (GRONDA.z - z) / (GRONDA.z - COLMO.z));
/** Sul tetto: l'antenna, i camini rossi, le canne di metallo. */
function sulTetto(m: Maglia): void {
  const ferro = { con: "liscio", id: 161, col: [0.5, 0.5, 0.5] } as const;
  const [x, z] = [6.3, -2.0];
  const y = cala(z);
  m.tubo([[x, y - 0.1, z, 0.022], [x, y + 2.75, z, 0.018]], ferro, { giro: 7 });
  // tre pettini, girati verso tre ripetitori diversi
  for (const [h, a, l, n, su] of [[2.7, 0.35, 1.25, 11, 0.2], [1.75, 2.9, 1.0, 2, 0.16], [0.75, 0.5, 1.15, 5, 0.12]]) m.dove([x, y + h, z], giroY(a), () => {
    m.tubo([[-0.15, 0, 0, 0.012], [l, su, 0, 0.01]], ferro, { giro: 5 });
    for (let i = 0; i < n; i++) { const u = (i + 0.6) / n; const w = 0.24 - 0.12 * u; m.tubo([[l * u, su * u, -w, 0.006], [l * u, su * u, w, 0.006]], ferro, { giro: 4 }); }
  });
  const rosso = { con: "liscio", id: 164, col: [0.58, 0.2, 0.12] } as const;
  for (const [a, b] of [[5.25, -1.7], [21.4, -1.7]]) { const c = cala(b); m.scatola([a, c - 0.1, b], [0.24, 0.52, 0.24], rosso); m.foglio(4, 1, (u, v) => { const q = 0.21 * (1 - v); return [a + Math.sin((u + 0.125) * TAU) * q, c + 0.42 + 0.16 * v, b + Math.cos((u + 0.125) * TAU) * q]; }, { ...rosso, col: [0.5, 0.17, 0.11] }, { tondo: true }); }
  for (const [a, b, h] of [[18.6, -1.7, 0.85], [19.05, -1.7, 1.0], [24.4, -1.7, 0.6]]) { const c = cala(b); m.tubo([[a, c - 0.1, b, 0.085], [a, c + h, b, 0.085]], { con: "liscio", id: 160, col: [0.4, 0.38, 0.36] }, { giro: 12 }); m.tubo([[a, c + h + 0.05, b, 0.12], [a, c + h + 0.09, b, 0.12]], { con: "liscio", id: 161, col: [0.3, 0.28, 0.27] }, { giro: 12 }); }
}
/** Il fianco: il muro a capanna, la canna fumaria piegata, le parabole, i condizionatori, la porta di servizio. */
function fianco(m: Maglia, tinta: (z: number, y: number) => Colore): void {
  for (const [x, k] of [[0, 1], [FINE, -1]]) m.foglio(70, 60, (u, v) => { const z = lerp(FONDO, 0, k > 0 ? u : 1 - u); const su = Math.min(cala(z), lerp(DIETRO.y, COLMO.y, (z - DIETRO.z) / (COLMO.z - DIETRO.z))) - 0.18; return [x, su * v, z]; }, { con: "liscio", id: 150, col: (u, v) => (v < 0.075 ? [0.47, 0.46, 0.45] : k > 0 ? tinta(lerp(FONDO, 0, u), v * 6.5) : MURO) });
  m.quadro([FINE, 0, FONDO], [0, 0, FONDO], [0, 3.9, FONDO], [FINE, 3.9, FONDO], { con: "liscio", id: 150, col: MURO }, 10, 3);
  // la canna: esce dalla cassetta, gira in su, buca lo sporto e in cima fa la gobba
  const [x, z] = [-0.36, -1.7];
  const canna = { con: "liscio", id: 160, col: (_u: number, v: number): Colore => mescola([0.2, 0.13, 0.11], [0.34, 0.27, 0.22], clamp((v - 0.45) * 3)) } as const;
  m.scatola([-0.12, 2.45, -1.5], [0.24, 0.78, 0.6], { con: "liscio", id: 164, col: [0.13, 0.09, 0.09] });
  m.tubo([[-0.16, 2.72, -1.5, 0.17], [-0.32, 2.74, -1.66, 0.17], [x, 3.05, z, 0.17], [x, 3.5, z, 0.17], [x, 5.5, z, 0.17], [x, 8.0, z, 0.17], [x + 0.08, 8.33, z + 0.05, 0.172], [x + 0.32, 8.47, z + 0.18, 0.175], [x + 0.56, 8.36, z + 0.32, 0.18], [x + 0.66, 8.17, z + 0.38, 0.185]], canna, { giro: 18, fitto: 6 });
  for (const y of [3.4, 4.5, 5.6, 7.6, 8.0]) m.tubo([[x, y, z, 0.182], [x, y + 0.05, z, 0.182]], { con: "liscio", id: 160, col: [0.13, 0.09, 0.08] }, { giro: 18, capi: false });
  m.scatola([x, cala(z) - 0.05, z], [0.46, 0.4, 0.46], { con: "liscio", id: 153, col: [0.62, 0.56, 0.48] });
  // le due parabole
  for (const [a, y, q, g] of [[-3.05, 3.2, 0.42, 0.3], [-3.75, 3.1, 0.48, 0.55]]) m.dove([-0.34 - (q > 0.45 ? 0.12 : 0), y, a], giroY(-Math.PI / 2 + g), () => m.dove([0, 0, 0], giroX(-0.35), () => {
    m.foglio(28, 5, (u, v) => [Math.sin(u * TAU) * q * v, Math.cos(u * TAU) * q * v, 0.1 * v * v], { con: "liscio", id: 165, col: [0.66, 0.65, 0.62] }, { tondo: true });
    m.tubo([[0, -q * 0.9, 0.06, 0.012], [0, -q * 0.75, 0.38, 0.012], [0, -0.05, 0.46, 0.012]], { con: "liscio", id: 161, col: [0.2, 0.2, 0.2] }, { giro: 6, fitto: 4 });
    m.palla([0, -0.02, 0.46], [0.035, 0.035, 0.06], { con: "liscio", id: 161, col: [0.25, 0.25, 0.25] }, 8, 6);
    m.tubo([[0, 0, 0, 0.025], [0, 0, -0.32, 0.025]], { con: "liscio", id: 161, col: [0.2, 0.2, 0.2] }, { giro: 6 });
  }));
  for (const a of [-4.75, -5.65]) {
    m.scatola([-0.22, 2.5, a], [0.32, 0.58, 0.78], { con: "liscio", id: 166, col: [0.7, 0.68, 0.62] });
    m.foglio(24, 2, (u, v) => [-0.385, 2.79 + Math.cos(u * TAU) * 0.22 * v, a - 0.12 + Math.sin(u * TAU) * 0.22 * v], { con: "liscio", id: 164, col: (_u, v) => (v > 0.8 ? [0.5, 0.49, 0.46] : [0.13, 0.13, 0.14]) }, { tondo: true, specchio: true });
    m.scatola([-0.2, 2.44, a], [0.4, 0.05, 0.7], { con: "liscio", id: 161, col: [0.4, 0.4, 0.38] });
  }
  m.scatola([-0.01, 0, -1.25], [0.06, 2.2, 0.66], { con: "liscio", id: 159, col: VERDE });
  m.tubo([[-0.04, 3.95, FONDO + 0.4, 0.01], [-0.04, 4.35, -0.1, 0.01]], { con: "liscio", id: 0, col: [0.2, 0.18, 0.18] }, { giro: 5 });
}
/** Una sedia di alluminio da bar, impilata `n` volte. */
function sedie(m: Maglia, x: number, z: number, yaw: number, n: number): void {
  const tubo = { con: "liscio", id: 163, col: [0.68, 0.68, 0.68] } as const;
  m.dove([x, 0, z], giroY(yaw), () => {
    for (let i = 0; i < n; i++) m.dove([0, i * 0.095, i * 0.035], giroY(0), () => {
      for (const s of [-1, 1]) {
        m.tubo([[s * 0.25, 0, 0.24, 0.012], [s * 0.26, 0.62, 0.22, 0.012], [s * 0.26, 0.66, 0.12, 0.012], [s * 0.25, 0.66, -0.2, 0.012]], tubo, { giro: 7, fitto: 4 });
        m.tubo([[s * 0.24, 0, -0.26, 0.012], [s * 0.23, 0.45, -0.2, 0.012], [s * 0.21, 0.8, -0.3, 0.012], [s * 0.1, 0.86, -0.32, 0.012], [0, 0.87, -0.32, 0.012]], tubo, { giro: 7, fitto: 4 });
      }
      for (let k = 0; k < 6; k++) m.scatola([0, 0.44, 0.2 - k * 0.08], [0.46, 0.012, 0.06], { ...tubo, col: [0.6, 0.6, 0.6] });
      for (let k = 0; k < 4; k++) m.scatola([0, 0.55 + k * 0.075, -0.24 - k * 0.018], [0.4, 0.055, 0.012], { ...tubo, col: [0.6, 0.6, 0.6] });
    });
  });
}
/** Il cortile di servizio dietro la cancellata verde. */
function cortile(m: Maglia): void {
  const verde = { con: "liscio", id: 162, col: [0.05, 0.13, 0.1] } as const;
  const filo = { ...verde, id: 0 } as const;
  const z = 0.32;
  const [da, a, alto] = [-8.4, -PIL.largo / 2, 1.72];
  for (const x of [-8.4, -4.45, -2.25]) m.scatola([x, 0, z], [x > -3 ? 0.16 : 0.09, alto + 0.05, 0.1], verde);
  for (const y of [0.12, alto - 0.03]) m.tubo([[da, y, z, 0.022], [a, y, z, 0.022]], verde, { giro: 6 });
  for (let x = da + 0.09; x < a; x += 0.09) m.tubo([[x, 0.12, z, 0.008], [x, alto, z, 0.008]], filo, { giro: 4, capi: false });
  for (let y = 0.32; y < alto - 0.1; y += 0.2) m.tubo([[da, y, z, 0.008], [a, y, z, 0.008]], filo, { giro: 4, capi: false });
  m.scatola([-3.8, 1.38, z + 0.03], [0.46, 0.27, 0.012], { con: "liscio", id: 171, col: [0.7, 0.72, 0.72] });
  // sedie accatastate, tavoli di plastica col piano in su, il telo blu
  sedie(m, -3.35, -1.5, 0.5, 5);
  sedie(m, -4.0, -1.9, 0.2, 4);
  sedie(m, -5.6, -1.2, -0.5, 2);
  const bianco = { con: "liscio", id: 165, col: [0.66, 0.66, 0.62] } as const;
  for (const y of [0.7, 0.78]) m.scatola([-2.3, y, -1.75], [1.3, 0.04, 0.8], bianco);
  for (const [x, w] of [[-2.85, -2.05], [-1.75, -2.05], [-2.85, -1.45], [-1.75, -1.45]]) m.scatola([x, 0, w], [0.07, 0.7, 0.07], bianco);
  m.dove([-2.3, 0.82, -1.8], giroZ(0.12), () => m.scatola([0, 0, 0], [1.1, 0.05, 0.6], { con: "legno", id: 169, col: [0.3, 0.14, 0.1] }));
  const r = dado(9);
  const blu: Colore = [0.08, 0.26, 0.58];
  for (const [x, w, l, h] of [[-1.5, -1.0, 0.42, 0.72], [-2.15, -0.85, 0.32, 0.4], [-1.15, -0.75, 0.25, 0.3]]) { const f = r() * 9; m.foglio(40, 18, (u, v) => { const [p, q] = [u * TAU, (v * Math.PI) / 2]; const k = l * (1 + 0.12 * Math.sin(p * 5 + f) + 0.07 * Math.sin(p * 9 + q * 6 + f)); return [x + Math.sin(p) * Math.cos(q) ** 0.6 * k, h * Math.sin(q) * (1 + 0.05 * Math.sin(p * 4)), w + Math.cos(p) * Math.cos(q) ** 0.6 * k * 0.8]; }, { con: "stoffa", id: 166, col: blu }, { tondo: true }); }
  m.tubo([[-1.0, 0, -0.55, 0.013], [-0.75, 1.9, -0.95, 0.013]], { con: "legno", id: 169, col: [0.45, 0.24, 0.14] }, { giro: 6 });
}
/** Un ramo spoglio che si divide. */
function ramo(m: Maglia, p: V3, d: V3, l: number, g: number, r: () => number, col: Colore, id: number, fine = 0.0045): void {
  const via = (k: number): V3 => unita(piu(d, [k * (r() - 0.5), k * (r() - 0.35), k * (r() - 0.5)]));
  const q = piu(p, per(via(0.25), l * 0.5));
  const e = piu(q, per(via(0.35), l * 0.5));
  m.tubo([[...p, g], [...q, g * 0.85], [...e, g * 0.7]], { con: "legno", id, col }, { giro: g > 0.03 ? 8 : 4, fitto: 2, capi: false });
  if (g * 0.62 < fine) return;
  const n = r() < 0.45 ? 3 : 2;
  for (let i = 0; i < n; i++) ramo(m, e, via(1.35), l * (0.66 + 0.24 * r()), g * (0.56 + 0.12 * r()), r, col, id, fine);
}
/** Le bandiere accanto alla porta: due aste nello stesso portabandiera, le stoffe che pendono ferme. */
function bandiere(m: Maglia): void {
  const [x, y] = [11.9, 3.5];
  m.scatola([x, y - 0.16, 0.05], [0.14, 0.32, 0.1], { con: "liscio", id: 161, col: [0.14, 0.12, 0.12] });
  const UE: Colore = [0.06, 0.1, 0.36];
  ([[0.36, 0], [0.95, 1]] as const).forEach(([a, quale]) => {
    const d = unita([Math.sin(a) * 0.8, 0.95, 0.95 * Math.cos(a) + 0.1]);
    const o: V3 = [x, y - 0.04, 0.1];
    m.tubo([[...o, 0.016], [...piu(o, per(d, 1.75)), 0.014]], { con: "legno", id: 169, col: [0.4, 0.3, 0.22] }, { giro: 7 });
    m.palla(piu(o, per(d, 1.78)), [0.028, 0.028, 0.028], { con: "liscio", id: 161, col: [0.6, 0.5, 0.26] }, 8, 6);
    // la stoffa: attaccata all'asta da un lato, il resto casca e fa le canne
    const L = 0.92;
    const f = (u: number, v: number): V3 => {
      const su = piu(o, per(d, 0.75 + 0.95 * v));
      const casca = L * u * (0.62 + 0.38 * v);
      return [su[0] + 0.07 * Math.sin(v * 13 + quale * 2) * u + 0.1 * u * (0.5 - v), su[1] - casca, su[2] - d[2] * 0.42 * u * v + 0.05 * Math.sin(v * 17 + 1 + quale) * u];
    };
    const stella = (u: number, v: number) => Array.from({ length: 12 }, (_, i) => Math.hypot((u - 0.5 - 0.27 * Math.sin((i / 12) * TAU)) * 1.35, v - 0.5 - 0.31 * Math.cos((i / 12) * TAU))).some((q) => q < 0.047);
    m.foglio(66, 66, f, { con: "stoffa", id: 167 + quale, col: (u, v) => (quale ? (u < 0.34 ? [0.05, 0.35, 0.18] : u < 0.67 ? [0.8, 0.78, 0.7] : [0.62, 0.09, 0.1]) : stella(u, v) ? [0.86, 0.68, 0.14] : UE) });
  });
}
/** Davanti al muro: marciapiede di mattoni, aiuola, siepi, cordolo, panca, cestino, bacheca. */
function davanti(m: Maglia, sera: boolean): void {
  const r = dado(23);
  const lastrico = (x0: number, z0: number, w: number, d: number, seme: number) => mattoni(m, [x0, 0.09, z0 + d], [1, 0, 0], [0, 0, -1], w, d, [0.45, 0.27, 0.22], [0.27, 0.23, 0.22], seme, { lungo: 0.21, alto: 0.105, giunto: 0.01, vario: 0.6 }, 170);
  // la terra sotto a tutto: dove due pavimenti non si toccano non deve passare il cielo
  m.quadro([-0.3, 0.004, CORDOLO], [70, 0.004, CORDOLO], [70, 0.004, -0.2], [-0.3, 0.004, -0.2], { con: "liscio", id: 0, col: [0.27, 0.25, 0.2] });
  // sotto la gronda, e il vialetto che dalla porta va al piazzale
  lastrico(-0.3, 0, 30.5, 1.9, 40);
  lastrico(10.4, 1.9, 5.2, CORDOLO - 1.9, 41);
  // l'aiuola: erba corta, gelata
  for (const [a, b] of [[AIUOLA, 10.4], [15.6, 30.2]]) {
    // a sinistra l'aiuola si stringe verso il pilastro
    const bordo = (v: number) => (a < 0 ? lerp(a, -0.35, clamp((v - 0.1) * 1.1)) : a);
    m.foglio(Math.round((b - a) * 5), 22, (u, v) => [lerp(bordo(v), b, u), 0.11, lerp(CORDOLO - 0.07, a < 0 ? 0.6 : 1.9, v)], { con: "liscio", id: 0, col: (u, v) => mescola([0.29, 0.29, 0.19], [0.4, 0.38, 0.29], 0.5 + 0.3 * Math.sin(u * 31 + 5 * Math.sin(v * 7)) + 0.2 * Math.sin(v * 23 + u * 60)) });
    for (let i = 0; i < (b - a) * 34; i++) { const v = r(); const x = lerp(bordo(v) + 0.15, b - 0.1, r()); const z = lerp(CORDOLO - 0.2, 2.6, v); ciuffo(m, [x, 0.11, z], 0.05 + 0.08 * r() ** 2, mescola([0.33, 0.35, 0.2], [0.5, 0.45, 0.3], r()), r, 5); }
  }
  // il cordolo, a pezzi da un metro, che a sinistra gira verso il cancello
  const cemento: Colore = [0.5, 0.49, 0.47];
  // un'anima scura dietro le fughe, se no ci passa il cielo
  m.scatola([(AIUOLA + 30) / 2, 0, CORDOLO - 0.01], [30 - AIUOLA, 0.125, 0.1], { con: "liscio", id: 170, col: [0.2, 0.19, 0.18] });
  for (let x = AIUOLA; x < 30; x += 1) m.scatola([x + 0.5, 0, CORDOLO], [0.985, 0.14, 0.15], { con: "liscio", id: 170, col: mescola(cemento, [0.38, 0.37, 0.36], r() * 0.6) });
  for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5; const [dx, dz] = [-0.35 - AIUOLA, 0.7 - CORDOLO]; m.dove([AIUOLA + dx * u, 0, CORDOLO + dz * u], giroY(Math.atan2(dx, dz)), () => m.scatola([0, 0, 0], [0.15, 0.14, Math.hypot(dx, dz) / 5 - 0.015], { con: "liscio", id: 170, col: mescola(cemento, [0.38, 0.37, 0.36], r() * 0.6) })); }
  // le siepi basse: quella lunga sotto l'insegna, quella scura prima del pluviale
  const inverno: Colore[] = [[0.2, 0.23, 0.12], [0.3, 0.25, 0.14], [0.26, 0.22, 0.13]];
  for (let i = 0; i < 9; i++) cespuglio(m, [-1.75 + i * 0.52, 0.08, 3.5 + 0.3 * Math.sin(i * 2.1) + 0.1 * i], 0.58, 0.7 + 0.16 * r(), inverno[i % 3], 500 + i, 0, 200);
  for (let i = 0; i < 4; i++) cespuglio(m, [4.8 + i * 0.6, 0.08, 2.5 + 0.2 * Math.sin(i * 3)], 0.5, 0.52, [0.24, 0.15, 0.11], 520 + i, 0, 170);
  for (const [x, z, k] of [[19.6, 3.2, 0.42], [26.5, 3.9, 0.75], [28.0, 3.4, 0.95], [29.3, 3.6, 0.9]]) cespuglio(m, [x, 0.08, z], k, k * 1.15, [0.27, 0.24, 0.14], 530 + Math.round(x * 2), 0, 190);
  // gli arbusti spogli
  const secco: Colore = [0.24, 0.15, 0.12];
  for (const [x, z, n, l, g] of [[5.7, 2.5, 10, 0.6, 0.02], [17.4, 3.3, 5, 0.32, 0.01], [18.9, 4.2, 5, 0.34, 0.01]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(); ramo(m, [x + 0.06 * Math.sin(a), 0.08, z + 0.06 * Math.cos(a)], unita([Math.sin(a) * 0.55, 1, Math.cos(a) * 0.55]), l, g, r, secco, 0, 0.0042); }
  // la panca di cemento, il cestino col coperchio, il dissuasore
  const grigio: Colore = [0.56, 0.52, 0.47];
  m.scatola([16.3, PANCA - 0.09, 1.35], [2.6, 0.09, 0.46], { con: "liscio", id: 165, col: grigio }, 4);
  for (const x of [15.4, 17.2]) m.scatola([x, 0.09, 1.35], [0.34, PANCA - 0.18, 0.36], { con: "liscio", id: 165, col: mescola(grigio, [0.4, 0.38, 0.36], 0.35) });
  const [bx, bz] = [15.0, 4.9];
  m.tubo([[bx, 0.1, bz, 0.31], [bx, 0.78, bz, 0.31]], { con: "liscio", id: 165, col: [0.52, 0.47, 0.42] }, { giro: 28, capi: false });
  m.quadro([bx - 0.2, 0.74, bz + 0.2], [bx + 0.2, 0.74, bz + 0.2], [bx + 0.2, 0.74, bz - 0.2], [bx - 0.2, 0.74, bz - 0.2], { con: "liscio", id: 164, col: [0.05, 0.05, 0.05] });
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * 0.25 * TAU; m.tubo([[bx + Math.sin(a) * 0.27, 0.76, bz + Math.cos(a) * 0.27, 0.014], [bx + Math.sin(a) * 0.27, 0.98, bz + Math.cos(a) * 0.27, 0.014]], { con: "liscio", id: 161, col: [0.15, 0.12, 0.11] }, { giro: 6 }); }
  m.foglio(28, 4, (u, v) => { const q = [0.34, 0.34, 0.26, 0.12, 0][Math.round(v * 4)]; return [bx + Math.sin(u * TAU) * q, 0.96 + [0, 0.05, 0.1, 0.13, 0.14][Math.round(v * 4)], bz + Math.cos(u * TAU) * q]; }, { con: "liscio", id: 164, col: [0.17, 0.13, 0.12] }, { tondo: true });
  m.palla([18.4, 0.16, 4.7], [0.24, 0.22, 0.24], { con: "liscio", id: 165, col: [0.55, 0.51, 0.45] }, 20, 10);
  // la bacheca con gli avvisi, le cassette verdi dei contatori, i fari spenti, la targhetta sul pilastro
  const legno = { con: "legno", id: 169, col: [0.2, 0.09, 0.07] } as const;
  m.scatola([25.2, 0.92, 0.04], [1.7, 1.12, 0.08], legno);
  for (const s of [-1, 1]) m.scatola([25.2 + s * 0.41, 0.99, 0.075], [0.74, 0.98, 0.02], { con: "liscio", id: 171, col: [0.62, 0.55, 0.5] });
  for (let i = 0; i < 9; i++) { const [a, b, w] = [24.5 + 0.41 * (i % 4) + 0.05 * r(), 1.06 + 0.42 * Math.floor(i / 4) * 0.98, 0.22 + 0.06 * r()]; if (b < 1.75) m.quadro([a, b, 0.09], [a + w, b, 0.09], [a + w, b + w * 1.25, 0.09], [a, b + w * 1.25, 0.09], { con: "liscio", id: 172, col: ([[0.74, 0.7, 0.62], [0.6, 0.32, 0.28], [0.66, 0.6, 0.36]] as Colore[])[i % 3] }); }
  for (const x of [5.34, 8.1, 18.0]) m.scatola([x, 0.68, 0.02], [0.42, 0.52, 0.05], { con: "liscio", id: 159, col: [0.04, 0.15, 0.11] });
  for (const x of [8.18, 15.9, 25.9]) { m.scatola([x, 2.98, 0.1], [0.05, 0.05, 0.2], { con: "liscio", id: 161, col: [0.25, 0.23, 0.22] }); m.dove([x, 2.96, 0.24], giroX(0.5), () => m.scatola([0, 0, 0], [0.26, 0.17, 0.11], { con: "liscio", id: 164, col: [0.42, 0.39, 0.35] })); }
  m.scatola([2 * CAMPATA + 0.12, 2.65, PIL.fondo + 0.012], [0.17, 0.22, 0.012], { con: "liscio", id: 171, col: [0.72, 0.72, 0.68] });
  for (const [x, y, w, h] of [[15.7, 1.35, 0.26, 0.85], [16.2, 1.45, 0.16, 0.24], [17.85, 1.5, 0.15, 0.5]]) m.scatola([x, y, 0.01], [w, h, 0.015], { con: "liscio", id: 171, col: [0.68, 0.66, 0.6] });
  for (const x of [16.24, 17.86]) m.scatola([x, 1.2, 0.02], [0.1, 0.1, 0.04], { con: "liscio", id: 172, col: [0.5, 0.1, 0.08] });
  if (sera) m.dove([4.7, 0.033 + 0.14, CORDOLO + 0.02], giroZ(-1.57), () => m.tubo([[0, 0, 0, 0.03], [0, 0.11, 0, 0.03]], { con: "liscio", id: 172, col: [0.62, 0.16, 0.13] }, { giro: 14, capi: false }));
}
/** Il piazzale: asfalto vecchio, il passo carraio di masselli, le righe gialle mangiate. */
function piazzale(m: Maglia, sera: boolean): void {
  const asfalto: Colore = [0.33, 0.33, 0.35];
  // al tramonto gli alberi dietro chi guarda allungano le ombre fin qui
  const alberi = [[7.9, 0.35], [10.4, 0.22], [11.3, 0.5], [14.6, 0.3], [18.2, 0.6], [20.1, 0.25], [24, 0.7]] as const;
  const ombra = (x: number, z: number) => (sera ? 0 : 0.5 * Math.max(...alberi.map(([a, w]) => Math.exp(-(((x * 0.62 + z * 0.8 + 0.35 * Math.sin(x * 0.7) - a) / w) ** 2)))) * clamp((z - 5) / 3));
  m.foglio(330, 130, (u, v) => [lerp(-24, 42, u), 0, lerp(27, CORDOLO - 0.05, v)], { con: "liscio", id: 0, col: (u, v) => {
    const [x, z] = [lerp(-24, 42, u), lerp(27, CORDOLO - 0.05, v)];
    const g = 0.5 + 0.25 * Math.sin(x * 0.9 + 2 * Math.sin(z * 0.7)) + 0.25 * Math.sin(z * 1.3 + Math.sin(x * 0.5) * 2);
    const c = mescola(asfalto, [0.4, 0.39, 0.39], g * 0.7);
    return mescola(c, [0.13, 0.15, 0.23], ombra(x, z));
  } }, { riposo: (u, v) => [u * 66, v * 21, 2] });
  m.foglio(60, 40, (u, v) => [lerp(-24, 0.1, u), 0.001, lerp(CORDOLO - 0.05, -12, v)], { con: "liscio", id: 0, col: [0.3, 0.29, 0.3] }, { riposo: (u, v) => [u * 23, v * 17, 4] });
  mattoni(m, [-9, 0.004, 7.0], [1, 0, 0], [0, 0, -1], 8.9, 6.7, [0.33, 0.29, 0.29], [0.2, 0.19, 0.2], 60, { lungo: 0.21, alto: 0.11, giunto: 0.012, vario: 0.35 }, 0);
  const giallo: Colore = [0.62, 0.45, 0.12];
  const r = dado(5);
  const riga = (a: Punto, b: Punto, w: number) => { const [dx, dz] = [b[0] - a[0], b[1] - a[1]]; const l = Math.hypot(dx, dz); const n = Math.ceil(l / 0.12); for (let i = 0; i < n; i++) if (r() > 0.17) { const p = (t: number, s: number): V3 => [a[0] + dx * t - (dz / l) * s * w, 0.007, a[1] + dz * t + (dx / l) * s * w]; const [t0, t1] = [i / n, (i + 1) / n]; m.quadro(p(t0, 0.5), p(t1, 0.5), p(t1, -0.5), p(t0, -0.5), { con: "liscio", id: 0, col: mescola(giallo, asfalto, 0.15 + 0.5 * r()) }); } };
  riga([-3.2, 7.7], [-2.3, 8.7], 0.12);
  riga([-3.2, 7.7], [-1.9, 7.6], 0.12);
  for (const x of [2.4, 5.0, 7.6, 10.2, 12.8]) riga([x, 7.3], [x + 0.9, 11.6], 0.11);
  // un tombino
  m.foglio(28, 1, (u, v) => [11.6 + Math.sin(u * TAU) * 0.33 * v, 0.006, 6.4 + Math.cos(u * TAU) * 0.33 * v], { con: "liscio", id: 0, col: (u) => (Math.floor(u * 28) % 2 ? [0.2, 0.2, 0.21] : [0.27, 0.27, 0.28]) }, { tondo: true });
}
/** Quello che c'è intorno: la casa bassa a destra, la siepe alta, gli alberi spogli a sinistra. */
function intorno(m: Maglia): void {
  const r = dado(12);
  m.quadro([-60, -0.03, 0], [90, -0.03, 0], [90, -0.03, -90], [-60, -0.03, -90], { con: "terra", id: 0, col: [0.28, 0.27, 0.18] }, 60, 36);
  m.quadro([26.6, 0.0, 5.4], [90, 0.0, 5.4], [90, 0, -14], [26.6, 0, -14], { con: "liscio", id: 0, col: [0.3, 0.29, 0.28] }, 20, 8);
  m.scatola([40, 0, -9], [15, 3.6, 7], { con: "liscio", id: 180, col: [0.62, 0.54, 0.42] }, 6);
  for (const [z, s] of [[-5.1, 1], [-12.9, -1]]) m.foglio(20, 4, (u, v) => [s > 0 ? lerp(32, 48, u) : lerp(48, 32, u), lerp(3.5, 5.6, v), lerp(z, -9, v)], { con: "tetto", id: 181, col: [0.46, 0.22, 0.17] }, { riposo: (u, v) => [u * 16, v * 4.3, 7] });
  for (let i = 0; i < 4; i++) m.scatola([34.5 + i * 3.4, 1.1, -5.48], [1.0, 1.4, 0.03], { con: "liscio", id: 182, col: [0.14, 0.17, 0.18] });
  for (let i = 0; i < 12; i++) cespuglio(m, [31 + i * 1.2, 0, -3.4 + 0.3 * r()], 0.85, 1.7, [0.2, 0.24, 0.13], 600 + i, 0, 110);
  for (let i = 0; i < 14; i++) cespuglio(m, [-23 + i * 1.7, 0, -11.5 + r()], 1.2, 2.0, [0.17, 0.2, 0.13], 640 + i, 0, 90);
  const scorza: Colore = [0.23, 0.17, 0.14];
  for (const [x, z, h, g] of [[3.2, -12, 2.9, 0.2], [5.2, -17, 3.1, 0.22], [-12, -12, 2.6, 0.2], [34.5, -1.5, 1.7, 0.1]]) ramo(m, [x, -0.1, z], [0.03, 1, 0.02], h, g, r, scorza, 0, 0.0058);
}
/** Il lampione del piazzale: sta a sinistra della camera, si vede solo nelle riprese larghe o girate. */
function lampione(m: Maglia, acceso: boolean): void {
  const ferro = { con: "liscio", id: 175, col: [0.2, 0.22, 0.22] } as const;
  const [x, z] = LAMPIONE;
  m.tubo([[x, 0, z, 0.1], [x, 0.5, z, 0.09], [x, 0.56, z, 0.06], [x, 6.6, z, 0.045]], ferro, { giro: 12, fitto: 2 });
  m.tubo([[x, 6.55, z, 0.045], [x + 0.2, 6.85, z - 0.35, 0.04], [x + 0.55, 6.95, z - 1.0, 0.035]], ferro, { giro: 10, fitto: 6 });
  m.palla([x + 0.62, 6.93, z - 1.15], [0.2, 0.09, 0.34], ferro, 18, 8);
  m.palla([x + 0.62, 6.87, z - 1.15], [0.15, 0.07, 0.26], { con: "luce", id: 176, col: acceso ? [1, 0.86, 0.52] : [0.09, 0.1, 0.14] }, 18, 8);
}
const LAMPIONE = [-6, 24] as const;

// ————— il tramonto: l'ombra dell'albero sul muro, come nella foto. È dipinta: l'albero sta dietro chi guarda
const OMBRA: readonly (readonly [number, number, number, number, number])[] = [
  [5.1, 0, 4.9, 1.7, 0.2], [4.9, 1.7, 5.4, 2.7, 0.15], [4.9, 1.7, 4.2, 2.8, 0.12], [5.4, 2.7, 6.2, 3.6, 0.1], [5.4, 2.7, 5.2, 4.2, 0.1], [4.2, 2.8, 3.6, 4.3, 0.08], [4.2, 2.8, 4.5, 4.4, 0.07], [5.0, 1.2, 6.7, 1.75, 0.1], [4.3, 0, 3.5, 1.3, 0.1], [3.5, 1.3, 2.6, 2.1, 0.07], [6.2, 3.6, 6.9, 4.1, 0.06],
  [9.0, 0, 9.5, 2.2, 0.14], [9.5, 2.2, 10.4, 3.7, 0.1], [9.5, 2.2, 9.0, 3.9, 0.09], [10.0, 3.0, 10.9, 3.4, 0.06], [20.4, 0, 20.9, 2.6, 0.13], [20.9, 2.6, 20.3, 4.4, 0.09], [20.9, 2.6, 21.7, 4.0, 0.08],
];
function ombraDipinta(x: number, y: number): number {
  let o = 0;
  for (const [ax, ay, bx, by, w] of OMBRA) {
    const [dx, dy] = [bx - ax, by - ay];
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    o = Math.max(o, 0.62 * Math.exp(-((d / (w * 1.5)) ** 2)));
  }
  return clamp(o + 0.12 * Math.max(0, Math.sin(x * 2.3 + y) * Math.sin(y * 2.9 - x)));
}
/** Sul fianco i rami fini fanno tante strisce. */
const strisce = (z: number, y: number) => 0.55 * clamp(0.45 + 0.6 * Math.sin(z * 9 + 1.7 * Math.sin(y * 1.3 + z)) * Math.sin(z * 4.3 - y * 0.9) + 0.25 * Math.sin(z * 21 + y * 2));

/** Fuori dalla luce il mondo finisce: i colori si spengono allontanandosi dal cerchio del lampione. Le cose accese da sé no. */
function spegni(m: Maglia, centro: number): void {
  for (let i = 0; i < m.nv; i++) {
    const p = i * PASSO;
    if (m.v[p + 12] === PENNELLO.luce) continue;
    const [x, y, z] = [m.v[p], m.v[p + 1], m.v[p + 2]];
    const d = Math.hypot(x - centro, (z - 5.5) * 0.8, Math.max(0, y - 3) * 1.35);
    const k = 0.97 * clamp((d - 4.6) / 8.2) ** 0.85;
    for (let c = 0; c < 3; c++) m.v[p + 9 + c] += (BUIO[c] - m.v[p + 9 + c]) * k;
    // i licheni dei coppi non sentono il colore: lontano dalla luce brillerebbero da soli
    if (k > 0.62 && m.v[p + 12] === PENNELLO.tetto) m.v[p + 12] = PENNELLO.liscio;
  }
}

/** Tutto il bar. `cerchio`: di sera, attorno a che punto della facciata cade la luce del lampione; null è la luce della foto. */
function bar(m: Maglia, cerchio: number | null, acceso: boolean): void {
  const sera = cerchio !== null;
  const pieno = sera && acceso;
  const velo = (c: Colore, o: number) => mescola(c, [0.38, 0.4, 0.5], o);
  const sporco = (x: number, y: number) => mescola(MURO, [0.66, 0.58, 0.47], 0.2 * clamp(1.4 - y) + 0.1 * (0.5 + 0.5 * Math.sin(x * 1.7 + Math.sin(y * 2))));
  facciata(m, sera || !acceso ? sporco : (x, y) => velo(sporco(x, y), ombraDipinta(x, y)));
  fianco(m, sera || !acceso ? sporco : (z, y) => velo(sporco(z, y), strisce(z, y)));
  if (pieno) dentro(m);
  infissi(m, sera ? [0.05, 0.06, 0.09] : [0.2, 0.28, 0.36], pieno);
  for (let i = 0; i < 4; i++) pilastro(m, i * CAMPATA - (i ? 0 : 0.07), 0, PIL.largo, PIL.fondo, PIL.alto, 100 + i * 7);
  pilastro(m, 4 * CAMPATA, -0.25, 0.72, 1.0, PIL.alto, 140);
  for (const x of [0, 4 * CAMPATA]) pilastro(m, x, FONDO - 0.65, PIL.largo, PIL.fondo, 3.55, 150 + x);
  tetto(m);
  sulTetto(m);
  m.dove([0, 0, 0.01], giroY(0), () => { insegnaTrattoria(m, 155); insegnaCircolo(m, 156); tavola(m, { x: [21.3, 24.6], y: [3.15, 3.75], arco: 2.0, su: 0.36, spessa: 0.14 }, 156, [0.12, 0.09, 0.09]); });
  bandiere(m);
  cortile(m);
  davanti(m, sera);
  piazzale(m, sera);
  intorno(m);
  if (cerchio !== null) {
    spegni(m, cerchio);
    lampione(m, pieno);
  }
}

// ————— quello che serve a chi scrive una scena
const PANCA = 0.52;
/** I posti: davanti all'insegna sul piazzale, sulla soglia del circolo, sotto la gronda fra i pilastri, sulla panca, sul cordolo. */
const POSTI = {
  piazzale_sinistra: { x: 7.9, z: 6.6, yaw: 0.25 },
  piazzale_centro: { x: 8.85, z: 6.5, yaw: 0 },
  piazzale_destra: { x: 10.2, z: 6.6, yaw: -0.25 },
  piazzale_fuori: { x: 4.3, z: 6.8, yaw: 0.4 },
  soglia: { x: 12.85, z: 1.05, yaw: -0.15 },
  portico: { x: 10.1, z: 0.75, yaw: -0.2 },
  portico_muro: { x: 9.95, z: 0.42, yaw: 0.1 },
  panca_sinistra: { x: 15.75, z: 1.33, yaw: 0, seduta: PANCA },
  panca_destra: { x: 16.75, z: 1.33, yaw: 0, seduta: PANCA },
  cordolo: { x: 3.6, z: CORDOLO - 0.02, yaw: 0, seduta: 0.14 },
} as const;
const LUMI: readonly Lume[] = [
  { dove: [11.75, 1.9, 0.35], colore: [0.75, 0.46, 0.18], raggio: 3.2 },
  { dove: [13.9, 1.9, 0.35], colore: [0.6, 0.36, 0.14], raggio: 2.6 },
  { dove: [2.3, 2.1, 0.5], colore: [0.5, 0.3, 0.12], raggio: 2.6 },
];
const OMBRE = { attorno: [7, 2.6, 2.5] as V3, raggio: 11 };
const sera = (cerchio: number): Luogo => ({ disegna: (m, acceso) => bar(m, cerchio, acceso), acceso: SERA, spento: SERA_SPENTA, lumi: (_t, acceso) => (acceso ? LUMI : []), ombre: { ...OMBRE, attorno: [cerchio - 0.6, 2.6, 2.5] }, posti: POSTI });
/** La sera davanti alle due insegne. */
export const BAR_SERA = sera(7.6);
/** La stessa sera più a destra: la luce cade sulla panca. */
export const BAR_SERA_PANCA = sera(15.6);
export const BAR_TRAMONTO: Luogo = { disegna: (m, acceso) => bar(m, null, acceso), acceso: TRAMONTO, spento: DOPO_IL_SOLE, ombre: { attorno: [9, 2.6, 0], raggio: 17 }, posti: POSTI };

/** Le inquadrature pronte. `foto` è il punto da cui è stata presa la foto. */
export const RIPRESE = {
  largo: { da: [7.2, 1.5, 15.2], a: [7.2, 2.42, 0], apre: 0.268 },
  piazzale: { da: [9.2, 1.5, 11.6], a: [9.2, 1.45, 6.6], apre: 0.206 },
  soglia: { da: [11.1, 1.45, 7.4], a: [11.1, 1.62, 0], apre: 0.24 },
  panca: { da: [16.3, 1.35, 7.2], a: [16.3, 1.35, 1.3], apre: 0.24 },
  foto: { da: [-15.97, 1.41, 17.13], a: [-15.97 + Math.sin(0.9064) * Math.cos(0.1594), 1.41 + Math.sin(0.1594), 17.13 - Math.cos(0.9064) * Math.cos(0.1594)], apre: 0.2767 },
} as const satisfies Record<string, Ripresa>;
