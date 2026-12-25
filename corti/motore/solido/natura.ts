// motore/solido/natura.ts — quello che cresce e quello che sta fermo: terreno a raggiera, erba, sassi, alberi, cespugli. Puro.

import { clamp, dado, lerp, TAU } from "../numeri";
import { type Colore, type Maglia, mescola } from "./maglia";
import { type V3, giroY, meno, per, piu, unita } from "./vet";

export interface Suolo {
  quota: (x: number, z: number) => number;
  tinta: (x: number, z: number, y: number, su: number) => Colore;
  /** dove la terra non c'è (una gola): lì il suolo ha un buco, e le pareti le disegna il luogo */
  vuoto?: (x: number, z: number) => boolean;
}
/**
 * Il suolo visto da un posto: fitto sotto i piedi e sempre più largo in lontananza, fino all'orizzonte. Le quote sono quelle
 * vere, quindi da due posti diversi si vede lo stesso posto.
 */
export function distesa(m: Maglia, S: Suolo, cx: number, cz: number, { passo = 0.3, cresce = 1.042, fino = 9000, giro = 400, id = 0, largo = 30, monti = 3700 } = {}): void {
  const R: number[] = [0];
  let d = passo;
  while (R[R.length - 1] < fino) {
    R.push(R[R.length - 1] + d);
    // fin dove ci sono le montagne gli anelli restano stretti: le creste si devono vedere
    d = R[R.length - 1] < monti ? Math.min(largo, d * cresce) : d * 1.2;
  }
  const da = m.nv;
  const H = R.map((r) => Array.from({ length: giro }, (_, i) => S.quota(cx + Math.sin((i / giro) * TAU) * r, cz + Math.cos((i / giro) * TAU) * r)));
  const p = (j: number, i: number): V3 => {
    const a = (((i % giro) + giro) % giro) / giro;
    return [cx + Math.sin(a * TAU) * R[j], H[j][((i % giro) + giro) % giro], cz + Math.cos(a * TAU) * R[j]];
  };
  for (let j = 0; j < R.length; j++)
    for (let i = 0; i < giro; i++) {
      const q = p(j, i);
      const [a, b] = [meno(p(j, i + 1), p(j, i - 1)), meno(p(Math.min(R.length - 1, j + 1), i), p(Math.max(0, j - 1), i))];
      let n: V3 = j === 0 ? [0, 1, 0] : unita([b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]]);
      if (n[1] < 0) n = per(n, -1);
      m.punto(q, n, q, S.tinta(q[0], q[2], q[1], n[1]), 4, id);
    }
  const buco = R.map((r) => Array.from({ length: giro }, (_, i) => S.vuoto?.(cx + Math.sin((i / giro) * TAU) * r, cz + Math.cos((i / giro) * TAU) * r) ?? false));
  for (let j = 0; j < R.length - 1; j++)
    for (let i = 0; i < giro; i++) {
      if (buco[j][i] || buco[j + 1][i] || buco[j][(i + 1) % giro] || buco[j + 1][(i + 1) % giro]) continue;
      const [a, b] = [da + j * giro + i, da + j * giro + ((i + 1) % giro)];
      m.triangolo(a, a + giro, b + giro);
      if (j) m.triangolo(a, b + giro, b);
    }
}

