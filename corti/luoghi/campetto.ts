// luoghi/campetto.ts — il campetto di Monzoro: due campi in erba sintetica col bordo blu, le porte, il canestro, lo scivolo, la montagnola. Puro.
//
// Misure e posti vengono da una foto, ricostruendo dove stava chi l'ha scattata: x corre da una porta all'altra (0 a metà campo),
// z verso chi guardava (il fondo, con gli scivoli e le panchine, è a z negativa). La foto non sta in questa repo.
// Di inventato c'è solo un lampione a globo dalla parte di chi fotografa (CAMPO), che nella foto non si può vedere.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, mescola, PASSO, PENNELLO } from "../motore/solido/maglia";
import { ciuffo } from "../motore/solido/natura";
import type { Lume, Ora, Ripresa } from "../motore/solido/quadro";
import { GIORNO } from "../motore/solido/luci";
import { type V3, giroY, meno, unita } from "../motore/solido/vet";
import { SCIVOLI, SEDUTA_PANCA, canestro, capanno, conifera, fogliame, fontanella, type Fronde, fronde, globo, lanterna, moncone, panca, porta, scivolo } from "./campetto_pezzi";
import type { Luogo } from "./luogo";

/** Mezzo campo da porta a porta, mezzo di traverso, la striscia blu fra i due campi, la fine del secondo campo, quanto è largo il bordo. */
const [L, W, STRISCIA, FONDO, BORDO] = [7, 6.5, 7.6, 21.2, 1.35];
type Luce = { p: V3; forte: number };
const LAMPIONI = { montagnola: [-10.5, 3.9, -1], angolo: [-13.8, 4.2, -17.3], scivolo: [-13.9, 3.5, -29.4], campo: [2.5, 3.9, 9.9] } as const satisfies Record<string, V3>;
const LUCI: readonly Luce[] = [{ p: LAMPIONI.montagnola, forte: 1 }, { p: LAMPIONI.angolo, forte: 0.9 }, { p: LAMPIONI.scivolo, forte: 1.05 }, { p: LAMPIONI.campo, forte: 1 }];

const rumore = (x: number, z: number) => Math.sin(x * 1.7 + z * 0.6) * 0.5 + Math.sin(x * 0.7 - z * 1.9 + 2) * 0.35 + Math.sin(x * 3.9 + z * 3.1) * 0.15;
/** Dove sta il gradino di terra su cui ci si siede, e quanto è alto. */
const [GRADINO, GRADINO_ALTO] = [-11.95, 0.4];
/** La montagnola di terra dietro la porta di sinistra: gobbe da bici, l'erba solo in cima. */
export function quota(x: number, z: number): number {
  const gobba = (cx: number, cz: number, rx: number, rz: number, h: number) => { const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2; return h * Math.exp(-d * d * 0.55 - d * 0.35); };
  const h = Math.max(gobba(-15.2, 2.5, 3.6, 5.5, 1.55), gobba(-14.9, -5.6, 3.3, 3.5, 1.5), gobba(-14.4, -11.2, 2.7, 3.3, 1.15), gobba(-19, -3, 4.5, 11, 1.35));
  const terra = h < 0.03 ? 0 : (h - 0.03) * (1 + 0.1 * rumore(x * 1.4, z * 1.4));
  // ai piedi la terra è tagliata a gradino, dalle ruote: ci si può sedere
  const qui = clamp((z + 8.2) / 1.2) * clamp((-3 - z) / 1.2);
  if (qui <= 0) return terra;
  return lerp(terra, x > GRADINO ? 0 : x > GRADINO - 0.45 ? GRADINO_ALTO + 0.02 * rumore(x, z * 2) : Math.max(GRADINO_ALTO, terra), qui);
}

const VERDE: Colore = [0.15, 0.32, 0.14];
const BLU: Colore = [0.03, 0.24, 0.74];
const RIGA: Colore = [0.8, 0.82, 0.78];
const PRATO: Colore = [0.24, 0.32, 0.13];
const TERRA: Colore = [0.4, 0.31, 0.21];

