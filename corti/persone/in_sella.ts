// persone/in_sella.ts — illpolli sulla sua bici. Puro.

import { MANO } from "../motore/solido/persona/gesti";
import type { PosaPersona } from "../motore/solido/persona/posa";
import { quote } from "../motore/solido/persona/scheletro";
import { giroZ, gira, piu } from "../motore/solido/vet";
import { BICI } from "../cose/bici";
import { ILLPOLLI } from "./illpolli";

/** Sulla sua bici, fermo: il piede sinistro a terra, il destro sul pedale in basso, le mani sulle manopole. Lo zero è quello della bici. */
export function inSella(testa: { yaw?: number; pitch?: number; roll?: number } = {}): Partial<PosaPersona> {
  const [H, q] = [ILLPOLLI.misure.alto, quote(ILLPOLLI)];
  const [mx, my, mz] = BICI.manopole;
  return {
    giu: q.anca * H - (BICI.sella + 0.08), lato: 0.03, avanti: BICI.siede, piega: 0.17, bacino: 0, pende: 0.04, inclina: -0.03, torce: (testa.yaw ?? 0) * 0.16,
    testaPitch: -0.08 + (testa.pitch ?? 0), testaYaw: testa.yaw ?? 0, testaRoll: testa.roll ?? 0,
    piedi: [{ a: [0.27, 0.072 * H, 0.05], yaw: 0.35 }, { a: [-0.155, BICI.pedale[1] + 0.072 * H, BICI.pedale[2]], yaw: -0.12 }],
    braccia: [1, -1].map((s) => ({ mano: piu(gira(giroZ(-BICI.pende), [s * mx, my, mz]), s > 0 ? [0, 0.03, -0.08] : [-0.034, 0.022, -0.08]), verso: [s * 0.55, -0.8, -0.3], dita: MANO.pugno })) as unknown as PosaPersona["braccia"],
  };
}
