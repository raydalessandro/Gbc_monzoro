// scene/tre.ts — il gruppo in tre sulla panchina: l'amico col cappellino in mezzo, curvo, che spiega con tre dita.
//
// `--variante tettoia`: la stessa scena sotto la tettoia (luoghi/tettoia.ts), che comincia tre secondi prima col posto e finisce da dietro.
// Le battute sono un segnaposto: il testo vero lo scrive chi fa il corto.

import { MANO } from "../motore/solido/persona/gesti";
import type { PosaPersona } from "../motore/solido/persona/posa";
import type { Ripresa } from "../motore/solido/quadro";
import { type Battuta, pose } from "../grammatica";
import { ILLPOLLI, TRE } from "../persone/illpolli";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";
import { RIPRESE, TETTOIA } from "../luoghi/tettoia";
import { type Attore, type Scena, monta, seduto } from "./palco";

const BATTUTE: readonly Battuta[] = [
  { chi: "illpolli", t: 1.5, dura: 2.4, testo: "Raga. La vita sono tre cose." },
  { chi: "ragazza_felpa", t: 5.2, dura: 0.7, testo: "Quali." },
  { chi: "illpolli", t: 8.4, dura: 1.4, testo: "Eh. Due me le ricordo." },
];
const MOSSE = [1.3, 4.6, 5.1, 6.8, 8.2, 10.3];
const LARGO: Ripresa = { da: [0, 1.3, 6.6], a: [0, 1.13, 0], apre: 0.268 };
const LUI: Ripresa = { da: [0, 1.16, 4], a: [0, 1.05, 0.2], apre: 0.118 };

/** L'amico: i gomiti sulle ginocchia, la testa avanti. Parla con le tre dita. */
function amico(t: number): Partial<PosaPersona> {
  const s = seduto(ILLPOLLI);
  const p = pose([
    [0, { su: 0, yaw: 0, pitch: 0.1, roll: 0, piega: 0.58 }],
    [1.3, { su: 1, yaw: -0.05, pitch: -0.05, roll: 0.05, piega: 0.5 }],
    [4.6, { su: 1, yaw: 0.35, pitch: -0.02, roll: -0.04, piega: 0.5 }],
    [6.8, { su: 1, yaw: -0.05, pitch: 0.2, roll: 0.1, piega: 0.55 }],
    [8.2, { su: 0.75, yaw: 0, pitch: -0.05, roll: -0.05, piega: 0.5 }],
    [10.3, { su: 0, yaw: 0, pitch: 0.12, roll: 0, piega: 0.6 }],
  ], t, ["su"]);
  const mano = (k: number) => ({ mano: [k * (0.07 + 0.2 * p.su), 0.68 + 0.36 * p.su, 0.46 - 0.04 * p.su] as const, verso: [(0.75 - 0.4 * p.su) * k, -0.75, -0.25] as const, dita: { dita: TRE.dita.map((d, i) => MANO.morbida.dita[i] + (d - MANO.morbida.dita[i]) * p.su), pollice: 0.15 + (TRE.pollice - 0.15) * p.su, apre: 0.45 + (TRE.apre - 0.45) * p.su } });
  return {
    giu: s.giu, lato: 0, avanti: -0.02, piega: p.piega, inclina: 0, torce: p.yaw * 0.1, bacino: 0, pende: 0,
    testaPitch: p.pitch - 0.42, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.16, 0.13, 0.42], yaw: 0.25 }, { a: [-0.16, 0.13, 0.42], yaw: -0.25 }],
    braccia: [mano(1), mano(-1)] as unknown as PosaPersona["braccia"],
  };
}
function lui(t: number): Partial<PosaPersona> {
  const p = pose([[0, { yaw: -0.15, pitch: 0.04, roll: 0 }], [4.6, { yaw: 0.45, pitch: 0.08, roll: 0.05 }], [10.3, { yaw: -0.2, pitch: -0.1, roll: 0.04 }]], t);
  return {
    giu: seduto(SIGNORE).giu, lato: 0, avanti: -0.03, piega: 0.02, inclina: 0.02, torce: 0, bacino: 0, pende: 0, testaPitch: p.pitch, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.13, 0.125, 0.36], yaw: 0.25 }, { a: [-0.2, 0.125, 0.38], yaw: -0.4 }],
    braccia: [{ mano: [0.16, 0.66, 0.3], verso: [0.7, -0.5, -0.4], dita: MANO.morbida }, { mano: [-0.2, 0.71, 0.31], verso: [-0.6, -0.8, -0.2], dita: MANO.presa }],
  };
}
function lei(t: number): Partial<PosaPersona> {
  const s = seduto(RAGAZZA);
  const p = pose([[0, { yaw: 0.1, pitch: 0.08, roll: 0.06 }], [5.1, { yaw: -0.42, pitch: 0.05, roll: 0.08 }], [10.3, { yaw: 0.12, pitch: 0.0, roll: 0.02 }]], t);
  return {
    giu: s.giu + 0.01, lato: 0, avanti: 0.05, piega: -0.13, inclina: -0.03, torce: 0, bacino: 0, pende: 0, testaPitch: p.pitch + 0.1, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.13, 0.125, 0.55], yaw: 0.3, punta: -0.25 }, { a: [-0.05, 0.14, 0.6], yaw: -0.1, punta: -0.3 }],
    braccia: [1, -1].map((k) => ({ mano: [k * 0.074, s.y + 0.012, 0.15], verso: [0.8 * k, -0.35, -0.5], pugno: 0.3 })) as unknown as PosaPersona["braccia"],
  };
}
const SCENA: Scena = {
  battute: BATTUTE,
  mosse: MOSSE,
  inquadra: [[0, LARGO], [6.5, LUI], [10.1, LARGO]],
  attori: [
    { P: SIGNORE, x: -0.68, seme: 5, posa: lui, lattina: 1, viso: (t) => ({ sorriso: -0.15, gx: t > 4.6 && t < 10.3 ? 0.6 : 0, gy: 0.1 }) },
    { P: RAGAZZA, x: 0.68, seme: 22, posa: lei, viso: (t) => ({ sorriso: t > 10.6 ? 0.4 : 0, gx: t > 5.1 && t < 10.3 ? -0.6 : 0, gy: 0.15 }) },
    { P: ILLPOLLI, x: 0, seme: 14, posa: amico, viso: (t) => ({ sorriso: t > 1.3 && t < 6.5 ? 0.35 : 0.05, ciglio: t > 1.3 && t < 6.5 ? [0.5, 0.2] : t > 6.8 && t < 8.2 ? [-0.3, 0.4] : [0, 0], gx: t > 4.7 && t < 6.6 ? 0.5 : t > 6.9 && t < 8.2 ? -0.5 : 0, gy: t > 6.9 && t < 8.2 ? -0.6 : 0 }) },
  ],
};
/** La stessa scena più tardi di `q` secondi. */
const dopo = (S: Scena, q: number): Scena => ({ ...S, battute: S.battute.map((b) => ({ ...b, t: b.t + q })), mosse: S.mosse.map((m) => m + q), attori: S.attori.map((a): Attore => ({ ...a, posa: (t, w) => a.posa(t - q, w), viso: (t) => a.viso(t - q) })) });
monta((window as unknown as { VARIANTE?: string }).VARIANTE === "tettoia"
  ? { ...dopo(SCENA, 3), luogo: TETTOIA, inquadra: [[0, RIPRESE.trequarti], [3, RIPRESE.largo], [9.5, RIPRESE.mezzo], [13.1, RIPRESE.dietro]] }
  : SCENA);