/** Un ciuffo d'erba: fili curvi che partono da un punto. */
export function ciuffo(m: Maglia, p: V3, alto: number, col: Colore, r: () => number, fili = 5): void {
  // il numero del ciuffo viaggia con ogni suo punto (riposo x): così il vento lo piega tutto intero
  const chi = 1 + r();
  for (let i = 0; i < fili; i++) {
    const a = r() * TAU;
    const h = alto * (0.55 + 0.6 * r());
    const via = h * (0.18 + 0.55 * r());
    const l = 0.009 + 0.008 * r() + alto * 0.015;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const base = piu(p, [s * 0.05 * (1 + alto), -0.015 - 0.05 * alto, c * 0.05 * (1 + alto)]);
    const chiaro = mescola(col, [0.86, 0.8, 0.5], 0.08 + 0.34 * r());
    const Q = [0, 0.45, 0.8, 1].map((t): V3 => piu(base, [s * via * t * t, h * (t - 0.18 * t * t), c * via * t * t]));
    const da = m.nv;
    for (const [k, q] of Q.entries()) {
      const w = [0.42, 0.95, 0.55, 0.04][k] * l;
      const t = [0, 0.45, 0.8, 1][k];
      const tinta = mescola(mescola(col, [0.24, 0.3, 0.16], 0.34), chiaro, t);
      m.punto([q[0] + c * w, q[1], q[2] - s * w], [s * 0.3, 0.95, c * 0.3], [chi, t * h, 0], tinta, 12, 0);
      m.punto([q[0] - c * w, q[1], q[2] + s * w], [s * 0.3, 0.95, c * 0.3], [chi, t * h, 0], tinta, 12, 0);
    }
    for (let k = 0; k < 3; k++) {
      const x = da + k * 2;
      m.triangolo(x, x + 1, x + 3);
      m.triangolo(x, x + 3, x + 2);
    }
  }
}

/** Una pietra: una palla presa a colpi, coi tagli netti. */
export function pietra(m: Maglia, p: V3, [w, h, d]: V3, yaw: number, col: Colore, seme: number, id = 0, nu = 14, con: "pietra" | "rupe" = "pietra"): void {
  const r = dado(seme);
  const tagli = Array.from({ length: 9 }, () => ({ n: unita([r() * 2 - 1, r() * 1.5 - 0.35, r() * 2 - 1]), d: 0.66 + 0.3 * r() }));
  const nv = Math.max(5, Math.round(nu * 0.6));
  m.dove(p, giroY(yaw), () =>
    m.foglio(nu, nv, (u, v) => {
      const [a, b] = [u * TAU, (v - 0.5) * Math.PI];
      let q: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
      for (const t of tagli) {
        const k = q[0] * t.n[0] + q[1] * t.n[1] + q[2] * t.n[2];
        if (k > t.d) q = piu(q, per(t.n, (t.d - k) * 0.92));
      }
      return [q[0] * w, q[1] * h, q[2] * d];
    }, { con, id, col: (u, v) => mescola(col, [0.36, 0.34, 0.36], clamp(0.35 - v * 0.6) + 0.06 * Math.sin(u * 20)) }, { tondo: true }),
  );
}

/**
 * Una macchia di foglie: un cuore scuro e attorno le foglie, a mazzetti. I mazzetti prendono luce insieme, come li raggruppa un pennello:
 * sopra chiari, sotto e nelle gole scuri. `grande` è lunga una foglia.
 */