function suolo(m: Maglia): void {
  // il prato attorno, fitto vicino al campo e largo in fondo; sotto il campo sta un dito più giù
  const largo = (u: number, c: number) => { const s = u * 2 - 1; return c + s * 26 + Math.sign(s) * Math.max(0, Math.abs(s) - 0.55) ** 2 * 260; };
  const sotto = (x: number, z: number) => Math.abs(x) < L + BORDO && z < W + BORDO && z > -FONDO - BORDO;
  m.foglio(300, 170, (u, v) => { const [x, z] = [largo(u, -6), largo(1 - v, -11)]; return [x, sotto(x, z) ? -0.05 : quota(x, z), z]; }, { con: "terra", id: 0, col: (u, v) => {
    const [x, z] = [largo(u, -6), largo(1 - v, -11)];
    const h = quota(x, z);
    const pende = Math.hypot(quota(x + 0.3, z) - h, quota(x, z + 0.3) - h) / 0.3;
    const nuda = h > 0.05 ? clamp(pende * 1.9 - 0.25 + 0.35 * rumore(x * 1.3, z * 1.3)) : clamp(0.55 * rumore(x * 0.5, z * 0.5) - 0.05) * (z < -24 ? 0.9 : 0.35);
    return mescola(mescola(PRATO, [0.33, 0.35, 0.16], clamp(0.5 + 0.5 * rumore(x * 0.4, z * 0.4))), TERRA, nuda);
  } });
  // il blu tutto attorno, e i due campi verdi sopra
  const piano = (x0: number, x1: number, z0: number, z1: number, y: number, col: Colore) => m.foglio(Math.ceil((x1 - x0) / 0.5), Math.ceil((z1 - z0) / 0.5), (u, v) => [lerp(x0, x1, u), y, lerp(z1, z0, v)], { con: "terra", id: 0, col });
  piano(-L - BORDO, L + BORDO, -FONDO - BORDO, W + BORDO, 0, BLU);
  piano(-L, L, -W, W, 0.004, VERDE);
  piano(-L, L, -FONDO, -STRISCIA, 0.004, VERDE);
  // le righe bianche
  // il pelo bianco sta più su di quello verde: da lontano è quello che fa vedere la riga
  const riga = (P: readonly (readonly [number, number])[], largo = 0.085) => m.foglio(P.length - 1, 3, (u, v) => {
    const i = Math.round(u * (P.length - 1));
    const j = Math.round(v * 3);
    const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(P.length - 1, i + 1)]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const k = [-0.5, -0.42, 0.42, 0.5][j] * largo;
    return [P[i][0] + ((b[1] - a[1]) / d) * k, j % 3 ? (P[i][1] < -STRISCIA ? 0.03 : 0.018) : 0.004, P[i][1] - ((b[0] - a[0]) / d) * k];
  }, { con: "terra", id: 0, col: RIGA });
  const dritta = (x0: number, z0: number, x1: number, z1: number, largo?: number) => riga(Array.from({ length: 30 }, (_, i) => [lerp(x0, x1, i / 29), lerp(z0, z1, i / 29)]), largo);
  const arco = (x: number, z: number, r: number, a0: number, a1: number) => riga(Array.from({ length: 49 }, (_, i) => { const a = lerp(a0, a1, i / 48); return [x + Math.sin(a) * r, z + Math.cos(a) * r]; }));
  const e = 0.05;
  for (const [z0, z1] of [[-W, W], [-FONDO, -STRISCIA]]) { for (const s of [-1, 1]) dritta(s * L, z0 - e, s * L, z1 + e, 0.1); dritta(-L, z0, L, z0, 0.1); dritta(-L, z1, L, z1, 0.1); dritta(0, z0, 0, z1); arco(0, (z0 + z1) / 2, 1.55, 0, TAU); }
  // le aree: mezzelune davanti alle porte, e quelle del basket
  for (const s of [-1, 1]) {
    dritta(s * (L - 2.7), -1.5, s * (L - 2.7), 1.5);
    for (const k of [-1, 1]) arco(s * L, k * 1.5, 2.7, k > 0 ? 0 : -s * Math.PI, (-s * Math.PI) / 2);
    const c = -(STRISCIA + FONDO) / 2;
    for (const k of [-1.5, 1.5]) dritta(s * L, c + k, s * (L - 3), c + k);
    dritta(s * (L - 3), c - 1.5, s * (L - 3), c + 1.5);
    arco(s * (L - 3), c, 1.5, s > 0 ? -Math.PI : 0, s > 0 ? 0 : Math.PI);
  }
}

