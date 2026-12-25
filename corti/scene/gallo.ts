// scene/gallo.ts — "Il pullman": il gallo ha capito come funziona l'universo e lo spiega. Il signore e illpolli lo ascoltano: che parli non interessa a nessuno.
//
// Il testo viene dalla guida dei dialoghi. I tempi sono stimati: con le voci vere si rifanno.

import { MANO } from "../motore/solido/persona/gesti";
import type { PosaPersona } from "../motore/solido/persona/posa";
import type { Ripresa } from "../motore/solido/quadro";
import { giroY } from "../motore/solido/vet";
import { GALLO, gallo } from "../bestie/gallo";
import { becco, recita } from "../bestie/gallo_recita";
import { BICI, bici } from "../cose/bici";
import { type Battuta, pose } from "../grammatica";
import { SEDUTA } from "../luoghi/panchina";
import { ILLPOLLI } from "../persone/illpolli";
import { inSella } from "../persone/in_sella";
import { SIGNORE } from "../persone/prime_due";
import { monta, seduto } from "./palco";

const BATTUTE: readonly Battuta[] = [
  { chi: GALLO.id, t: 1.1, dura: 1.45, testo: "Dicono che il tempo vola." },
  { chi: GALLO.id, t: 3.0, dura: 0.35, testo: "No." },
  { chi: GALLO.id, t: 3.9, dura: 2.9, testo: "Io volo, male, ma volo, e non è la stessa roba." },
  { chi: GALLO.id, t: 7.3, dura: 1.4, testo: "Il tempo è un pullman." },
  { chi: GALLO.id, t: 9.1, dura: 3.8, testo: "Tu corri, sudi, bestemmi, arrivi alla fermata dieci minuti prima." },
  { chi: GALLO.id, t: 13.5, dura: 0.7, testo: "Hai vinto." },
  { chi: GALLO.id, t: 14.7, dura: 3.5, testo: "E lì, cazzo, proprio lì, capisci come funziona l’universo." },
  { chi: ILLPOLLI.id, t: 19.6, dura: 0.8, testo: "Come funziona?" },
  { chi: GALLO.id, t: 22.2, dura: 1.6, testo: "Chi arriva prima, aspetta." },
  { chi: SIGNORE.id, t: 27.3, dura: 1.3, testo: "Io sono qui dalle sei." },
];
const FINE = 30.5;
const TRONFIO = { corpo: -0.2, gonfia: 0.8, testa: [0, 0.03, -0.012] } as const;
/** yaw + è verso illpolli, − verso il signore. */
const VIVO = recita({
  chi: GALLO.id, battute: BATTUTE, seme: 12, dura: FINE,
  tappe: [
    [0, { yaw: -0.5 }],
    [0.6, { ...TRONFIO, yaw: 0.35, pitch: -0.06 }],
    [2.9, { ...TRONFIO, yaw: -0.75, pitch: 0.06, apre: 0.5 }],
    [3.8, { corpo: -0.12, gonfia: 0.5, yaw: 0.2, pitch: -0.1, ali: [1, 1] }],
    [4.15, { corpo: 0.02, gonfia: 0.5, yaw: 0.2, ali: [0.25, 0.25], giu: 0.02 }],
    [4.45, { corpo: -0.12, gonfia: 0.5, yaw: 0.2, ali: [0.95, 0.95] }],
    [4.75, { corpo: 0.05, gonfia: 0.3, yaw: -0.35, roll: 0.15, ali: [0.15, 0.5], giu: 0.015 }],
    [5.4, { ...TRONFIO, yaw: 0.4, ali: [0, 0] }],
    [7.1, { ...TRONFIO, yaw: 0.0, pitch: 0.02, ali: [0.8, 0], apre: 0.35 }],
    [8.8, { ...TRONFIO, yaw: 0.1 }],
    [9.2, { corpo: 0.12, yaw: 0, testa: [0, -0.01, 0.03] }],
    [13.4, { ...TRONFIO, yaw: 0.25, pitch: -0.12, ali: [0.9, 0.9] }],
    [14.4, { ...TRONFIO, yaw: -0.6, pitch: 0.05 }],
    [15.1, { ...TRONFIO, yaw: 0.45, roll: 0.12, ali: [0.55, 0], apre: 0.4 }],
    [16.6, { ...TRONFIO, yaw: 0, pitch: -0.16, testa: [0, 0.045, -0.02], gy: 0.6, ali: [0.7, 0.7] }],
    [18.5, { ...TRONFIO, yaw: 0.6, pitch: -0.05 }],
    [20.8, { ...TRONFIO, yaw: 0.75, roll: 0.16, testa: [0, 0.02, 0.015] }],
    [21.9, { corpo: -0.08, gonfia: 0.35, yaw: -0.08, pitch: 0.03, apre: 0.55 }],
    [26.4, { ...TRONFIO, yaw: -0.8 }],
    [29.2, { ...TRONFIO, yaw: 0.1, pitch: -0.08 }],
  ],
  // corri, sudi, bestemmi: un pezzo di giro per parola. Alla fermata è di spalle, e su "hai vinto" si volta di scatto
  passi: [
    [9.3, { x: 0.1, yaw: 1.5 }], [10.0, { x: 0.12, z: -0.04, yaw: 2.5 }], [10.6, { x: 0.04, z: -0.05, yaw: 3.5 }], [11.3, { x: -0.04, z: -0.02, yaw: 4.7 }],
    [13.05, { x: 0, yaw: 2 * Math.PI }],
  ],
  fermo: [[22.0, 26.3]],
});
const BECCO = becco(BATTUTE, GALLO.id);

