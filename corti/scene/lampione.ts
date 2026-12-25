// scene/lampione.ts — prova della grammatica: due amici, una panchina, un lampione.
//
// Le battute sono un segnaposto per sentire il tono: il testo vero lo scrive chi fa il corto.

import { MANO } from "../motore/solido/persona/gesti";
import type { PosaPersona } from "../motore/solido/persona/posa";
import type { Ripresa } from "../motore/solido/quadro";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";
import { SEGUE, type Battuta, pose } from "../grammatica";
import { monta, seduto } from "./palco";

/** Quando comincia un gesto: lì i disegni si infittiscono. */
const MOSSE = [1.375, 3.75, 6.375, 8.5, 13, 16.375, 4.625, 5.75, 10.875, 12.75, 16.5];
const BUIO = 15;
const BATTUTE: readonly Battuta[] = [
  { chi: "signore_barba", t: 1.5, dura: 2.6, testo: "Ma secondo te sto lampione è acceso per noi?" },
  { chi: "ragazza_felpa", t: 4.9, dura: 0.5, testo: "No." },
  { chi: "signore_barba", t: 6.5, dura: 3.3, testo: "Cioè, tutta sta cazzo di luce. E noi qua a non fare niente." },
  { chi: "ragazza_felpa", t: 11.4, dura: 2.6, testo: "Magari è lui che guarda noi. E pensa: spengo." },
  { chi: "signore_barba", t: 17, dura: 0.8, testo: "Stronzo." },
];
/** `--variante sospesa`: lascia la lattina per aria, e quella resta su finché c'è luce. */
const SOSPESA = (window as unknown as { VARIANTE?: string }).VARIANTE === "sospesa" ? { da: 8.5 + SEGUE, cade: BUIO + 0.25 } : undefined;
const LARGO: Ripresa = { da: [0, 1.32, 6.6], a: [0, 1.22, 0], apre: 0.245 };
const DUE: Ripresa = { da: [-0.09, 1.2, 4.6], a: [-0.09, 1.1, 0], apre: 0.138 };
const LEI: Ripresa = { da: [0.42, 1.24, 3.4], a: [0.42, 1.22, 0], apre: 0.092 };
const INQUADRA: readonly (readonly [number, Ripresa])[] = [[0, LARGO], [4.375, LEI], [6, DUE], [10.25, LEI], [14, LARGO]];

/** Lui: un braccio sullo schienale, la lattina in mano, un gesto per frase. */
function lui(t: number): Partial<PosaPersona> {
  const s = seduto(SIGNORE);
  const p = pose([
    [0, { x: -0.2, y: 0.71, z: 0.31, piega: 0.02, pitch: 0.06, yaw: -0.05, roll: 0, sp: 0 }],
    [1.375, { x: -0.36, y: 1.27, z: 0.27, piega: -0.06, pitch: -0.12, yaw: -0.3, roll: 0.06, sp: 0.02 }],
    [3.75, { x: -0.36, y: 1.27, z: 0.27, piega: -0.04, pitch: 0.02, yaw: 0.6, roll: 0.08, sp: 0.02 }],
    [6.375, { x: -0.52, y: 1.02, z: 0.22, piega: 0.02, pitch: 0, yaw: 0.1, roll: -0.07, sp: 0.03 }],
    [8.5, { x: -0.2, y: 0.71, z: 0.31, piega: 0.1, pitch: 0.16, yaw: 0.02, roll: 0, sp: -0.01 }],
    [13, { x: -0.2, y: 0.71, z: 0.31, piega: 0.06, pitch: 0.04, yaw: 0.55, roll: 0.06, sp: 0 }],
    [16.375, { x: -0.2, y: 0.71, z: 0.31, piega: 0, pitch: -0.2, yaw: -0.3, roll: 0, sp: 0 }],
  ], t, ["x", "y", "z", "sp"]);
  return {
    giu: s.giu, lato: 0, avanti: -0.03, piega: p.piega, inclina: 0, torce: p.yaw * 0.12, bacino: 0, pende: 0,
    testaPitch: p.pitch, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.17, 0.125, 0.36], yaw: 0.35 }, { a: [-0.2, 0.125, 0.38], yaw: -0.4 }],
    braccia: [
      { mano: [0.6, 1.0, -0.2], verso: [0.1, 0.3, -1], dita: MANO.morbida, spalla: 0.012 },
      { mano: [p.x, p.y, p.z], verso: [-0.6, -0.8, -0.2], dita: SOSPESA && t > SOSPESA.da ? MANO.morbida : MANO.presa, spalla: p.sp },
    ],
  };
}
/** Lei: stravaccata, le mani non escono mai dalla tasca. Muove solo la testa. */
function lei(t: number): Partial<PosaPersona> {
  const s = seduto(RAGAZZA);
  const p = pose([
    [0, { pitch: 0.08, yaw: -0.14, roll: 0.06, sp: 0 }],
    [4.625, { pitch: 0.06, yaw: -0.42, roll: 0.1, sp: 0 }],
    [5.75, { pitch: 0.08, yaw: -0.14, roll: 0.05, sp: 0 }],
    [10.875, { pitch: -0.06, yaw: -0.3, roll: -0.04, sp: 0.018 }],
    [12.75, { pitch: 0.04, yaw: -0.1, roll: 0.1, sp: 0 }],
    [16.5, { pitch: 0.1, yaw: 0.05, roll: 0.05, sp: 0 }],
  ], t);
  return {
    giu: s.giu + 0.01, lato: 0, avanti: 0.05, piega: -0.13, inclina: 0.03, torce: 0, bacino: 0, pende: 0,
    testaPitch: p.pitch + 0.1, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.13, 0.125, 0.55], yaw: 0.3, punta: -0.25 }, { a: [-0.05, 0.14, 0.6], yaw: -0.1, punta: -0.3 }],
    braccia: [1, -1].map((k) => ({ mano: [k * 0.074, s.y + 0.012, 0.05 + 0.1], verso: [0.8 * k, -0.35, -0.5], pugno: 0.3, spalla: p.sp })) as unknown as PosaPersona["braccia"],
  };
}
monta({
  battute: BATTUTE,
  mosse: MOSSE,
  inquadra: INQUADRA,
  buio: BUIO,
  // prima di morire il lampione sfarfalla
  acceso: (t) => !(t >= 14.5 && Math.round(t * 8) % 2 === 0),
  attori: [
    { P: SIGNORE, x: -0.42, seme: 5, posa: lui, lattina: 1, sospesa: SOSPESA, viso: (t) => ({ sorriso: -0.15, ciglio: t > 1.3 && t < 5 ? [0.7, 0.2] : t > 6.3 && t < 10 ? [0.35, 0.5] : [0, 0], gx: t < 1.4 ? 0 : t < 3.7 ? -0.6 : t < 6.4 ? 0.6 : t < 13 ? 0 : t < 16.3 ? 0.6 : -0.5, gy: t > 1.4 && t < 3.7 ? -0.6 : t > 16.3 ? -0.6 : 0.1 }) },
    { P: RAGAZZA, x: 0.42, seme: 9, posa: lei, viso: (t) => ({ sorriso: t > 14.2 ? 0.45 : 0, ciglio: t > 10.8 && t < 13 ? [0.6, 0] : [0, 0], gx: t > 4.6 && t < 5.7 ? -0.6 : t > 10.8 && t < 12.7 ? -0.7 : 0, gy: t > 10.8 && t < 12.7 ? -0.5 : 0.15 }) },
  ],
});
