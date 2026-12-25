// persone/illpolli.ts — illpolli, quello col cappellino: caricatura affettuosa, a memoria di due foto che non stanno in questa repo.
//
// Di vero ci sono la visiera piatta, la barba lunga, gli occhi chiari e le spalle curve. Marche e scritte dei vestiti sono inventate.

import type { Dita } from "../motore/solido/persona/posa";
import type { Vita } from "../motore/solido/persona/vivo";
import { disegna } from "./corpo";
import type { Paesano } from "./scheda";
import { dipinge } from "./viso";

export const ILLPOLLI: Paesano = {
  id: "illpolli",
  sta: "curvo",
  ciuffi: 47,
  cade: 0.3,
  disegna,
  dipinge,
  misure: { alto: 1.8, viso: 0.0575, mento: 0.846, spalle: 0.81, vita: 0.592, orlo: 0.03, larghe: 0.093, pieno: 0.96, tondo: 0.3, occhi: { x: 0.43 } },
  tratti: {
    largo: 0.95, lungo: 1.12, zigomi: 0.05, mascella: 0.03, mento: 0,
    naso: { y: -0.44, punta: 0.29, ponte: 0.13, largo: 0.155 },
    occhi: { w: 0.2, h: 0.135, su: 0.0, y: 0, iride: 0.125 },
    ciglia: { y: 0.25, arco: 0.04, grosso: 0.075, lungo: 1.05, pende: 0.05, mosse: 0.8 },
    bocca: { y: -0.79, largo: 0.25, storto: 0.3, socchiusa: 0 },
    orecchie: { grandi: 0.95, fuori: 1.05, y: -0.14 },
    chioma: { gonfia: 1, alta: 1, riga: 0, forza: 0, vicino: 0, lontano: 0, vario: 0, scappa: 0, punte: 0, alte: 0 },
  },
  tinte: { pelle: "#e0ab86", capelli: "#5a3a26", maglia: "#36405a", calzoni: "#8fa3ae", scarpe: "#d9d2c2", suola: "#efe8da", lacci: "#f4eee0", fazzoletto: "#000000", mantella: "#000000", fodera: "#2c2f38", iride: "#6fb2d6", gote: "#dc8262", lentiggini: 0 },
  testa: { barba: "#75492c", barbaLunga: 1.65, dietro: 1.35, palpebre: 0.3, occhiaie: 0.35, cappello: { calotta: "#15171f", visiera: "#c9ad86", bottone: "#e8dcc4", scritta: "ILLPOLLI" } },
  busto: [[-0.3, 0.108, 0.082, 0.004], [-0.12, 0.109, 0.085, 0.006], [0.12, 0.107, 0.083, 0.006], [0.45, 0.107, 0.078, 0.003], [0.7, 0.106, 0.073, 0.002], [0.85, 0.097, 0.066, 0], [0.94, 0.078, 0.057, 0], [1.03, 0.053, 0.048, 0], [1.12, 0.039, 0.04, 0]],
  manica: [0.036, 0.034, 0.025],
  gamba: [0.053, 0.045, 0.043],
  collo: 0.026,
  veste: { sopra: "felpa", cordini: "#e8dcc4", filo: "#efe6d2" },
};

/** Il suo gesto: pollice, indice e medio spalancati, le altre due dita chiuse. Lo fa per dire qualunque cosa. */
export const TRE: Dita = { dita: [-0.08, -0.06, 0.95, 1], pollice: -0.55, apre: 1.6 };

/** In piedi: curvo, la testa avanti, le tre dita in mostra. */
export const STA_ILLPOLLI: NonNullable<Vita["gesto"]> = () => {
  const H = ILLPOLLI.misure.alto;
  return { piega: 0.2, avanti: -0.03 * H, testaPitch: -0.08, testaRoll: 0.06, piedi: [{ a: [0.075 * H, 0.072 * H, 0.02 * H], yaw: 0.3 }, { a: [-0.075 * H, 0.072 * H, 0], yaw: -0.35 }], braccia: [
    { mano: [0.12 * H, 0.7 * H, 0.17 * H], verso: [0.7, -0.7, -0.2], dita: TRE },
    { mano: [-0.12 * H, 0.7 * H, 0.17 * H], verso: [-0.7, -0.7, -0.2], dita: TRE },
  ] };
};