const LARGO: Ripresa = { da: [0.35, 1.3, 7.2], a: [0.42, 1.0, 0], apre: 0.2 };
const DUE: Ripresa = { da: [0.25, 1.2, 4.6], a: [-0.13, 1.02, 0], apre: 0.115 };
const TUTTO: Ripresa = { da: [0.62, 1.0, 3.6], a: [0.4, 0.8, 0], apre: 0.122 };
const LUI: Ripresa = { da: [0.6, 1.08, 2.9], a: [0.24, 0.97, 0], apre: 0.084 };
const SELLA: Ripresa = { da: [0.7, 1.35, 5.2], a: [1.12, 1.13, 0.5], apre: 0.17 };
const INQUADRA: readonly (readonly [number, Ripresa])[] = [[0, LARGO], [2.75, TUTTO], [7.0, LUI], [8.95, TUTTO], [14.5, LUI], [18.9, SELLA], [21.6, LUI], [25.4, DUE], [29.0, LARGO]];

function signore(t: number): Partial<PosaPersona> {
  const s = seduto(SIGNORE);
  const p = pose([
    [0, { y: 0.71, z: 0.31, piega: 0.03, pitch: 0.06, yaw: 0, roll: 0 }],
    [1.6, { y: 0.71, z: 0.31, piega: 0.02, pitch: 0.12, yaw: 0.6, roll: 0.05 }],
    [12.6, { y: 0.71, z: 0.31, piega: 0.05, pitch: 0.1, yaw: 0.05, roll: 0 }],
    [24.4, { y: 0.73, z: 0.31, piega: 0.02, pitch: 0.13, yaw: 0.6, roll: 0.07 }],
    [26.8, { y: 0.71, z: 0.31, piega: 0.05, pitch: 0.02, yaw: 0.02, roll: 0 }],
  ], t, ["y", "z"]);
  return {
    giu: s.giu, lato: 0, avanti: -0.03, piega: p.piega, inclina: 0, torce: p.yaw * 0.12, bacino: 0, pende: 0,
    testaPitch: p.pitch, testaYaw: p.yaw, testaRoll: p.roll,
    piedi: [{ a: [0.17, 0.125, 0.36], yaw: 0.35 }, { a: [-0.2, 0.125, 0.38], yaw: -0.4 }],
    braccia: [
      { mano: [0.17, 0.66, 0.24], verso: [0.7, -0.6, -0.3], dita: MANO.morbida },
      { mano: [-0.2, p.y, p.z], verso: [-0.6, -0.8, -0.2], dita: MANO.presa },
    ],
  };
}
/** In sella: ascolta, chiede, ci pensa. */
const illpolli = (t: number): Partial<PosaPersona> => inSella(pose([
  [0, { yaw: -0.25, pitch: 0.06, roll: 0 }],
  [2.0, { yaw: -0.5, pitch: 0.12, roll: -0.05 }],
  [19.2, { yaw: -0.38, pitch: 0.14, roll: 0.1 }],
  [24.6, { yaw: -0.1, pitch: 0.16, roll: 0 }],
  [29.4, { yaw: -0.5, pitch: 0.08, roll: -0.04 }],
], t));

monta({
  battute: BATTUTE,
  mosse: [1.6, 12.6, 24.4, 26.8, 2.0, 19.2, 24.6, 29.4, ...VIVO.mosse],
  inquadra: INQUADRA,
  attori: [
    { P: SIGNORE, x: -0.45, seme: 5, posa: signore, lattina: 1, viso: (t) => ({ sorriso: -0.1, ciglio: t > 24.4 && t < 26.8 ? [0.5, 0.1] : [0, 0], gx: (t > 1.6 && t < 12.6) || (t > 24.4 && t < 26.8) ? 0.4 : 0, gy: 0.2 }) },
    { P: ILLPOLLI, x: 1.5, z: 0.62, yaw: -0.62, seme: 14, posa: illpolli, viso: (t) => ({ sorriso: 0, ciglio: t > 19 && t < 22 ? [0.6, -0.2] : [0, 0], gx: t > 24.6 && t < 29.4 ? 0 : -0.4, gy: 0.25 }) },
  ],
  comparse: [
    { x: 1.5, z: 0.62, yaw: -0.62, disegna: (m) => { bici(m, { sterzo: 0.06, pende: BICI.pende }); return [[0, 0, 0.57, 0.14], [0, 0, -0.55, 0.14]]; } },
    {
      id: GALLO.id, x: 0.24, y: SEDUTA - 0.017, z: 0.02, yaw: 0.28,
      disegna: (m, t) => {
        const { x, z, yaw } = VIVO.dove(t);
        m.dove([x, 0, z], giroY(yaw), () => gallo(m, { ...VIVO.posa(t), bocca: BECCO(t) }));
        return [[x, 0, z + 0.02, 0.08]];
      },
    },
  ],
});