function erba(m: Maglia): void {
  const r = dado(77);
  const fuori = (x: number, z: number) => Math.abs(x) > L + BORDO + 0.04 || z > W + BORDO + 0.04 || z < -FONDO - BORDO - 0.04;
  const metti = (x: number, z: number, h: number) => { if (fuori(x, z)) ciuffo(m, [x, quota(x, z), z], h, mescola([0.36, 0.47, 0.18], [0.52, 0.52, 0.26], r()), r, 5); };
  // un orlo disordinato contro il blu, e ciuffi sparsi dove si guarda da vicino
  for (let i = 0; i < 900; i++) { const z = lerp(-FONDO - BORDO, W + BORDO, r()); metti(-L - BORDO - 0.05 - 0.35 * r() ** 2, z, lerp(0.05, 0.16, r())); }
  for (let i = 0; i < 700; i++) metti(lerp(-L - BORDO, L + BORDO, r()), -FONDO - BORDO - 0.05 - 0.4 * r() ** 2, lerp(0.05, 0.16, r()));
  for (let i = 0; i < 1100; i++) metti(lerp(-15.5, -8.4, r()), lerp(-19, 6, r()), lerp(0.05, 0.2, r() ** 2));
  for (let i = 0; i < 1500; i++) metti(lerp(-18, -3, r()), lerp(-34, -22.6, r()), lerp(0.04, 0.13, r() ** 2));
}

