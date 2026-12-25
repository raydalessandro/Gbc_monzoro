// persone/prime_due.ts — le prime due persone di Monzoro, inventate da zero: non ritraggono nessuno.
//
// Il nome è solo un'etichetta di lavoro. Sono scelte lontane fra loro, per mettere alla prova il corpo comune.

import type { Vita } from "../motore/solido/persona/vivo";
import { disegna } from "./corpo";
import type { PosaPersona } from "../motore/solido/persona/posa";
import type { Paesano, Sta } from "./scheda";
import { dipinge } from "./viso";

export const SIGNORE: Paesano = {
  id: "signore_barba",
  sta: "mani_dietro",
  ciuffi: 14,
  cade: 0.3,
  disegna,
  dipinge,
  misure: { alto: 1.74, viso: 0.061, mento: 0.846, spalle: 0.803, vita: 0.588, orlo: 0.032, larghe: 0.101, pieno: 1.22, tondo: 0.75, occhi: { x: 0.44 } },
  tratti: {
    largo: 1.07, lungo: 1.06, zigomi: 0.03, mascella: 0.1, mento: 0.12,
    naso: { y: -0.43, punta: 0.3, ponte: 0.13, largo: 0.2 },
    occhi: { w: 0.178, h: 0.115, su: -0.015, y: 0, iride: 0.112 },
    ciglia: { y: 0.27, arco: 0.05, grosso: 0.105, lungo: 1.05, pende: 0.07, mosse: 0.9 },
    bocca: { y: -0.79, largo: 0.25, storto: 0.2, socchiusa: 0 },
    orecchie: { grandi: 0.9, fuori: 1.0, y: -0.14 },
    chioma: { gonfia: 1, alta: 1, riga: 0, forza: 0, vicino: 0, lontano: 0, vario: 0, scappa: 0, punte: 0, alte: 0 },
  },
  tinte: { pelle: "#d9a577", capelli: "#75706a", maglia: "#54614a", calzoni: "#6b5a48", scarpe: "#5e4030", suola: "#3b2c23", lacci: "#3a2a20", fazzoletto: "#000000", mantella: "#000000", fodera: "#3d3a3c", iride: "#5a6f78", gote: "#cf7a56", lentiggini: 0 },
  testa: { stempiati: 0.85, folti: 0.8, tempie: "#c9c4ba", barba: "#cbc5ba", occhiali: "#3a2c26", rughe: 1, palpebre: 0.34, rossi: 1, occhiaie: 0.7, nastro: "#ece7da" },
  busto: [[-0.32, 0.126, 0.1, 0.012], [-0.1, 0.124, 0.104, 0.022], [0.12, 0.12, 0.106, 0.026], [0.4, 0.116, 0.098, 0.018], [0.65, 0.115, 0.086, 0.007], [0.82, 0.108, 0.075, 0], [0.93, 0.088, 0.065, 0], [1.02, 0.06, 0.053, 0], [1.12, 0.043, 0.044, 0]],
  manica: [0.038, 0.035, 0.026],
  gamba: [0.055, 0.047, 0.042],
  collo: 0.0295,
  veste: { sopra: "cardigan", camicia: "#c6d2da" },
};