export function chioma(m: Maglia, c: V3, R: V3, col: Colore, r: () => number, { foglie = 160, grande = 0.3, id = 0, sotto = 0.5 } = {}): void {
  const f1 = r() * 9;
  const nodi = (a: number, b: number) => 1 + 0.16 * Math.sin(a * 3 + f1) * Math.cos(b * 2) + 0.12 * Math.sin(a * 5 + b * 4 + f1 * 2) + 0.07 * Math.sin(a * 9 - b * 7 + f1);
  const buio = mescola(col, [0.17, 0.23, 0.2], 0.62);
  const chiaro = mescola(col, [0.86, 0.86, 0.5], 0.34);
  const pone = (a: number, b: number, k: number): V3 => [c[0] + Math.sin(a) * Math.cos(b) * R[0] * k, c[1] + Math.sin(b) * R[1] * k * (b < 0 ? sotto : 1), c[2] + Math.cos(a) * Math.cos(b) * R[2] * k];
  m.foglio(26, 16, (u, v) => { const [a, b] = [u * TAU, (v - 0.5) * Math.PI]; return pone(a, b, nodi(a, b) * 0.86); }, { con: "fronda", id: 0, col: (_u, v) => (v < 0.55 ? mescola(buio, col, 0.25 + v * 1.1) : mescola(col, chiaro, (v - 0.55) * 1.5)) }, { tondo: true, riposo: (u, v) => { const [a, b] = [u * TAU, (v - 0.5) * Math.PI]; return per(pone(a, b, nodi(a, b) * 0.86), 1 / (grande * 0.9)); } });
  const mazzi = Math.max(6, Math.round(foglie / 9));
  for (let g = 0; g < mazzi; g++) {
    const a = r() * TAU;
    const b = Math.asin(lerp(-0.92, 1, r() ** 0.85));
    const k = nodi(a, b);
    const sbalzo = lerp(0.84, 1.1, r() ** 0.8);
    const alza = clamp(0.4 + 0.42 * Math.sin(b) + 0.9 * (k - 1) + 0.9 * (sbalzo - 0.93) + 0.4 * (r() - 0.5));
    const tinta = alza < 0.5 ? mescola(buio, col, alza * 2) : mescola(col, chiaro, alza * 2 - 1);
    for (let i = 0; i < 9; i++) {
      const [aa, bb] = [a + (0.55 * grande * 2.4 * (r() - 0.5) * 2) / Math.max(0.3, R[0] * Math.cos(b)), clamp(b + (grande * 2.6 * (r() - 0.5)) / R[1], -1.5, 1.55)];
      const n: V3 = [Math.sin(aa) * Math.cos(bb), Math.sin(bb), Math.cos(aa) * Math.cos(bb)];
      const q = pone(aa, bb, nodi(aa, bb) * sbalzo * (0.94 + 0.08 * r()));
      const lungo = grande * (0.6 + 0.6 * r());
      const giro = r() * TAU;
      const tx: V3 = unita([n[2] + 0.01, 0, -n[0]]);
      const ty: V3 = [n[1] * tx[2], n[2] * tx[0] - n[0] * tx[2], -n[1] * tx[0]];
      const su = unita(piu(piu(per(tx, Math.cos(giro)), per(ty, Math.sin(giro))), piu(per(n, 0.35 * r()), [0, -0.35, 0])));
      const l = per(unita([su[1] * n[2] - su[2] * n[1], su[2] * n[0] - su[0] * n[2], su[0] * n[1] - su[1] * n[0]]), lungo * 0.27);
      const cc = mescola(tinta, r() < 0.5 ? buio : chiaro, 0.16 * r());
      const nn = unita(piu(n, [0, 0.3, 0]));
      const da = m.nv;
      // sei punti: una foglia, non un rombo
      for (const [t, w] of [[0, 0], [0.3, 0.9], [0.68, 0.8], [1, 0], [0.68, -0.8], [0.3, -0.9]]) m.punto(piu(piu(q, per(su, lungo * t)), piu(per(l, w), per(n, -0.12 * lungo * t * t))), nn, q, cc, 7, id);
      for (const t of [1, 2, 3, 4]) m.triangolo(da, da + t, da + t + 1);
    }
  }
}