const ACERO: Fronde = { alto: 12, largo: 3.6, fusti: 4, nudo: 0.24, verde: [0.27, 0.4, 0.13], foglie: 480, grande: 0.18, macchie: 44 };
const SCURO: Colore = [0.14, 0.24, 0.1];
function verde(m: Maglia): void {
  const albero = (x: number, z: number, A: Partial<Fronde>, seme: number) => m.dove([x, 0, z], giroY(seme), () => fronde(m, { ...ACERO, ...A }, seme));
  // gli aceri a più fusti fra il campo e il fondo
  albero(-5.4, -25.7, { alto: 11, largo: 3.3 }, 11);
  albero(-0.9, -32.5, { alto: 11.5, largo: 3.7 }, 12);
  albero(4.6, -27.5, { alto: 12.5, largo: 4 }, 13);
  albero(10.5, -24, { alto: 13.5, largo: 4.2, fusti: 3 }, 14);
  // dietro le panchine e lo scivolo: chiome scure e fitte
  for (const [x, z, a, s] of [[-13.2, -37.5, 9, 21], [-7.2, -38, 8.5, 22], [-20.5, -36, 10, 23], [-24.5, -29, 11, 24], [2.5, -39, 9, 25]] as const) albero(x, z, { alto: a, largo: 3.6, fusti: 1, nudo: 0.2, verde: SCURO, foglie: 620, grande: 0.15, macchie: 34 }, s);
  // i due a punta e quello tondo a sinistra del canestro
  albero(-22.6, -23, { alto: 13, largo: 3, fusti: 1, nudo: 0.08, verde: [0.2, 0.35, 0.12], punta: true, foglie: 560, grande: 0.15, macchie: 46 }, 31);
  albero(-20.2, -26.2, { alto: 11.5, largo: 2.6, fusti: 1, nudo: 0.08, verde: [0.2, 0.35, 0.12], punta: true, foglie: 560, grande: 0.15, macchie: 40 }, 32);
  albero(-21.5, -15.8, { alto: 9.2, largo: 3.4, fusti: 1, nudo: 0.06, verde: [0.24, 0.34, 0.17], foglie: 330, macchie: 40 }, 33);
  // in fondo a sinistra: l'abete, il cedro, una riga di piante basse
  m.dove([-33, 0, -11.5], giroY(1), () => conifera(m, 10.5, 2.9, [0.1, 0.17, 0.13], 41));
  m.dove([-33, 0, 1.5], giroY(2), () => conifera(m, 10, 4.8, [0.12, 0.18, 0.17], 42));
  for (const [i, z] of [-19, -8, -5, 6, 11].entries()) albero(-32 - (i % 2) * 2, z, { alto: 6 + (i % 3), largo: 3, fusti: 1, nudo: 0.05, verde: [0.2, 0.31, 0.11], foglie: 130, grande: 0.34, macchie: 22 }, 50 + i);
  // i due potati a moncone, dietro lo scivolo
  m.dove([-19, 0, -29.7], giroY(0.4), () => moncone(m, 12, 61));
  m.dove([-16.3, 0, -33], giroY(2.1), () => moncone(m, 13, 62));
  // le siepi: quella in cima alla montagnola e quella lungo la recinzione
  const r = dado(9);
  const siepe = (x0: number, z0: number, x1: number, z1: number, base: number, alta: number, spessa: number, col: Colore, fitta = 26) => {
    const lungo = Math.hypot(x1 - x0, z1 - z0);
    const [dx, dz] = [(x1 - x0) / lungo, (z1 - z0) / lungo];
    const f = (u: number, v: number): V3 => { const a = v * Math.PI; const s = u * lungo; const [c, h] = [Math.cos(a), Math.sin(a)]; const q = Math.sign(c) * Math.abs(c) ** 0.4 * spessa * (1 + 0.1 * Math.sin(s * 2.3)); return [x0 + dx * s - dz * q, base + alta * h ** 0.4 * (1 + 0.04 * Math.sin(s * 1.9) + 0.03 * Math.sin(s * 5.1)), z0 + dz * s + dx * q]; };
    m.foglio(Math.ceil(lungo * 5), 16, f, { con: "fronda", id: 0, col: (u, v) => mescola(per_(col, 0.55), col, clamp(Math.sin(v * Math.PI) ** 2 + 0.2 * Math.sin(u * lungo * 3))) }, { riposo: (u, v) => { const p = f(u, v); return [p[0] * 6, p[1] * 6, p[2] * 6]; } });
    for (let i = 0; i < lungo * fitta; i++) { const p = f(r(), lerp(0.08, 0.92, r())); const g = lerp(0.1, 0.18, r()); const a = r() * TAU; const da = m.nv; const c = mescola(per_(col, 0.7), mescola(col, [0.6, 0.66, 0.25], 0.35), r());
      for (const [u, w] of [[0, 0], [0.35, 0.3], [1, 0], [0.35, -0.3]]) m.punto([p[0] + (Math.sin(a) * u + Math.cos(a) * w) * g, p[1] + (u * 0.7 + 0.1) * g, p[2] + (Math.cos(a) * u - Math.sin(a) * w) * g], [0, 0.8, 0.6], p, c, PENNELLO.foglia, 0);
      m.triangolo(da, da + 1, da + 2); m.triangolo(da, da + 2, da + 3); }
  };
  siepe(-20.4, -5.4, -20.4, -15.6, 0.9, 1.5, 0.6, [0.19, 0.33, 0.08], 130);
  // lontano, tutto attorno, una riga scura di piante: da nessuna parte si deve vedere dove finisce il prato
  for (const [x0, z0, x1, z1] of [[-50, 40, -50, -80], [-50, -84, 60, -84], [46, -80, 46, 40]] as const) {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.6);
    for (let i = 0; i <= n; i++) { const a = lerp(3.6, 6.6, r()); fogliame(m, [lerp(x0, x1, i / n) + r() * 2, a * 0.48, lerp(z0, z1, i / n) + r() * 2], [2.5, a * 0.55, 2.5], [0.15, 0.22, 0.12], r, 210, 0.55); }
    siepe(x0, z0, x1, z1, 0, 2.2, 0.8, [0.1, 0.15, 0.08], 8);
  }
  siepe(-48, -35.6, 16, -35.6, 0, 1.35, 0.5, [0.1, 0.17, 0.07]);
}
const per_ = (c: Colore, k: number): Colore => [c[0] * k, c[1] * k, c[2] * k];

