// motore/numeri.ts — i numeri del disegno: tempo, caso, curve.
//
// Il tempo (clamp, lerp, rampa) è quello di tutto il cartone (motore/tempo.ts):
// qui si aggiunge solo quello che serve a disegnare. Tutto puro: gira anche nei test.

import { clamp, ease, lerp, rampa, smooth } from "./tempo";

export { clamp, lerp, rampa };
export const liscio = smooth;
export const TAU = Math.PI * 2;

/** Un punto (o un cerchio [x,y,r], o un punto nello spazio [x,y,z]). */
export type P = readonly number[];

/** Uno scatto con assestamento: 0 prima di a, supera 1 e si ferma a 1 (il sussulto, il pelo che si rizza). */
export const scatto = (t: number, a: number, d = 0.5): number => ease.assesta((t - a) / d);

/** Un dado seminato da un numero: stesso seme, stessa sequenza. */
export function dado(seme: number): () => number {
  let s = (seme * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un'oscillazione che non si ripete a orecchio: tre seni sfasati, circa ±1. */
export const ondeggia = (t: number, s = 0): number =>
  Math.sin(t * 1.7 + s * 3.1) * 0.5 + Math.sin(t * 2.9 + s * 1.3) * 0.3 + Math.sin(t * 4.3 + s * 5.7) * 0.2;

/** Le ciglia che battono agli istanti dati (0 aperto, 1 chiuso). Mai sull'inizio di una battuta. */
export function batti(t: number, istanti: readonly number[]): number {
  let m = 0;
  for (const a of istanti) {
    const u = t - a;
    if (u > 0 && u < 0.32) m = Math.max(m, u < 0.09 ? u / 0.09 : u < 0.15 ? 1 : 1 - (u - 0.15) / 0.17);
  }
  return clamp(m);
}

// ------------------------------------------------------------------ colori --
const hex = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Mescola due colori #rrggbb. */
export const mix = (a: string, b: string, t: number): string => {
  const A = hex(a);
  const B = hex(b);
  return "#" + A.map((x, i) => Math.round(clamp(lerp(x, B[i], t), 0, 255)).toString(16).padStart(2, "0")).join("");
};
export const rgba = (h: string, al: number): string => `rgba(${hex(h).join(",")},${al})`;

// ------------------------------------------------------------------- curve --
function spline(P: readonly P[], n: number, chiusa: boolean, dim: readonly number[]): number[][] {
  const R: number[][] = [];
  const N = P.length;
  const g = (i: number) => (chiusa ? P[(i + N) % N] : P[clamp(i, 0, N - 1)]);
  for (let i = 0; i < (chiusa ? N : N - 1); i++) {
    const a = g(i - 1);
    const b = g(i);
    const c = g(i + 1);
    const d = g(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      R.push(
        dim.map(
          (j) =>
            0.5 *
            (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3),
        ),
      );
    }
  }
  if (!chiusa) R.push([...P[N - 1]]);
  return R;
}
/** Curva morbida che passa per i punti [x,y]. */
export const curva = (P: readonly P[], n = 8, chiusa = false): number[][] => spline(P, n, chiusa, [0, 1]);
/** La stessa, per cerchi [x,y,r]: anche il raggio cambia piano. */
export const curva3 = (P: readonly P[], n: number): number[][] => spline(P, n, false, [0, 1, 2]);

/** Il guscio convesso di alcuni cerchi [x,y,r]: il contorno di un volume. */
export function guscio(cerchi: readonly P[]): number[][] {
  const P: number[][] = [];
  for (const [x, y, r] of cerchi) {
    const n = Math.round(clamp(r * 0.9, 10, 110));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      P.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
  }
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const meta = (Q: number[][]) => {
    const L: number[][] = [];
    for (const p of Q) {
      while (L.length > 1 && cr(L[L.length - 2], L[L.length - 1], p) <= 0) L.pop();
      L.push(p);
    }
    L.pop();
    return L;
  };
  const giu = meta(P);
  return giu.concat(meta([...P].reverse()));
}

// ------------------------------------------------------------------ volumi --
/** Un corpo nello spazio: orientamento + origine + scala. x destra, y giù, z verso chi guarda. */
export interface Terna {
  /** punto della pelle → [x, y, z, scala] a schermo */
  pro(p: P): number[];
  /** direzione ruotata: con z > 0 guarda verso di noi (serve a nascondere i segni che girano dietro) */
  gira(p: P): number[];
  s: number;
}
export function terna(o: P, { yaw = 0, pitch = 0, roll = 0, s = 1, sx = 1, sy = 1 } = {}): Terna {
  const cy = Math.cos(yaw);
  const sy_ = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const gira = ([x, y, z]: P) => {
    const y1 = y * cp + z * sp;
    const z1 = -y * sp + z * cp;
    const x2 = x * cy + z1 * sy_;
    const z2 = -x * sy_ + z1 * cy;
    return [(x2 * cr - y1 * sr) * sx, (x2 * sr + y1 * cr) * sy, z2];
  };
  const pro = (p: P) => {
    const q = gira(p);
    const k = s * (1 + q[2] / 1500);
    return [o[0] + q[0] * k, o[1] + q[1] * k, (o[2] || 0) + q[2] * s, k];
  };
  return { pro, gira, s };
}
/** Una sfera di raggio r nel punto p del corpo, come cerchio a schermo. */
export const palla = (T: Terna, p: P, r: number): number[] => {
  const q = T.pro(p);
  return [q[0], q[1], r * q[3]];
};
