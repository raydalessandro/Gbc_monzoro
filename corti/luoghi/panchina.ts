// luoghi/panchina.ts — una panchina sotto un lampione, di sera, in fondo a un parcheggio. Inventata: non ritrae un posto vero. Puro.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, mescola } from "../motore/solido/maglia";
import type { Ora } from "../motore/solido/quadro";
import { giroZ, unita } from "../motore/solido/vet";
import type { Luogo } from "./luogo";

/** Il lampione acceso: la sola luce. */
export const ACCESO: Ora = {
  sole: unita([-0.38, 0.62, 0.8]),
  luce: [1.12, 0.9, 0.58],
  ombra: [0.25, 0.27, 0.42],
  terra: [0.24, 0.2, 0.24],
  cielo: { alto: [0.035, 0.045, 0.1], basso: [0.1, 0.1, 0.17], nuvole: [0.1, 0.1, 0.16], quante: 0.3 },
  aria: { colore: [0.07, 0.08, 0.15], metri: 60 },
  alone: 0,
};
/** Il lampione spento: resta un filo di blu. */
export const SPENTO: Ora = { ...ACCESO, luce: [0.1, 0.14, 0.27], ombra: [0.13, 0.16, 0.29], terra: [0.09, 0.1, 0.18] };

export const SEDUTA = 0.45;
const LAMPIONE = [-1.75, -0.75] as const;

/** Una lattina in piedi, col centro della base in `c`. */
export function lattina(m: Maglia, col: Colore, id: number): void {
  const G = [[0, 0], [0.026, 0], [0.032, 0.006], [0.032, 0.109], [0.026, 0.117], [0.024, 0.115], [0, 0.115]];
  m.foglio(20, 6, (u, v) => { const [q, y] = G[Math.round(v * 6)]; return [Math.sin(u * TAU) * q, y, Math.cos(u * TAU) * q]; }, { con: "liscio", id, col: (_u, v) => (v > 0.6 || v < 0.25 ? [0.62, 0.62, 0.6] : col) }, { tondo: true });
}

export const ASFALTO: Colore = [0.36, 0.36, 0.38];
/** Il colore di dove la luce non arriva. */
export const NERO: Colore = [0.035, 0.04, 0.07];

/** La panchina, il lampione, il cestino e le lattine per terra: quello che resta uguale qualunque cosa ci sia attorno. `r` è il caso del luogo. */
export function arredo(m: Maglia, acceso: boolean, r: () => number): void {
  // la panchina: due cavalletti di ghisa e le assi
  const ferro: Colore = [0.17, 0.2, 0.2];
  for (const x of [-0.86, 0.86]) {
    m.tubo([[x, 0, 0.17, 0.02], [x, 0.4, 0.13, 0.02], [x, 0.42, -0.2, 0.02], [x, 0.9, -0.36, 0.018]], { con: "liscio", id: 160, col: ferro }, { giro: 8, fitto: 4 });
    m.tubo([[x, 0, -0.34, 0.02], [x, 0.41, -0.16, 0.02]], { con: "liscio", id: 160, col: ferro }, { giro: 8 });
  }
  const legno = () => mescola([0.42, 0.27, 0.17], [0.26, 0.17, 0.12], r());
  for (let i = 0; i < 4; i++) m.scatola([0, SEDUTA - 0.035, 0.15 - i * 0.105], [2.0, 0.035, 0.088], { con: "legno", id: 161 + (i % 2), col: legno() }, 6);
  for (let i = 0; i < 3; i++) m.scatola([0, 0.57 + i * 0.115, -0.235 - i * 0.04], [2.0, 0.09, 0.03], { con: "legno", id: 163 + (i % 2), col: legno() }, 6);
  // il lampione
  const [lx, lz] = LAMPIONE;
  m.tubo([[lx, 0, lz, 0.075], [lx, 0.35, lz, 0.07], [lx, 0.4, lz, 0.042], [lx, 2.45, lz, 0.034]], { con: "liscio", id: 165, col: ferro }, { giro: 12, fitto: 2 });
  m.tubo([[lx, 2.44, lz, 0.034], [lx + 0.08, 2.62, lz + 0.06, 0.03], [lx + 0.36, 2.68, lz + 0.22, 0.028]], { con: "liscio", id: 165, col: ferro }, { giro: 10, fitto: 6 });
  m.palla([lx + 0.44, 2.67, lz + 0.26], [0.23, 0.075, 0.17], { con: "liscio", id: 166, col: ferro }, 18, 8);
  m.palla([lx + 0.44, 2.625, lz + 0.27], [0.18, 0.065, 0.13], { con: "luce", id: 167, col: acceso ? [1, 0.86, 0.52] : [0.09, 0.1, 0.14] }, 18, 8);
  // il cestino che nessuno svuota
  const [bx, bz] = [1.5, -0.2];
  m.foglio(28, 6, (u, v) => { const a = u * TAU; const q = 0.19 + 0.025 * v; return [bx + Math.sin(a) * q, 0.12 + 0.52 * v, bz + Math.cos(a) * q]; }, { con: "liscio", id: 168, col: (u) => mescola([0.2, 0.3, 0.24], [0.08, 0.12, 0.1], 0.5 + 0.5 * Math.sin(u * TAU * 14)) }, { tondo: true });
  m.palla([bx, 0.63, bz], [0.2, 0.1, 0.2], { con: "stoffa", id: 169, col: [0.13, 0.13, 0.15] }, 16, 8);
  m.dove([bx - 0.07, 0.68, bz + 0.06], giroZ(0.35), () => lattina(m, [0.72, 0.2, 0.16], 170));
  m.scatola([bx + 0.08, 0.7, bz + 0.03], [0.24, 0.035, 0.24], { con: "liscio", id: 171, col: [0.74, 0.66, 0.52] });
  for (const [x, z, c] of [[1.12, 0.42, [0.7, 0.2, 0.16]], [-0.62, 0.62, [0.3, 0.42, 0.3]]] as const) m.dove([x, 0.033, z], giroZ(-1.57), () => lattina(m, c as Colore, 172));
}