function cose(m: Maglia, acceso: boolean, filo: (p: V3) => number, fuori: readonly string[]): void {
  const giro = Math.PI / 2;
  // lo spago si ingrossa con la distanza, o da lontano si spezzerebbe; il colore cala altrettanto
  const spago = (p: V3): [number, Colore] => { const q = filo(p); const k = clamp((0.0026 / q) ** 0.55, 0.35, 1); return [q, [0.86 * k, 0.87 * k, 0.85 * k]]; };
  m.dove([-L, 0, 0], giroY(giro), () => porta(m, ...spago([-L, 1, 0])));
  m.dove([L, 0, 0], giroY(-giro), () => porta(m, ...spago([L, 1, 0])));
  const c = -(STRISCIA + FONDO) / 2;
  m.dove([-L - 1, 0, c], giroY(giro), () => canestro(m, Math.max(0.003, filo([-L, 2.5, c]))));
  m.dove([L + 1, 0, c], giroY(-giro), () => canestro(m, Math.max(0.003, filo([L, 2.5, c]))));
  for (const [nome, [x, y, z]] of Object.entries(LAMPIONI).filter(([n]) => !fuori.includes(n))) m.dove([x, quota(x, z), z], giroY(0.3), () => (nome === "scivolo" ? lanterna(m, y, acceso) : globo(m, y, acceso)));
  m.dove(SCIVOLO, giroY(giro), () => scivolo(m));
  for (const [i, x] of PANCHE.entries()) m.dove([x, 0, PANCHE_Z], giroY(i ? -0.02 : 0.03), () => panca(m, 5 + i));
  m.dove([-0.7, 0, -29.6], giroY(-0.2), () => fontanella(m));
  m.dove([-19.6, 1.35, -2.4], giroY(giro), () => capanno(m));
  // la recinzione verde in fondo, e oltre le case basse coi tetti rossi
  const rete: Colore = [0.08, 0.16, 0.12];
  for (let x = -47; x <= 16; x += 2.5) m.tubo([[x, 0, -34.7, 0.025], [x, 2, -34.7, 0.025]], { con: "liscio", id: 0, col: rete }, { giro: 6 });
  for (const y of [0.12, 1.05, 1.96]) m.tubo([[-47, y, -34.7, 0.012], [16, y, -34.7, 0.012]], { con: "liscio", id: 0, col: rete }, { giro: 5 });
  for (const [x, w, vive] of [[-34, 26, [2]], [-3, 30, [1, 5]], [30, 26, [3]]] as const) {
    m.scatola([x, 0, -72], [w, 6.2, 9], { con: "liscio", id: 0, col: [0.42, 0.3, 0.22] }, 6);
    for (const s of [-1, 1]) m.foglio(12, 3, (u, v) => [x + lerp(-w / 2 - 0.6, w / 2 + 0.6, s > 0 ? u : 1 - u), lerp(6.0, 8.6, v), -72 + s * lerp(5.3, 0, v)], { con: "tetto", id: 0, col: [0.46, 0.18, 0.11] }, { riposo: (u, v) => [u * w, v * 6, x] });
    for (let i = 0; i < 7; i++) for (const y of [1.1, 3.9]) { const viva = acceso !== null && (vive as readonly number[]).includes(i) && y > 2; m.scatola([x + lerp(-w / 2 + 2, w / 2 - 2, i / 6), y, -67.48], [1.1, 1.4, 0.04], { con: "luce", id: 0, col: viva ? [0.72, 0.5, 0.22] : [0.05, 0.055, 0.09] }); }
  }
}
const SCIVOLO: V3 = [-13.3, 0, -27.3];
const PANCHE = [-12, -9.5] as const;
const PANCHE_Z = -31.2;

/** Spegne quello che i lampioni non raggiungono: di notte, fuori dalla luce, il mondo finisce. Il sole del motore arriva dappertutto, i lampioni no. */
function notte(m: Maglia, da: number, acceso: boolean): void {
  for (let i = da; i < m.nv; i++) {
    const o = i * PASSO;
    if (m.v[o + 12] === PENNELLO.luce) continue;
    const [x, y, z] = [m.v[o], m.v[o + 1], m.v[o + 2]];
    let q = 0;
    if (acceso) for (const { p, forte } of LUCI) { const d = Math.hypot(x - p[0], (y - p[1]) * 0.8, z - p[2]); q += forte / (1 + (d / 6.4) ** 2) ** 1.7; }
    // vicino al palo arriva un po' più di quello che il colore può dare: è lì che si vede il cerchio di luce
    const k = acceso ? 1.3 * (1 - Math.exp(-1.75 * q)) : 1;
    const c = [0, 1, 2].map((n) => m.v[o + 9 + n]);
    // di sera il verde si spegne: l'attenzione è per chi parla
    const grigio = c[1] > c[2] && c[1] > c[0] * 1.02 ? 0.3 : 0;
    const g = 0.4 * c[0] + 0.45 * c[1] + 0.15 * c[2];
    for (let n = 0; n < 3; n++) m.v[o + 9 + n] = lerp(c[n], g, grigio) * lerp([0.13, 0.15, 0.22][n], 1, k);
  }
}

