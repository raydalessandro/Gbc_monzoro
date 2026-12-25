// motore/solido/vet.ts — punti e giri nello spazio. Puro.
//
// Il mondo è in metri: x verso est, y in su, z verso sud (verso di noi). Un giro (`yaw`) di 0 guarda verso +z, π/2 verso +x.

export type V3 = readonly [number, number, number];
/** Una rotazione, per colonne: dove finiscono x, y e z. */
export type M3 = readonly [V3, V3, V3];

export const piu = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const meno = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const per = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const scalare = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const croce = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const lungo = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unita = (a: V3): V3 => per(a, 1 / (lungo(a) || 1e-9));
export const tra = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

export const FERMA: M3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const gira = (m: M3, v: V3): V3 => [
  m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
  m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
  m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
];
/** Prima `b`, poi `a`. */
export const dopo = (a: M3, b: M3): M3 => [gira(a, b[0]), gira(a, b[1]), gira(a, b[2])];
export const giroX = (a: number): M3 => [[1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]];
export const giroY = (a: number): M3 => [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]];
export const giroZ = (a: number): M3 => [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
export const trasposta = (m: M3): M3 => [[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]];
/** Da `a` verso `b` per la via più corta: `u` di quel giro (anche un po' meno di 0 o più di 1). */
export function versoGiro(a: M3, b: M3, u: number): M3 {
  const d = dopo(trasposta(a), b);
  const w = Math.acos(Math.max(-1, Math.min(1, (d[0][0] + d[1][1] + d[2][2] - 1) / 2)));
  if (w < 1e-4) return a;
  const [x, y, z] = unita([d[1][2] - d[2][1], d[2][0] - d[0][2], d[0][1] - d[1][0]]);
  const [c, s] = [Math.cos(w * u), Math.sin(w * u)];
  const k = 1 - c;
  return dopo(a, [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]);
}
/** La rotazione che porta l'asse y su `su`, tenendo il davanti (z) più vicino possibile a `avanti`. */
export function lungoY(su: V3, avanti: V3 = [0, 0, 1]): M3 {
  const y = unita(su);
  let x = croce(y, avanti);
  if (lungo(x) < 1e-4) x = croce(y, [0.01, 0.02, 1]);
  x = unita(x);
  return [x, y, croce(x, y)];
}

/** Due ossa lunghe `a` e `b` da `da` ad `a_`: dove sta la giuntura, piegata verso `verso`. Se il punto è troppo lontano ci si ferma prima. */
export function giuntura(da: V3, a_: V3, a: number, b: number, verso: V3): { mezzo: V3; fine: V3 } {
  const d = meno(a_, da);
  const L = Math.min(lungo(d), (a + b) * 0.9985);
  const u = unita(d);
  const fine = piu(da, per(u, L));
  const q = (a * a - b * b + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, a * a - q * q));
  const n = unita(meno(verso, per(u, scalare(verso, u))));
  return { mezzo: piu(da, piu(per(u, q), per(n, h))), fine };
}

/** Una curva morbida che passa per i punti: `n` pezzi per tratto. Ogni punto può avere quante misure vuole (raggi compresi). */
export function morbida(P: readonly (readonly number[])[], n: number): number[][] {
  const g = (i: number) => P[Math.max(0, Math.min(P.length - 1, i))];
  const out: number[][] = [];
  for (let i = 0; i < P.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
      out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  out.push([...P[P.length - 1]]);
  return out;
}
/** Una misura che cambia lungo una riga di valori: [[dove, quanto], …], in ordine. */
export function lungoLinea(T: readonly (readonly [number, number])[], x: number): number {
  if (x <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++)
    if (x <= T[i][0]) {
      const u = (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
      const s = u * u * (3 - 2 * u);
      return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (0.5 * u + 0.5 * s);
    }
  return T[T.length - 1][1];
}