export function panchina(m: Maglia, acceso: boolean): void {
  const r = dado(41);
  // per terra la luce fa un tondo, poi il mondo finisce
  m.foglio(90, 60, (u, v) => [lerp(-14, 14, u), 0, lerp(-9, 6, v)], { con: "liscio", id: 0, col: (u, v) => { const d = Math.hypot(lerp(-14, 14, u) + 0.5, (lerp(-9, 6, v) - 0.1) * 1.25); return mescola(ASFALTO, NERO, clamp((d - 1.6) / 3.2) ** 0.8 * 0.97); } }, { riposo: (u, v) => [u * 28, v * 15, 2] });
  // le righe del parcheggio, consumate
  for (const x of [-3.1, -0.7, 1.7]) m.foglio(2, 14, (u, v) => [x + u * 0.11 + 0.5 * v, 0.004, lerp(0.95, 4, v)], { con: "liscio", id: 0, col: (_u, v) => mescola([0.72, 0.7, 0.62], NERO, clamp(v * 1.4 + 0.12 * Math.abs(x))) }, { riposo: (u, v) => [u, v * 4, x] });
  arredo(m, acceso, r);
  // la siepe, e dietro un palazzo con tre finestre accese
  for (let i = 0; i < 46; i++) { const x = lerp(-9, 9, (i + r()) / 46); const g = 0.42 + 0.3 * r(); m.palla([x, 0.35 + 0.3 * r(), -2.1 - 0.7 * r()], [g * 1.2, g, g * 0.8], { con: "foglia", id: 0, col: mescola([0.12, 0.17, 0.12], NERO, clamp(Math.abs(x + 0.6) / 4.5)) }, 14, 10); }
  m.scatola([2.6, 0, -13], [15, 9.5, 5], { con: "liscio", id: 180, col: [0.1, 0.105, 0.15] }, 4);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
    const viva = [[1, 1], [4, 0], [5, 2]].some(([a, b]) => a === i && b === j);
    m.scatola([-3.6 + i * 2.05, 2.1 + j * 2.35, -10.49], [0.85, 1.15, 0.03], { con: "luce", id: 181, col: viva ? [0.75, 0.55, 0.26] : [0.045, 0.05, 0.085] });
  }
}

export const PANCHINA: Luogo = { disegna: panchina, acceso: ACCESO, spento: SPENTO, ombre: { attorno: [0, 0.8, 0], raggio: 2.6 } };