/** La sera al campetto: il giallo dei globi, l'ombra blu. Il cielo resta un filo più chiaro degli alberi, così i due monconi si leggono in sagoma. */
const sera = (verso: V3, forte = 1): Ora => ({
  sole: unita(verso),
  luce: [1.12 * forte, 0.9 * forte, 0.58 * forte],
  ombra: [0.25 * forte, 0.27 * forte, 0.42 * forte],
  terra: [0.24, 0.2, 0.24],
  cielo: { alto: [0.035, 0.045, 0.1], basso: [0.15, 0.155, 0.27], nuvole: [0.1, 0.1, 0.16], quante: 0.3 },
  aria: { colore: [0.07, 0.08, 0.15], metri: 90 },
  alone: 0,
});
const spenta = (o: Ora): Ora => ({ ...o, luce: [0.1, 0.14, 0.27], ombra: [0.13, 0.16, 0.29], terra: [0.09, 0.1, 0.18] });

/** Un punto del campetto dove si può girare: chi ci sta, da dove si guarda, che lampione lo illumina. */
interface Punto { posti: NonNullable<Luogo["posti"]>; /** le riprese già provate */ riprese: Readonly<Record<string, Ripresa>>; /** da dove arriva la luce su chi parla: dalla parte del lampione più vicino, girata quel tanto che basta perché il palo non si faccia ombra davanti da solo */ verso: V3; attorno: V3; raggio: number; /** quanto è forte la luce (1): da lontano, senza nessuno in primo piano, ne serve di più */ forte?: number; /** i lampioni che da qui restano fuori quadro: la loro luce c'è, ma il palo non si disegna, o la luce finta che sta al suo posto gli farebbe un'ombra in mezzo alla scena */ fuori: readonly (keyof typeof LAMPIONI)[] }
const G = Math.PI / 2;
const NORMALE = 0.268;
export const PUNTI = {
  /** Tutto il campetto dall'angolo della foto: per aprire una scena. */
  veduta: { posti: {}, riprese: { largo: { da: [8, 1.5, 8.8], a: [-1.18, 1.98, -4.31], apre: 0.42 } }, verso: [0.9, 0.55, 0.45], attorno: [-4, 0, -2], raggio: 6.5, forte: 1.95, fuori: ["campo"] },
  /** Davanti alla porta, con la rete e la montagnola dietro. */
  porta: {
    posti: { palo: { x: -6.62, z: 1.28, yaw: G - 0.2 }, mezzo: { x: -6.5, z: 0, yaw: G }, altro_palo: { x: -6.62, z: -1.28, yaw: G + 0.2 } },
    riprese: { largo: { da: [0.1, 1.3, 0], a: [-6.6, 1.24, 0], apre: 0.288 }, due: { da: [-2.3, 1.42, 0.55], a: [-6.6, 1.36, 0.55], apre: 0.17 } },
    verso: [0.75, 0.52, 0.62], attorno: [-6.7, 0.9, 0], raggio: 2.4, fuori: ["campo"],
  },
  /** Le due panchine in fondo, con lo scivolo appena fuori a sinistra. */
  panchine: {
    posti: { sinistra: { x: PANCHE[0] - 0.42, z: PANCHE_Z, yaw: 0, seduta: SEDUTA_PANCA }, sinistra2: { x: PANCHE[0] + 0.42, z: PANCHE_Z, yaw: 0, seduta: SEDUTA_PANCA }, destra: { x: PANCHE[1] - 0.42, z: PANCHE_Z, yaw: 0, seduta: SEDUTA_PANCA }, destra2: { x: PANCHE[1] + 0.42, z: PANCHE_Z, yaw: 0, seduta: SEDUTA_PANCA } },
    riprese: { largo: { da: [-10.75, 1.3, PANCHE_Z + 6.6], a: [-10.75, 1.13, PANCHE_Z], apre: NORMALE }, sinistra: { da: [PANCHE[0], 1.16, PANCHE_Z + 4.2], a: [PANCHE[0], 1.05, PANCHE_Z], apre: 0.17 }, destra: { da: [PANCHE[1], 1.16, PANCHE_Z + 4.2], a: [PANCHE[1], 1.05, PANCHE_Z], apre: 0.17 } },
    verso: [-0.55, 0.62, 0.85], attorno: [-10.75, 0.8, PANCHE_Z], raggio: 3.2, fuori: ["scivolo"],
  },
  /** In fondo ai due scivoli, uno per uno: la casetta e i monconi dietro. */
  scivolo: {
    posti: { rosso: { x: SCIVOLO[0] + SCIVOLI.rosso.z, z: SCIVOLO[2] - SCIVOLI.rosso.x, yaw: G, seduta: SCIVOLI.seduta }, giallo: { x: SCIVOLO[0] + SCIVOLI.giallo.z, z: SCIVOLO[2] - SCIVOLI.giallo.x, yaw: G, seduta: SCIVOLI.seduta } },
    riprese: { largo: { da: [SCIVOLO[0] + 6.4, 1.35, -27.9], a: [SCIVOLO[0], 1.5, -27.9], apre: 0.31 }, due: { da: [SCIVOLO[0] + 4.2, 1.1, -27.9], a: [SCIVOLO[0], 0.95, -27.9], apre: 0.17 } },
    verso: [0.55, 0.68, -0.6], attorno: [-14, 0.9, -27.9], raggio: 3.4, fuori: [],
  },
  /** Seduti ai piedi della montagnola, sulla terra. */
  montagnola: {
    posti: { sinistra: { x: GRADINO - 0.2, z: -4.5, yaw: G, seduta: GRADINO_ALTO + 0.03 }, destra: { x: GRADINO - 0.2, z: -6.1, yaw: G, seduta: GRADINO_ALTO + 0.03 } },
    riprese: { largo: { da: [-5.6, 1.35, -5.3], a: [-12.2, 1.15, -5.3], apre: NORMALE }, due: { da: [-7.9, 1.1, -5.3], a: [-12.2, 0.95, -5.3], apre: 0.17 } },
    verso: [1, 0.62, 0.28], attorno: [-12.1, 0.7, -5.3], raggio: 2.2, fuori: ["montagnola"],
  },
} as const satisfies Record<string, Punto>;
export type NomePunto = keyof typeof PUNTI;

