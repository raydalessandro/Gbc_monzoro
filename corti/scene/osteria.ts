// scene/osteria.ts — la prova dell'osteria: due al tavolino, uno davanti alla porta. Le battute sono un segnaposto.

import { MANO } from "../motore/solido/persona/gesti";
import type { PosaPersona } from "../motore/solido/persona/posa";
import { type Battuta, pose } from "../grammatica";
import { OSTERIA, RIPRESE, SEDIA } from "../luoghi/osteria";
import { ILLPOLLI, TRE } from "../persone/illpolli";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";
import { monta, seduto } from "./palco";

const BATTUTE: readonly Battuta[] = [
  { chi: ILLPOLLI.id, t: 3.4, dura: 1.0, testo: "Raga. È aperto." },
  { chi: RAGAZZA.id, t: 6.4, dura: 1.2, testo: "È sempre aperto." },
  { chi: SIGNORE.id, t: 9.4, dura: 1.8, testo: "Allora la porta cosa ce l'ha a fare." },
];
const MOSSE = [3.1, 6.1, 6.4, 9.1, 9.3, 12.6];
type Braccia = PosaPersona["braccia"];

/** In piedi davanti alla porta: le tre dita, come sempre. */
function illpolli(t: number): Partial<PosaPersona> {
  const H = ILLPOLLI.misure.alto;
  const p = pose([[0, { su: 0, yaw: 0, pitch: 0, roll: 0.03 }], [3.1, { su: 1, yaw: 0.35, pitch: -0.05, roll: 0.06 }], [6.1, { su: 0, yaw: 0.5, pitch: 0, roll: 0 }], [12.6, { su: 0, yaw: -0.25, pitch: -0.1, roll: -0.03 }]], t, ["su"]);
  return {
    piega: 0.14, avanti: -0.02 * H, testaPitch: p.pitch - 0.12, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.075 * H, 0.072 * H, 0.02 * H], yaw: 0.3 }, { a: [-0.075 * H, 0.072 * H, 0], yaw: -0.35 }],
    braccia: [1, -1].map((k) => ({
      mano: [k * (0.15 - 0.03 * p.su) * H, (0.47 + 0.23 * p.su) * H, (0.05 + 0.12 * p.su) * H], verso: [0.7 * k, -0.2 - 0.5 * p.su, -0.6 + 0.4 * p.su],
      dita: { dita: TRE.dita.map((d, i) => MANO.riposo.dita[i] + (d - MANO.riposo.dita[i]) * p.su), pollice: 0.3 + (TRE.pollice - 0.3) * p.su, apre: 0.1 + (TRE.apre - 0.1) * p.su },
    })) as unknown as Braccia,
  };
}
function lui(t: number): Partial<PosaPersona> {
  const s = seduto(SIGNORE, SEDIA);
  const p = pose([[0, { yaw: -0.45, pitch: 0.02, roll: 0 }], [6.4, { yaw: 0.12, pitch: 0.05, roll: 0.04 }], [9.1, { yaw: -0.6, pitch: -0.06, roll: 0.05 }], [12.6, { yaw: -0.5, pitch: 0.12, roll: 0 }]], t);
  return {
    giu: s.giu, lato: 0, avanti: -0.04, piega: 0.0, inclina: 0, torce: -0.1, bacino: 0, pende: 0, testaPitch: p.pitch, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.13, 0.125, 0.36], yaw: 0.25 }, { a: [-0.15, 0.125, 0.4], yaw: -0.3 }],
    braccia: [{ mano: [0.14, 0.66, 0.3], verso: [0.7, -0.5, -0.4], dita: MANO.morbida }, { mano: [-0.17, 0.68, 0.29], verso: [-0.6, -0.8, -0.2], dita: MANO.presa }],
  };
}
function lei(t: number): Partial<PosaPersona> {
  const s = seduto(RAGAZZA, SEDIA);
  const p = pose([[0, { yaw: 0.5, pitch: 0.12, roll: 0.05 }], [6.1, { yaw: 0.28, pitch: 0.0, roll: 0.08 }], [9.3, { yaw: 0.05, pitch: 0.04, roll: 0.05 }], [12.6, { yaw: 0.55, pitch: 0.08, roll: 0.02 }]], t);
  return {
    giu: s.giu + 0.01, lato: 0, avanti: 0.02, piega: -0.12, inclina: 0, torce: 0.1, bacino: 0, pende: 0, testaPitch: p.pitch + 0.1, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.12, 0.125, 0.45], yaw: 0.3 }, { a: [-0.08, 0.13, 0.42], yaw: -0.1 }],
    braccia: [1, -1].map((k) => ({ mano: [k * 0.074, s.y + 0.012, 0.13], verso: [0.8 * k, -0.35, -0.5], pugno: 0.3 })) as unknown as Braccia,
  };
}
const { tavolo_sinistra: A, tavolo_destra: B, porta_sinistra: C } = OSTERIA.posti!;
monta({
  luogo: OSTERIA,
  battute: BATTUTE,
  mosse: MOSSE,
  inquadra: [
    [0, RIPRESE.facciata],
    [2.9, RIPRESE.porta, { attorno: [0, 1.1, 0.8], raggio: 2.6 }],
    [5.8, RIPRESE.tavolo, { attorno: [2.3, 1, 0.9], raggio: 2.4 }],
    [12.3, RIPRESE.facciata],
  ],
  attori: [
    { P: SIGNORE, x: A.x, z: A.z, yaw: A.yaw, seme: 5, posa: lui, lattina: 1, viso: (t) => ({ sorriso: -0.15, gx: t > 6.4 && t < 9.1 ? 0.3 : -0.2, gy: 0.05 }) },
    { P: RAGAZZA, x: B.x, z: B.z, yaw: B.yaw, seme: 22, posa: lei, viso: (t) => ({ sorriso: 0, gx: t > 9.3 && t < 12.6 ? -0.5 : 0.1, gy: 0.1 }) },
    { P: ILLPOLLI, x: C.x, z: C.z, yaw: C.yaw, seme: 14, posa: illpolli, viso: (t) => ({ sorriso: t > 3.1 && t < 6 ? 0.3 : 0.05, ciglio: t > 3.1 && t < 6 ? [0.4, 0.2] : [0, 0], gx: t > 3.4 && t < 12.6 ? 0.4 : 0, gy: 0 }) },
  ],
});
