// motore/solido/quadro.ts — che cosa serve per dipingere un quadro in volume: solo dati. Puro.

import type { Colore, Posto } from "./maglia";
import { type V3, croce, gira, meno, scalare, trasposta, unita } from "./vet";

/** Una camera vera: dove sta, che punto guarda, quanto è lunga la lente (mezza altezza del quadro, come tangente). */
export interface Ripresa {
  da: V3;
  a: V3;
  /** quanto mondo entra: tangente di mezzo angolo in verticale (0,27 è una lente normale) */
  apre: number;
  /** a fuoco a questa distanza (m), e quanto sfoca il resto (0 niente) */
  fuoco?: number;
  sfoca?: number;
}
/** La luce di un'ora del giorno. I colori moltiplicano quelli dipinti. */
export interface Ora {
  /** da dove viene il sole: un vettore verso di lui */
  sole: V3;
  luce: Colore;
  /** in ombra, dall'alto e dal basso */
  ombra: Colore;
  terra: Colore;
  cielo: { alto: Colore; basso: Colore; nuvole: Colore; quante: number };
  /** l'aria: il suo colore e dopo quanti metri si mangia due terzi di quello che c'è */
  aria: { colore: Colore; metri: number };
  /** quanto si vede il disco del sole e il suo alone, 0…1 */
  alone: number;
}
/** Un lume: un fuoco, una finestra. */
export interface Lume {
  dove: V3;
  colore: Colore;
  raggio: number;
}
/** La nebbia che sale da terra. */
export interface Nebbia {
  colore: Colore;
  /** dopo quanti metri non si vede quasi più */
  metri: number;
  /** fin che quota arriva, e in quanti metri finisce */
  quota: number;
  sfuma: number;
  /** dove il vento l'ha aperta: il centro, e quanto è largo il buco */
  squarcio?: { dove: V3; raggio: number };
}

/** Quattro righe di quattro, come le vuole la scheda video (per colonne). */
export type M4 = Float32Array;
export function matrici(r: Ripresa, proporzione: number, vicino = 0.08, lontano = 24000): { vp: M4; vicina: M4; destra: V3; su: V3; avanti: V3 } {
  const avanti = unita(meno(r.a, r.da));
  const destra = unita(croce(avanti, [0, 1, 0]));
  const su = croce(destra, avanti);
  const [sx, sy] = [1 / (r.apre * proporzione), 1 / r.apre];
  const [p, q] = [-(lontano + vicino) / (lontano - vicino), (-2 * lontano * vicino) / (lontano - vicino)];
  const t = [-scalare(destra, r.da), -scalare(su, r.da), scalare(avanti, r.da)];
  const vp = new Float32Array(16);
  for (let i = 0; i < 3; i++) vp.set([destra[i] * sx, su[i] * sy, -avanti[i] * p, avanti[i]], i * 4);
  vp.set([t[0] * sx, t[1] * sy, t[2] * p + q, -t[2]], 12);
  const vicina = vp.slice() as M4;
  vicina.set([0, 0, q, 0], 12);
  return { vp, vicina, destra, su, avanti };
}
/** La vista del sole, per le ombre: un quadrato di mezzo lato `m` attorno a `c`. */
export function matriceSole(sole: V3, c: V3, m: number): M4 {
  const z = unita(sole);
  const x = unita(croce(Math.abs(z[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], z));
  const y = croce(z, x);
  const f = 6 * m;
  const o = new Float32Array(16);
  for (let i = 0; i < 3; i++) o.set([x[i] / m, y[i] / m, -z[i] / f, 0], i * 4);
  o.set([-scalare(x, c) / m, -scalare(y, c) / m, scalare(z, c) / f, 1], 12);
  return o;
}

/** Quanto si vede di fianco una testa, da −1 a 1: 0 finché è quasi di fronte, pieno di profilo. Il segno dice da quale guancia la si guarda. */
export function profilo({ o, R }: Posto, occhio: V3): number {
  const [x, , z] = gira(trasposta(R), meno(occhio, o));
  const u = Math.min(1, Math.max(0, (Math.abs(Math.atan2(x, z)) - 0.6) / 0.8));
  return Math.sign(x) * u * u * (3 - 2 * u);
}