/** Il campetto visto da uno dei suoi punti. È sempre lo stesso posto: cambiano il lampione che illumina chi parla e lo spessore dello spago delle reti. `giorno`: col sole, per confrontarlo con la foto. */
export function campetto(dove: NomePunto = "porta", { giorno = false } = {}): Luogo {
  const P: Punto = PUNTI[dove];
  const occhio = Object.values(P.riprese)[0].da;
  const apre = Object.values(P.riprese)[0].apre;
  const acceso = giorno ? { ...GIORNO, sole: unita([-0.55, 0.8, 0.35]) } : sera(P.verso, P.forte);
  return {
    disegna: (m, a) => {
      const da = m.nv;
      suolo(m);
      erba(m);
      verde(m);
      cose(m, a && !giorno, (p) => Math.max(0.0026, Math.hypot(...meno(p, occhio)) * apre * 0.0015), giorno ? [] : P.fuori);
      if (!giorno) notte(m, da, a);
    },
    acceso,
    spento: spenta(acceso),
    lumi: (_t, a): readonly Lume[] => (a && !giorno ? [LAMPIONI.montagnola, LAMPIONI.angolo, LAMPIONI.scivolo, LAMPIONI.campo].map((p) => ({ dove: p, colore: [0.6, 0.44, 0.23], raggio: 5 })) : []),
    ombre: { attorno: P.attorno, raggio: P.raggio },
    posti: P.posti,
  };
}