/** Una donna adulta, ventisei anni: tutto il gruppo di amici è adulto. */
export const RAGAZZA: Paesano = {
  id: "ragazza_felpa",
  sta: "mani_in_tasca",
  ciuffi: 31,
  cade: 0.3,
  disegna,
  dipinge,
  misure: { alto: 1.75, viso: 0.0585, mento: 0.848, spalle: 0.814, vita: 0.6, orlo: 0.04, larghe: 0.078, pieno: 0.86, tondo: 0.15, occhi: { x: 0.455 } },
  tratti: {
    largo: 0.96, lungo: 1.08, zigomi: 0.08, mascella: -0.03, mento: -0.12,
    naso: { y: -0.4, punta: 0.22, ponte: 0.075, largo: 0.135 },
    occhi: { w: 0.218, h: 0.16, su: 0.05, y: 0, iride: 0.122 },
    ciglia: { y: 0.325, arco: 0.07, grosso: 0.06, lungo: 1.08, pende: 0.02, mosse: 1.1 },
    bocca: { y: -0.76, largo: 0.235, storto: 0.3, socchiusa: 0 },
    orecchie: { grandi: 0.84, fuori: 1.05, y: -0.1 },
    chioma: { gonfia: 1, alta: 1, riga: 0, forza: 0, vicino: 0, lontano: 0, vario: 0, scappa: 0, punte: 0, alte: 0 },
  },
  tinte: { pelle: "#dda67a", capelli: "#4a2f22", maglia: "#c98a3c", calzoni: "#46607c", scarpe: "#e4ddcf", suola: "#f2ecdf", lacci: "#fbf7ee", fazzoletto: "#000000", mantella: "#000000", fodera: "#efe8da", iride: "#4d3a22", gote: "#d5785a", lentiggini: 6, polvere: "#9fb4c8" },
  testa: { lunghi: 0.16, palpebre: 0.36, occhiaie: 0.75, scritta: { testo: "BOH", x: 0.55, y: -0.37, alta: 0.21, pende: 0.1 }, anello: "#d8d4c6" },
  busto: [[-0.27, 0.097, 0.072, 0.002], [-0.12, 0.099, 0.075, 0.004], [0.12, 0.096, 0.074, 0.004], [0.45, 0.093, 0.07, 0.003], [0.7, 0.09, 0.066, 0.003], [0.86, 0.081, 0.06, 0], [0.95, 0.066, 0.052, 0], [1.03, 0.046, 0.043, 0], [1.12, 0.034, 0.036, 0]],
  manica: [0.032, 0.0305, 0.0225],
  gamba: [0.046, 0.033, 0.0285],
  collo: 0.0222,
  veste: { sopra: "felpa", cordini: "#f4ecd8" },
};

/** Come sta in piedi chi ha un modo suo, se è alto `H`: dalla sola sagoma si deve capire chi è. */
export const IN_PIEDI: Partial<Record<Sta, (H: number) => Partial<PosaPersona>>> = {
  // le mani dietro la schiena e la pancia avanti: guarda i lavori degli altri
  mani_dietro: (H) => ({ piega: -0.07, avanti: 0.012 * H, testaPitch: 0.1, testaYaw: 0.12, braccia: [
    { mano: [0.022 * H, 0.55 * H, -0.112 * H], verso: [1, 0, -0.2], pugno: 0.55 },
    { mano: [-0.03 * H, 0.565 * H, -0.128 * H], verso: [-1, 0, -0.2], pugno: 0.35 },
  ] }),
  // il peso su una gamba, le mani nella tasca della felpa, la testa piegata
  mani_in_tasca: (H) => ({ lato: 0.022 * H, pende: 0.075, inclina: -0.11, piega: 0.06, testaRoll: 0.09, testaPitch: 0.02, giu: 0.006 * H, piedi: [
    { a: [0.05 * H, 0.072 * H, 0], yaw: 0.25 }, { a: [-0.095 * H, 0.072 * H, 0.05 * H], yaw: -0.45 },
  ], braccia: [
    { mano: [0.064 * H, 0.606 * H, 0.072 * H], verso: [0.8, -0.2, -0.5], pugno: 0.3 },
    { mano: [-0.02 * H, 0.606 * H, 0.072 * H], verso: [-0.8, -0.2, -0.5], pugno: 0.3 },
  ] }),
};
/** Le stesse per le prime due persone, da passare a `Vita.gesto`. */
export const STA: Record<string, NonNullable<Vita["gesto"]>> = Object.fromEntries([SIGNORE, RAGAZZA].map((P) => [P.id, () => IN_PIEDI[P.sta]!(P.misure.alto)]));