export interface Albero {
  alto: number;
  /** raggio del tronco e della chioma */
  tronco: number;
  chioma: number;
  /** quanto tronco nudo c'è prima dei rami (0…1) */
  nudo: number;
  verde: Colore;
  legno: Colore;
  foglie: number;
  grande: number;
  radici?: number;
}
/** Un albero grande visto da vicino: radici, tronco, rami che si dividono, e una macchia di foglie su ogni ramo. */
export function albero(m: Maglia, p: V3, A: Albero, seme: number, id = 0): void {
  const r = dado(seme);
  const legno = (u: number, v: number): Colore => mescola(A.legno, [0.2, 0.13, 0.08], 0.25 * (0.5 + 0.5 * Math.sin(u * 40 + v * 7)));
  const su = A.alto * A.nudo;
  m.dove(p, giroY(r() * TAU), () => {
    const T = A.tronco;
    const n = A.radici ?? 0;
    m.foglio(48, 14, (u, v) => {
      const a = u * TAU;
      const y = lerp(-0.4, su * 1.08, v);
      const piede = Math.exp(-Math.max(0, y) / (T * 1.35));
      const coste = 1 + 0.07 * Math.sin(a * 5 + y * 0.6) + 0.045 * Math.sin(a * 11 - y * 0.9);
      const rad = n ? Math.max(0, Math.cos(a * n + 0.6 * Math.sin(a * 2))) ** 2 : 0.4;
      const k = T * (lerp(1, 0.72, v) * coste + piede * (0.35 + 1.15 * rad));
      return [Math.sin(a) * k + 0.12 * T * Math.sin(y), y, Math.cos(a) * k];
    }, { con: "legno", id, col: legno }, { tondo: true, riposo: (u, v) => [Math.sin(u * TAU) * T, v * su, Math.cos(u * TAU) * T] });
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.35 * r()) / n) * TAU;
      const l = T * (2.4 + 2 * r());
      m.tubo([0, 0.35, 0.7, 1].map((t) => { const q = a + 0.5 * Math.sin(t * 3 + i) * t; const d = T * 0.95 + l * t; return [Math.sin(q) * d, T * 0.34 * (1 - t) ** 1.6 - 0.05 * t, Math.cos(q) * d, T * 0.3 * (1 - 0.82 * t)]; }), { con: "legno", id, col: legno }, { giro: 9, fitto: 4 });
    }
    const macchie: { c: V3; R: V3 }[] = [];
    const rami = Math.round(5 + A.chioma * 0.4);
    const centro = lerp(su, A.alto, 0.5);
    for (let i = 0; i < rami; i++) {
      const a = ((i + 0.5 * r()) / rami) * TAU;
      const alza = [0.3, 0.75, 0.5, 0.95][i % 4];
      const fin: V3 = [Math.sin(a) * A.chioma * lerp(0.86, 0.45, alza), lerp(su + 0.12 * A.alto, A.alto * 0.86, alza), Math.cos(a) * A.chioma * lerp(0.86, 0.45, alza)];
      const base: V3 = [Math.sin(a) * T * 0.35, su * lerp(0.82, 1, r()), Math.cos(a) * T * 0.35];
      const mezzo: V3 = [fin[0] * 0.42, lerp(base[1], fin[1], 0.62), fin[2] * 0.42];
      const g = T * lerp(0.5, 0.36, r());
      m.tubo([[...base, g], [...mezzo, g * 0.62], [...fin, g * 0.16]], { con: "legno", id, col: legno }, { giro: 9, fitto: 5 });
      macchie.push({ c: fin, R: [A.chioma * 0.33, A.chioma * 0.24, A.chioma * 0.33] });
      for (const s of [-1, 1]) {
        const b = a + s * lerp(0.35, 0.6, r());
        const f2: V3 = [Math.sin(b) * A.chioma * lerp(0.8, 0.5, alza) * (0.8 + 0.3 * r()), fin[1] + A.alto * 0.07 * (r() - 0.2), Math.cos(b) * A.chioma * lerp(0.8, 0.5, alza) * (0.8 + 0.3 * r())];
        m.tubo([[...mezzo, g * 0.45], [...per(piu(mezzo, f2), 0.5), g * 0.3], [...f2, g * 0.1]], { con: "legno", id, col: legno }, { giro: 7, fitto: 4 });
        macchie.push({ c: f2, R: [A.chioma * 0.29, A.chioma * 0.22, A.chioma * 0.29] });
      }
    }
    for (let i = 0; i < 4; i++) macchie.push({ c: [A.chioma * 0.3 * Math.sin(i * 1.7), lerp(centro, A.alto * 0.93, 0.45 + 0.17 * i), A.chioma * 0.3 * Math.cos(i * 1.7)], R: [A.chioma * 0.36, A.chioma * 0.26, A.chioma * 0.36] });
    for (const q of macchie) chioma(m, q.c, q.R, mescola(A.verde, [0.72, 0.68, 0.34], 0.16 * r()), r, { foglie: A.foglie, grande: A.grande });
  });
}
/** Un albero lontano: tronco e tre macchie, pochi triangoli. */
export function alberello(m: Maglia, p: V3, alto: number, col: Colore, seme: number, pino = false): void {
  const r = dado(seme);
  if (pino) {
    for (let i = 0; i < 3; i++) m.foglio(7, 1, (u, v) => [p[0] + Math.sin(u * TAU) * alto * (0.24 - i * 0.055) * (1 - v), p[1] + alto * (0.14 + i * 0.25 + v * 0.42), p[2] + Math.cos(u * TAU) * alto * (0.24 - i * 0.055) * (1 - v)], { con: "fronda", col: mescola(col, [0.2, 0.25, 0.16], 0.25 - i * 0.1) }, { tondo: true, riposo: (u, v) => [p[0] * 3 + Math.sin(u * TAU) * 5, v * 9 + i * 7, Math.cos(u * TAU) * 5] });
    return;
  }
  m.tubo([[p[0], p[1] - 0.5, p[2], alto * 0.05], [p[0], p[1] + alto * 0.45, p[2], alto * 0.03]], { con: "legno", col: [0.4, 0.32, 0.25] }, { giro: 5, capi: false });
  const k = r() * 9;
  const buio = mescola(col, [0.2, 0.28, 0.26], 0.55);
  const chiaro = mescola(col, [0.86, 0.86, 0.52], 0.22);
  // una chioma sola, larga e a bozzi: il sole sopra, l'ombra raccolta sotto
  for (const [dx, dy, dz, g] of [[0, 0.62, 0, 0.36], [0.2, 0.5, 0.08, 0.25], [-0.16, 0.52, 0.14, 0.26], [0.02, 0.5, -0.2, 0.25]])
  {
    const f = (u: number, v: number): V3 => {
      const [x, y] = [u * TAU, (v - 0.5) * Math.PI];
      const q = alto * g * (1 + 0.13 * Math.sin(x * 3 + k + g * 40) * Math.cos(y * 3 + k) + 0.09 * Math.sin(x * 5 - y * 6 + k));
      return [p[0] + alto * dx + Math.sin(x) * Math.cos(y) * q, p[1] + alto * dy + Math.sin(y) * q * (y < 0 ? 0.6 : 0.88), p[2] + alto * dz + Math.cos(x) * Math.cos(y) * q];
    };
    m.foglio(11, 7, f, { con: "fronda", col: (u, v) => mescola(v < 0.45 ? mescola(buio, col, v / 0.45) : mescola(col, chiaro, (v - 0.45) / 0.55), buio, 0.18 * (0.5 + 0.5 * Math.sin(u * 31 + v * 17 + k))) }, { tondo: true, riposo: (u, v) => per(f(u, v), 26 / alto) });
  }
}
/** Un cespuglio: macchie basse, foglie piccole. */
export function cespuglio(m: Maglia, p: V3, largo: number, alto: number, col: Colore, seme: number, id = 0, foglie = 170): void {
  const r = dado(seme);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + r();
    const k = i ? 0.42 : 0;
    chioma(m, [p[0] + Math.sin(a) * largo * k, p[1] + alto * (0.42 + (i ? 0 : 0.18)), p[2] + Math.cos(a) * largo * k], [largo * 0.6, alto * (i ? 0.46 : 0.55), largo * 0.6], col, r, { foglie, grande: 0.09 + 0.03 * alto, id, sotto: 0.95 });
  }
}
/** Un fiore di prato: lo stelo e una testa di colore. */
export function fiore(m: Maglia, p: V3, alto: number, col: Colore, r: () => number): void {
  const a = r() * TAU;
  const chi = 1 + r();
  const c: V3 = [p[0] + Math.sin(a) * alto * 0.2, p[1] + alto, p[2] + Math.cos(a) * alto * 0.2];
  const da = m.nv;
  for (const [q, h] of [[p, 0], [c, alto]] as [V3, number][]) for (const s of [-1, 1]) m.punto([q[0] + s * 0.004, q[1], q[2]], [0, 1, 0], [chi, h, 0], [0.48, 0.55, 0.32], 12, 0);
  m.triangolo(da, da + 1, da + 3);
  m.triangolo(da, da + 3, da + 2);
  const R = 0.016 + 0.014 * r();
  const o = m.punto([c[0], c[1] + R * 0.4, c[2]], [0, 1, 0], [chi, alto, 0], mescola(col, [0.95, 0.8, 0.35], 0.5), 12, 0);
  for (let i = 0; i <= 6; i++) m.punto([c[0] + Math.sin((i / 6) * TAU) * R, c[1], c[2] + Math.cos((i / 6) * TAU) * R], [0, 1, 0], [chi, alto, 0], col, 12, 0);
  for (let i = 1; i <= 6; i++) m.triangolo(o, o + i, o + i + 1);
}
