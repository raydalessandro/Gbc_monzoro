// scene/bar.ts — davanti al bar trattoria: due sul piazzale, una sotto la gronda accanto alla porta. Prova del luogo.
//
// Le battute sono un segnaposto: il testo vero lo scrive chi fa il corto.   … --variante tramonto: la stessa scena con la luce della foto

import { MANO } from "../motore/solido/persona/gesti";
import type { PosaPersona } from "../motore/solido/persona/posa";
import { type Battuta, pose } from "../grammatica";
import { BAR_SERA, BAR_TRAMONTO, RIPRESE } from "../luoghi/bar_battisti";
import { ILLPOLLI, STA_ILLPOLLI } from "../persone/illpolli";
import { RAGAZZA, SIGNORE, STA } from "../persone/prime_due";
import { type Attore, monta } from "./palco";

const TRAMONTO = (window as unknown as { VARIANTE?: string }).VARIANTE === "tramonto";
const LUOGO = TRAMONTO ? BAR_TRAMONTO : BAR_SERA;
const BATTUTE: readonly Battuta[] = [
  { chi: ILLPOLLI.id, t: 1.6, dura: 0.8, testo: "È aperto?" },
  { chi: RAGAZZA.id, t: 4.7, dura: 1.3, testo: "C'è la luce accesa." },
  { chi: SIGNORE.id, t: 7.9, dura: 2.1, testo: "Quella è accesa anche quando è chiuso." },
  { chi: ILLPOLLI.id, t: 11.2, dura: 1.5, testo: "E allora come si capisce?" },
  { chi: SIGNORE.id, t: 17.2, dura: 0.6, testo: "Ecco." },
];
/** Quando salta la luce. */
const VIA = 15.6;
const MOSSE = [1.3, 4.5, 7.6, 11, 13.6];
const base = (id: string) => (id === ILLPOLLI.id ? STA_ILLPOLLI : STA[id])(0, null as never) as Partial<PosaPersona>;

/** Lui chiede con una mano sola, come se la porta gli dovesse una risposta. */
function illpolli(t: number): Partial<PosaPersona> {
  const H = ILLPOLLI.misure.alto;
  const p = pose([
    [0, { su: 0, yaw: 0.3, pitch: 0.06, roll: 0 }],
    [1.3, { su: 1, yaw: 0.35, pitch: -0.04, roll: 0.08 }],
    [4.5, { su: 0, yaw: 0.45, pitch: 0.02, roll: 0 }],
    [7.6, { su: 0, yaw: 0.55, pitch: 0.03, roll: 0.05 }],
    [11, { su: 1, yaw: 0.4, pitch: -0.05, roll: -0.08 }],
    [13.6, { su: 0, yaw: 0, pitch: 0.08, roll: 0 }],
  ], t, ["su"]);
  return {
    ...base(ILLPOLLI.id), testaPitch: p.pitch - 0.12, testaYaw: p.yaw, testaRoll: p.roll, piega: 0.14,
    braccia: [
      { mano: [(0.14 + 0.13 * p.su) * H, (0.47 + 0.15 * p.su) * H, (0.03 + 0.15 * p.su) * H], verso: [0.5 + 0.5 * p.su, -0.8 + 0.85 * p.su, -0.3 + 0.6 * p.su], dita: MANO.morbida },
      { mano: [-0.135 * H, 0.47 * H, 0.03 * H], verso: [-0.4, -0.9, -0.2], dita: MANO.morbida },
    ] as unknown as PosaPersona["braccia"],
  };
}
function signore(t: number): Partial<PosaPersona> {
  const p = pose([[0, { yaw: -0.1, pitch: 0.06, roll: 0 }], [7.6, { yaw: -0.4, pitch: 0.1, roll: 0.05 }], [11, { yaw: -0.3, pitch: 0.04, roll: 0 }], [13.6, { yaw: 0.05, pitch: 0.02, roll: 0 }]], t);
  return { ...base(SIGNORE.id), testaPitch: p.pitch, testaYaw: p.yaw, testaRoll: p.roll };
}
function ragazza(t: number): Partial<PosaPersona> {
  const p = pose([[0, { yaw: -0.15, pitch: 0.12, roll: 0.09 }], [4.5, { yaw: -0.1, pitch: 0.0, roll: 0.1 }], [7.6, { yaw: 0.25, pitch: 0.1, roll: 0.09 }]], t);
  return { ...base(RAGAZZA.id), testaPitch: p.pitch, testaYaw: p.yaw, testaRoll: p.roll };
}
const posto = (nome: string): Pick<Attore, "x" | "z" | "yaw"> => { const { x, z, yaw } = LUOGO.posti![nome]; return { x, z, yaw }; };

monta({
  luogo: LUOGO,
  battute: BATTUTE,
  mosse: MOSSE,
  buio: VIA,
  inquadra: [
    [0, RIPRESE.largo],
    [3.6, RIPRESE.soglia, { attorno: [11.1, 1.8, 1], raggio: 4.5 }],
    [6.9, RIPRESE.piazzale, { attorno: [8.9, 1.6, 4], raggio: 6 }],
    [13.4, RIPRESE.largo],
  ],
  attori: [
    { P: ILLPOLLI, ...posto("piazzale_sinistra"), seme: 14, posa: illpolli, viso: (t) => ({ sorriso: 0.05, ciglio: (t > 1.3 && t < 4.5) || (t > 11 && t < 13.6) ? [0.5, 0.15] : [0, 0], gx: t > 7.6 && t < 13.6 ? 0.5 : 0, gy: 0 }) },
    { P: SIGNORE, ...posto("piazzale_destra"), seme: 5, posa: signore, viso: (t) => ({ sorriso: -0.15, gx: t > 7.6 && t < 13.6 ? -0.5 : 0, gy: 0.05 }) },
    { P: RAGAZZA, ...posto("portico"), seme: 22, posa: ragazza, viso: (t) => ({ sorriso: 0, gx: t > 4.5 ? 0 : -0.3, gy: 0.15 }) },
  ],
});
